import { NextRequest, NextResponse } from "next/server";
import { AdminRole, EmailType, OrderStatus, PaymentProvider, PaymentStatus } from "@prisma/client";
import { logAudit, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildOrderReceiptHtml, sendAndLogEmail } from "@/lib/email";
import { processPaymentSuccessWebhook } from "@/lib/payment";
import { getStockBucketDateStr } from "@/lib/schedule";
import { utcDateOnlyToStr } from "@/lib/time";

export async function GET() {
  try {
    await requireAdmin();
    const payments = await prisma.payment.findMany({
      orderBy: { created_at: "desc" },
      take: 100,
      include: {
        order: {
          select: { id: true, kode: true, nama: true, kelas: true, email: true, status: true, tanggal_ambil: true },
        },
      },
    });
    return NextResponse.json({ payments });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memuat data pembayaran." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      paymentId: number;
      action: "reconcile" | "mark_paid_manual" | "refund" | "reactivate_late";
      alasan?: string;
    };

    if (body.action === "reconcile") {
      const admin = await requireAdmin();
      const payment = await prisma.payment.findUnique({
        where: { id: body.paymentId },
        include: { order: true },
      });
      if (!payment) return NextResponse.json({ error: "Pembayaran tidak ditemukan." }, { status: 404 });

      if (payment.provider === PaymentProvider.MIDTRANS && process.env.MIDTRANS_SERVER_KEY) {
        const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
        const baseUrl = isProd ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
        const authHeader = Buffer.from(`${process.env.MIDTRANS_SERVER_KEY}:`).toString("base64");
        const res = await fetch(`${baseUrl}/v2/${payment.order.kode}/status`, {
          headers: { Authorization: `Basic ${authHeader}`, Accept: "application/json" },
        });
        if (res.ok) {
          const data = (await res.json()) as { transaction_status?: string; transaction_id?: string };
          if (data.transaction_status === "settlement" || data.transaction_status === "capture") {
            await processPaymentSuccessWebhook({
              provider: "MIDTRANS_RECONCILE",
              eventId: `REC-${payment.order.kode}-${Date.now()}`,
              providerRef: payment.provider_ref,
              orderCode: payment.order.kode,
              rawPayload: JSON.stringify(data),
            });
          }
        }
      }

      await logAudit(admin.id, "RECONCILE_PAYMENT", `payment:${payment.provider_ref}`, "Cek rekonsiliasi gateway");
      return NextResponse.json({ ok: true });
    }

    // Super Admin only for manual mark-paid, refund, or late-payment reactivation (ADM-03, Rule #9)
    const admin = await requireAdmin([AdminRole.SUPER_ADMIN]);

    if (!body.alasan || body.alasan.trim().length < 3) {
      return NextResponse.json({ error: "Alasan wajib diisi (minimal 3 karakter)." }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: body.paymentId },
      include: {
        order: {
          include: {
            items: { include: { product: { select: { id: true, mode_stok: true } } } },
          },
        },
      },
    });
    if (!payment) return NextResponse.json({ error: "Pembayaran tidak ditemukan." }, { status: 404 });

    const now = new Date();

    if (body.action === "mark_paid_manual") {
      if (payment.status !== PaymentStatus.PENDING) {
        return NextResponse.json({ error: "Hanya pembayaran PENDING yang bisa ditandai lunas manual." }, { status: 400 });
      }
      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.PAID, paid_at: now, alasan_manual: body.alasan },
        });
        await tx.order.update({
          where: { id: payment.order_id },
          data: { status: OrderStatus.DIBAYAR },
        });
        const targetDateStr = utcDateOnlyToStr(payment.order.tanggal_ambil);
        for (const item of payment.order.items) {
          const bucketStr = getStockBucketDateStr(item.product.mode_stok, targetDateStr);
          await tx.$executeRaw`
            UPDATE daily_stock
            SET ditahan = GREATEST(0, ditahan - ${item.qty}),
                terjual = terjual + ${item.qty},
                updated_at = ${now}
            WHERE product_id = ${item.product_id} AND tanggal = ${bucketStr}
          `;
        }
      });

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

      await logAudit(
        admin.id,
        "MANUAL_MARK_PAID",
        `order:${payment.order.kode}`,
        `Tandai lunas manual. Alasan: ${body.alasan}`
      );
      return NextResponse.json({ ok: true });
    }

    if (body.action === "refund") {
      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.REFUNDED, alasan_manual: body.alasan },
        });
        await tx.order.update({
          where: { id: payment.order_id },
          data: { status: OrderStatus.REFUND },
        });
      });

      await sendAndLogEmail({
        orderId: payment.order_id,
        tujuan: payment.order.email,
        subjek: `[SMART-K] Refund Pesanan ${payment.order.kode}`,
        tipe: EmailType.BATAL_REFUND,
        htmlBody: `<div style="font-family:sans-serif;padding:20px;color:#176B45;">
          <h2>Informasi Refund</h2>
          <p>Dana untuk pesanan <strong>${payment.order.kode}</strong> sebesar Rp ${payment.amount.toLocaleString("id-ID")} telah diproses refund. Alasan: ${body.alasan}</p>
        </div>`,
      }).catch(() => null);

      await logAudit(
        admin.id,
        "REFUND_PAYMENT",
        `order:${payment.order.kode}`,
        `Refund diproses. Alasan: ${body.alasan}`
      );
      return NextResponse.json({ ok: true });
    }

    if (body.action === "reactivate_late") {
      if (payment.status !== PaymentStatus.LATE_PAID) {
        return NextResponse.json({ error: "Bukan pembayaran terlambat." }, { status: 400 });
      }
      await prisma.$transaction(async (tx) => {
        const targetDateStr = utcDateOnlyToStr(payment.order.tanggal_ambil);
        for (const item of payment.order.items) {
          const bucketStr = getStockBucketDateStr(item.product.mode_stok, targetDateStr);
          const affected = await tx.$executeRaw`
            UPDATE daily_stock
            SET terjual = terjual + ${item.qty}, updated_at = ${now}
            WHERE product_id = ${item.product_id}
              AND tanggal = ${bucketStr}
              AND (stok_awal - terjual - ditahan) >= ${item.qty}
          `;
          if (affected !== 1) throw new Error(`Stok ${item.nama_snapshot} sudah habis.`);
        }
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.PAID, alasan_manual: body.alasan },
        });
        await tx.order.update({
          where: { id: payment.order_id },
          data: { status: OrderStatus.DIBAYAR },
        });
      });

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

      await logAudit(
        admin.id,
        "REACTIVATE_LATE_PAYMENT",
        `order:${payment.order.kode}`,
        `Aktifkan pesanan terlambat. Alasan: ${body.alasan}`
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN")
      return NextResponse.json({ error: "Hanya Super Admin yang dapat melakukan aksi ini." }, { status: 403 });
    return NextResponse.json({ error: msg || "Gagal memproses pembayaran." }, { status: 500 });
  }
}
