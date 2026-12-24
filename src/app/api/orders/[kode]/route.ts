import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { expireOverdueOrders } from "@/lib/payment";
import { normalizeEmail } from "@/lib/utils";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ kode: string }> }
) {
  try {
    const { kode } = await context.params;
    const { searchParams } = new URL(req.url);
    const emailParam = searchParams.get("email");

    if (!emailParam) {
      return NextResponse.json(
        { error: "Masukkan email pemesan untuk melihat detail pesanan.", requiresEmail: true },
        { status: 401 }
      );
    }

    // Lazily release expired orders before returning status
    await expireOverdueOrders().catch(() => 0);

    const order = await prisma.order.findUnique({
      where: { kode },
      include: {
        items: true,
        payments: {
          orderBy: { created_at: "desc" },
          take: 1,
        },
        email_logs: {
          where: { tipe: "NOTA" },
          orderBy: { created_at: "desc" },
          take: 1,
          select: { id: true, status: true, sent_at: true, html_body: true },
        },
      },
    });

    if (!order || order.email !== normalizeEmail(emailParam)) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan atau email tidak sesuai." },
        { status: 404 }
      );
    }

    const latestPayment = order.payments[0] || null;
    const latestNota = order.email_logs[0] || null;

    return NextResponse.json({
      order: {
        id: order.id,
        kode: order.kode,
        nama: order.nama,
        kelas: order.kelas,
        email: order.email,
        waktu_ambil: order.waktu_ambil,
        tanggal_ambil: order.tanggal_ambil.toISOString().slice(0, 10),
        total: order.total,
        status: order.status,
        created_at: order.created_at.toISOString(),
        items: order.items.map((i) => ({
          id: i.id,
          nama: i.nama_snapshot,
          harga: i.harga_snapshot,
          qty: i.qty,
          subtotal: i.subtotal,
          catatan: i.catatan,
        })),
      },
      payment: latestPayment
        ? {
            id: latestPayment.id,
            provider: latestPayment.provider,
            provider_ref: latestPayment.provider_ref,
            amount: latestPayment.amount,
            status: latestPayment.status,
            qris_payload: latestPayment.qris_payload,
            expires_at: latestPayment.expires_at.toISOString(),
            paid_at: latestPayment.paid_at ? latestPayment.paid_at.toISOString() : null,
          }
        : null,
      nota: latestNota
        ? {
            status: latestNota.status,
            sent_at: latestNota.sent_at ? latestNota.sent_at.toISOString() : null,
            hasPreview: Boolean(latestNota.html_body),
            html_body: latestNota.html_body,
          }
        : null,
    });
  } catch (err) {
    console.error("GET /api/orders/[kode] error:", err);
    return NextResponse.json({ error: "Gagal memuat status pesanan." }, { status: 500 });
  }
}
