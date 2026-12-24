import crypto from "crypto";
import { EmailType, OrderStatus, PaymentProvider, PaymentStatus } from "@prisma/client";
import { prisma } from "./db";
import { buildOrderReceiptHtml, sendAndLogEmail } from "./email";
import { getStockBucketDateStr } from "./schedule";
import { utcDateOnlyToStr } from "./time";

export interface CreateQrisResult {
  provider: PaymentProvider;
  providerRef: string;
  qrisPayload: string;
  feeGateway: number;
}

export async function createDynamicQrisPayment(params: {
  orderCode: string;
  amount: number;
  expiresAt: Date;
  buyerName: string;
  buyerEmail: string;
}): Promise<CreateQrisResult> {
  const configuredProvider = (process.env.PAYMENT_PROVIDER || "sandbox").toLowerCase();
  const midtransKey = process.env.MIDTRANS_SERVER_KEY;

  if (configuredProvider === "midtrans" && midtransKey) {
    const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
    const baseUrl = isProd ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
    const authHeader = Buffer.from(`${midtransKey}:`).toString("base64");

    const res = await fetch(`${baseUrl}/v2/charge`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify({
        payment_type: "qris",
        transaction_details: {
          order_id: params.orderCode,
          gross_amount: params.amount,
        },
        customer_details: {
          first_name: params.buyerName,
          email: params.buyerEmail,
        },
        custom_expiry: {
          expiry_duration: 10,
          unit: "minute",
        },
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        transaction_id?: string;
        qr_string?: string;
        actions?: { name: string; url: string }[];
      };
      const qrPayload =
        data.qr_string ||
        data.actions?.find((a) => a.name === "generate-qr-code")?.url ||
        buildSandboxQrisString(params.orderCode, params.amount);

      return {
        provider: PaymentProvider.MIDTRANS,
        providerRef: data.transaction_id || `MT-${params.orderCode}`,
        qrisPayload: qrPayload,
        feeGateway: Math.round(params.amount * 0.007), // 0.7% standard QRIS MDR borne by canteen (CO-09, PAY-09)
      };
    }
  }

  // Built-in QRIS Sandbox Simulator
  return {
    provider: PaymentProvider.SANDBOX,
    providerRef: `SBX-${params.orderCode}`,
    qrisPayload: buildSandboxQrisString(params.orderCode, params.amount),
    feeGateway: Math.round(params.amount * 0.007),
  };
}

function buildSandboxQrisString(orderCode: string, amount: number): string {
  const amtStr = String(amount);
  return `00020101021226580014ID.CO.SMART-K.WWW01189360091400000000010210${orderCode}52045812530336054${String(
    amtStr.length
  ).padStart(2, "0")}${amtStr}5802ID5913KANTIN SMART-K6007JAKARTA6304BRAD`;
}

export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return false;
  const hash = crypto
    .createHash("sha512")
    .update(`${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`)
    .digest("hex");
  return hash === params.signatureKey;
}

export async function processPaymentSuccessWebhook(params: {
  provider: string;
  eventId: string;
  providerRef?: string;
  orderCode?: string;
  rawPayload: string;
  feeGateway?: number;
}): Promise<{
  ok: boolean;
  alreadyProcessed?: boolean;
  latePayment?: boolean;
  orderCode?: string;
}> {
  const now = new Date();

  const payment = await prisma.payment.findFirst({
    where: params.providerRef
      ? { provider_ref: params.providerRef }
      : { order: { kode: params.orderCode } },
    include: {
      order: {
        include: {
          items: {
            include: { product: { select: { id: true, mode_stok: true } } },
          },
        },
      },
    },
  });

  if (!payment) {
    return { ok: false };
  }

  const txResult = await prisma.$transaction(async (tx) => {
    // 1. Idempotency check via webhook_events unique constraint (PRD 8.4)
    try {
      await tx.webhookEvent.create({
        data: {
          provider: params.provider,
          event_id: params.eventId,
          payload: params.rawPayload,
          diterima_at: now,
        },
      });
    } catch {
      return { status: "DUPLICATE" as const };
    }

    // 2. Conditional atomic update on payments (PRD 8.4)
    const fee = params.feeGateway ?? payment.fee_gateway;
    const affected = await tx.$executeRaw`
      UPDATE payments
      SET status = 'PAID', paid_at = ${now}, fee_gateway = ${fee}, raw_webhook = ${params.rawPayload}, updated_at = ${now}
      WHERE id = ${payment.id} AND status = 'PENDING'
    `;

    if (affected === 1) {
      // Convert reserved stock (ditahan) -> sold (terjual) in sorted product_id order
      const targetDateStr = utcDateOnlyToStr(payment.order.tanggal_ambil);
      const sortedItems = [...payment.order.items].sort((a, b) => a.product_id - b.product_id);

      for (const item of sortedItems) {
        const bucketStr = getStockBucketDateStr(item.product.mode_stok, targetDateStr);
        await tx.$executeRaw`
          UPDATE daily_stock
          SET ditahan = GREATEST(0, ditahan - ${item.qty}),
              terjual = terjual + ${item.qty},
              updated_at = ${now}
          WHERE product_id = ${item.product_id}
            AND tanggal = ${bucketStr}
        `;
      }

      await tx.order.update({
        where: { id: payment.order_id },
        data: { status: OrderStatus.DIBAYAR },
      });

      return { status: "PAID" as const };
    }

    // 3. Handle late payment after expiry (PAY-08)
    const currentPayment = await tx.payment.findUnique({ where: { id: payment.id } });
    if (currentPayment?.status === PaymentStatus.EXPIRED) {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.LATE_PAID,
          paid_at: now,
          raw_webhook: params.rawPayload,
        },
      });
      return { status: "LATE_PAID" as const };
    }

    return { status: "ALREADY_PAID" as const };
  });

  if (txResult.status === "DUPLICATE" || txResult.status === "ALREADY_PAID") {
    return { ok: true, alreadyProcessed: true, orderCode: payment.order.kode };
  }

  if (txResult.status === "LATE_PAID") {
    return { ok: true, latePayment: true, orderCode: payment.order.kode };
  }

  // Send receipt email ONLY when payment was transitioned PENDING -> PAID (PAY-07, PRD 8.4)
  const receipt = await buildOrderReceiptHtml(payment.order_id);
  if (receipt) {
    await sendAndLogEmail({
      orderId: payment.order_id,
      tujuan: payment.order.email,
      subjek: receipt.subject,
      tipe: EmailType.NOTA,
      htmlBody: receipt.html,
    });
  }

  return { ok: true, alreadyProcessed: false, orderCode: payment.order.kode };
}

export async function expireOverdueOrders(): Promise<number> {
  const now = new Date();
  const overduePayments = await prisma.payment.findMany({
    where: {
      status: PaymentStatus.PENDING,
      expires_at: { lte: now },
      order: { status: OrderStatus.MENUNGGU_PEMBAYARAN },
    },
    include: {
      order: {
        include: {
          items: {
            include: { product: { select: { id: true, mode_stok: true } } },
          },
        },
      },
    },
    take: 50,
  });

  let expiredCount = 0;

  for (const pay of overduePayments) {
    const done = await prisma.$transaction(async (tx) => {
      const affected = await tx.$executeRaw`
        UPDATE payments
        SET status = 'EXPIRED', updated_at = ${now}
        WHERE id = ${pay.id} AND status = 'PENDING'
      `;
      if (affected !== 1) return false;

      await tx.order.update({
        where: { id: pay.order_id },
        data: { status: OrderStatus.KEDALUWARSA },
      });

      const targetDateStr = utcDateOnlyToStr(pay.order.tanggal_ambil);
      const sortedItems = [...pay.order.items].sort((a, b) => a.product_id - b.product_id);
      for (const item of sortedItems) {
        const bucketStr = getStockBucketDateStr(item.product.mode_stok, targetDateStr);
        await tx.$executeRaw`
          UPDATE daily_stock
          SET ditahan = GREATEST(0, ditahan - ${item.qty}),
              updated_at = ${now}
          WHERE product_id = ${item.product_id}
            AND tanggal = ${bucketStr}
        `;
      }
      return true;
    });

    if (done) expiredCount++;
  }

  return expiredCount;
}
