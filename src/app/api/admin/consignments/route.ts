import { NextRequest, NextResponse } from "next/server";
import { ConsignStatus, EmailType, OrderStatus, PayoutStatus, RevenueShareType, StockMode } from "@prisma/client";
import { logAudit, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendAndLogEmail } from "@/lib/email";
import { dateStrToUtcDateOnly } from "@/lib/time";
import { slugify } from "@/lib/utils";

interface ConsignProductPayload {
  category_id: number;
  nama: string;
  deskripsi: string;
  harga: number;
  estimasi_stok: number;
  foto_url?: string | null;
}

export async function GET() {
  try {
    await requireAdmin();
    const [requests, consignors, payouts, categories, paidItems] = await Promise.all([
      prisma.consignRequest.findMany({ orderBy: { created_at: "desc" }, take: 50 }),
      prisma.consignor.findMany({
        orderBy: { nama: "asc" },
        include: { products: { select: { id: true, nama: true, harga: true, tipe_bagi_hasil: true, nilai_bagi_hasil: true } } },
      }),
      prisma.consignorPayout.findMany({
        orderBy: { created_at: "desc" },
        include: { consignor: { select: { nama: true } } },
      }),
      prisma.category.findMany({ orderBy: { urutan: "asc" } }),
      prisma.orderItem.findMany({
        where: {
          consignor_id: { not: null },
          order: { status: { in: [OrderStatus.DIBAYAR, OrderStatus.DIPROSES, OrderStatus.SIAP_DIAMBIL, OrderStatus.SELESAI] } },
        },
        select: {
          consignor_id: true,
          qty: true,
          subtotal: true,
          komisi_snapshot: true,
          bagian_penitip: true,
        },
      }),
    ]);

    const recapMap = new Map<
      number,
      { qty: number; penjualan: number; komisi: number; hak_penitip: number }
    >();
    for (const item of paidItems) {
      if (!item.consignor_id) continue;
      const cur = recapMap.get(item.consignor_id) || {
        qty: 0,
        penjualan: 0,
        komisi: 0,
        hak_penitip: 0,
      };
      cur.qty += item.qty;
      cur.penjualan += item.subtotal;
      cur.komisi += item.komisi_snapshot;
      cur.hak_penitip += item.bagian_penitip;
      recapMap.set(item.consignor_id, cur);
    }

    const consignorRecaps = consignors.map((c) => ({
      ...c,
      recap: recapMap.get(c.id) || { qty: 0, penjualan: 0, komisi: 0, hak_penitip: 0 },
    }));

    return NextResponse.json({ requests, consignors: consignorRecaps, payouts, categories });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memuat data titip jualan." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = (await req.json()) as {
      action: "review_request" | "create_payout" | "mark_payout_paid";
      requestId?: number;
      status?: ConsignStatus;
      catatan_admin?: string;
      tipe_bagi_hasil?: RevenueShareType;
      nilai_bagi_hasil?: number;
      consignor_id?: number;
      periode_awal?: string;
      periode_akhir?: string;
      catatan?: string;
      payout_id?: number;
    };

    if (body.action === "review_request" && body.requestId && body.status) {
      const reqRow = await prisma.consignRequest.findUnique({ where: { id: body.requestId } });
      if (!reqRow) return NextResponse.json({ error: "Pengajuan tidak ditemukan." }, { status: 404 });

      if (body.status === ConsignStatus.DISETUJUI) {
        const tipe = body.tipe_bagi_hasil || RevenueShareType.PERSEN;
        const nilai = Number(body.nilai_bagi_hasil ?? 10);

        let consignor = await prisma.consignor.findFirst({ where: { email: reqRow.email } });
        if (!consignor) {
          consignor = await prisma.consignor.create({
            data: {
              nama: reqRow.nama_penitip,
              kelas_status: reqRow.kelas_status,
              kontak: reqRow.whatsapp,
              email: reqRow.email,
              aktif: true,
            },
          });
        }

        const produkList = (reqRow.data_produk as unknown as ConsignProductPayload[]) || [];
        for (const p of produkList) {
          let slug = slugify(p.nama);
          const exists = await prisma.product.findUnique({ where: { slug } });
          if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;
          await prisma.product.create({
            data: {
              category_id: p.category_id,
              consignor_id: consignor.id,
              nama: p.nama,
              slug,
              deskripsi: p.deskripsi,
              harga: p.harga,
              foto_url: p.foto_url || null,
              aktif: true,
              mode_stok: StockMode.HARIAN,
              stok_default: p.estimasi_stok || 10,
              bisa_preorder: false,
              tipe_bagi_hasil: tipe,
              nilai_bagi_hasil: nilai,
            },
          });
        }

        await prisma.consignRequest.update({
          where: { id: reqRow.id },
          data: {
            status: ConsignStatus.DISETUJUI,
            consignor_id: consignor.id,
            catatan_admin: body.catatan_admin || null,
          },
        });
      } else {
        await prisma.consignRequest.update({
          where: { id: reqRow.id },
          data: {
            status: body.status,
            catatan_admin: body.catatan_admin || null,
          },
        });
      }

      await sendAndLogEmail({
        tujuan: reqRow.email,
        subjek: `[SMART-K] Status Pengajuan Titip Jualan: ${body.status}`,
        tipe: EmailType.TITIPAN_KEPUTUSAN,
        htmlBody: `<div style="font-family:sans-serif;padding:20px;color:#176B45;">
          <h2>Update Pengajuan Titip Jualan</h2>
          <p>Halo ${reqRow.nama_penitip}, pengajuan titip jualan kamu berstatus: <strong>${body.status}</strong>.</p>
          ${body.catatan_admin ? `<p>Catatan pengurus: ${body.catatan_admin}</p>` : ""}
        </div>`,
      }).catch(() => null);

      await logAudit(
        admin.id,
        "REVIEW_CONSIGN_REQUEST",
        `consign_request:${reqRow.id}`,
        `Status -> ${body.status}`
      );
      return NextResponse.json({ ok: true });
    }

    if (body.action === "create_payout" && body.consignor_id && body.periode_awal && body.periode_akhir) {
      const start = dateStrToUtcDateOnly(body.periode_awal);
      const end = new Date(`${body.periode_akhir}T23:59:59.999Z`);
      const items = await prisma.orderItem.findMany({
        where: {
          consignor_id: body.consignor_id,
          order: {
            status: { in: [OrderStatus.DIBAYAR, OrderStatus.DIPROSES, OrderStatus.SIAP_DIAMBIL, OrderStatus.SELESAI] },
            created_at: { gte: start, lte: end },
          },
        },
      });

      const totalPenjualan = items.reduce((s, i) => s + i.subtotal, 0);
      const totalKomisi = items.reduce((s, i) => s + i.komisi_snapshot, 0);
      const totalDibayar = items.reduce((s, i) => s + i.bagian_penitip, 0);

      const payout = await prisma.consignorPayout.create({
        data: {
          consignor_id: body.consignor_id,
          periode_awal: start,
          periode_akhir: dateStrToUtcDateOnly(body.periode_akhir),
          total_penjualan: totalPenjualan,
          total_komisi: totalKomisi,
          total_dibayar: totalDibayar,
          status: PayoutStatus.BELUM,
          catatan: body.catatan || null,
        },
      });

      await logAudit(admin.id, "CREATE_PAYOUT", `payout:${payout.id}`, `Total hak penitip Rp ${totalDibayar}`);
      return NextResponse.json({ payout });
    }

    if (body.action === "mark_payout_paid" && body.payout_id) {
      await prisma.consignorPayout.update({
        where: { id: body.payout_id },
        data: { status: PayoutStatus.SUDAH, tanggal_bayar: new Date(), catatan: body.catatan || undefined },
      });
      await logAudit(admin.id, "MARK_PAYOUT_PAID", `payout:${body.payout_id}`, "Pencairan ditandai sudah dibayar");
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memproses titip jualan." }, { status: 500 });
  }
}
