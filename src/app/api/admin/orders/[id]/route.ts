import { NextRequest, NextResponse } from "next/server";
import { EmailType, OrderStatus } from "@prisma/client";
import { logAudit, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildOrderReceiptHtml, sendAndLogEmail } from "@/lib/email";
import { getStockBucketDateStr } from "@/lib/schedule";
import { utcDateOnlyToStr } from "@/lib/time";

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  MENUNGGU_PEMBAYARAN: [OrderStatus.BATAL],
  DIBAYAR: [OrderStatus.DIPROSES, OrderStatus.BATAL],
  DIPROSES: [OrderStatus.SIAP_DIAMBIL, OrderStatus.BATAL],
  SIAP_DIAMBIL: [OrderStatus.SELESAI, OrderStatus.BATAL],
  SELESAI: [],
  KEDALUWARSA: [],
  BATAL: [],
  REFUND: [],
};

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const orderId = Number(id);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json({ error: "ID pesanan tidak valid." }, { status: 400 });
    }

    const body = (await req.json()) as {
      action?: "mark_opened" | "resend_nota" | "update_status";
      status?: OrderStatus;
      alasan?: string;
    };

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { product: { select: { id: true, mode_stok: true } } } },
      },
    });
    if (!order) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    if (body.action === "mark_opened") {
      await prisma.order.update({
        where: { id: orderId },
        data: { dibuka_admin: true },
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "resend_nota") {
      const receipt = await buildOrderReceiptHtml(order.id);
      if (!receipt) {
        return NextResponse.json({ error: "Gagal membuat template nota." }, { status: 500 });
      }
      await sendAndLogEmail({
        orderId: order.id,
        tujuan: order.email,
        subjek: receipt.subject,
        tipe: EmailType.NOTA,
        htmlBody: receipt.html,
      });
      await logAudit(admin.id, "RESEND_NOTA", `order:${order.kode}`, `Kirim ulang nota ke ${order.email}`);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "update_status" && body.status) {
      const nextStatus = body.status;
      const allowed = ALLOWED_TRANSITIONS[order.status] || [];
      if (!allowed.includes(nextStatus)) {
        return NextResponse.json(
          { error: `Transisi status dari ${order.status} ke ${nextStatus} tidak diizinkan.` },
          { status: 400 }
        );
      }

      const now = new Date();
      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: { status: nextStatus, dibuka_admin: true },
        });

        // If cancelled while waiting payment, release held stock
        if (nextStatus === OrderStatus.BATAL && order.status === OrderStatus.MENUNGGU_PEMBAYARAN) {
          const targetDateStr = utcDateOnlyToStr(order.tanggal_ambil);
          for (const item of order.items) {
            const bucketStr = getStockBucketDateStr(item.product.mode_stok, targetDateStr);
            await tx.$executeRaw`
              UPDATE daily_stock
              SET ditahan = GREATEST(0, ditahan - ${item.qty}), updated_at = ${now}
              WHERE product_id = ${item.product_id} AND tanggal = ${bucketStr}
            `;
          }
        }
      });

      await logAudit(
        admin.id,
        "ORDER_STATUS",
        `order:${order.kode}`,
        `${order.status} -> ${nextStatus}${body.alasan ? ` (${body.alasan})` : ""}`
      );

      if (nextStatus === OrderStatus.SIAP_DIAMBIL) {
        await sendAndLogEmail({
          orderId: order.id,
          tujuan: order.email,
          subjek: `[SMART-K] Pesanan ${order.kode} Siap Diambil!`,
          tipe: EmailType.SIAP_DIAMBIL,
          htmlBody: `<div style="font-family:sans-serif;padding:20px;color:#176B45;">
            <h2>Pesanan Siap Diambil</h2>
            <p>Halo ${order.nama}, pesanan <strong>${order.kode}</strong> sudah siap diambil di loket SMART-K (${order.waktu_ambil}).</p>
          </div>`,
        }).catch(() => null);
      }

      if (nextStatus === OrderStatus.BATAL) {
        await sendAndLogEmail({
          orderId: order.id,
          tujuan: order.email,
          subjek: `[SMART-K] Pesanan ${order.kode} Dibatalkan`,
          tipe: EmailType.BATAL_REFUND,
          htmlBody: `<div style="font-family:sans-serif;padding:20px;color:#176B45;">
            <h2>Pesanan Dibatalkan</h2>
            <p>Pesanan <strong>${order.kode}</strong> dibatalkan. ${body.alasan ? `Alasan: ${body.alasan}` : ""}</p>
          </div>`,
        }).catch(() => null);
      }

      return NextResponse.json({ ok: true, status: nextStatus });
    }

    return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memperbarui pesanan." }, { status: 500 });
  }
}
