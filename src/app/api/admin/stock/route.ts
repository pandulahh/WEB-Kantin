import { NextRequest, NextResponse } from "next/server";
import { logAudit, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureDailyStockRow, getStockBucketDateStr } from "@/lib/schedule";
import { dateStrToUtcDateOnly, getWibNow } from "@/lib/time";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const wib = getWibNow();
    const tanggal = searchParams.get("tanggal") || wib.dateStr;

    const products = await prisma.product.findMany({
      orderBy: [{ category: { urutan: "asc" } }, { id: "asc" }],
      include: { category: { select: { nama: true } } },
    });

    const items = await Promise.all(
      products.map(async (p) => {
        const row = await ensureDailyStockRow(p, tanggal);
        return {
          product_id: p.id,
          nama: p.nama,
          kategori: p.category.nama,
          mode_stok: p.mode_stok,
          stok_default: p.stok_default,
          stok_per_hari: p.stok_per_hari,
          stok_awal: row.stok_awal,
          terjual: row.terjual,
          ditahan: row.ditahan,
          tersedia: Math.max(0, row.stok_awal - row.terjual - row.ditahan),
        };
      })
    );

    const logs = await prisma.stockAdjustmentLog.findMany({
      orderBy: { created_at: "desc" },
      take: 30,
      include: {
        product: { select: { nama: true } },
        admin: { select: { nama: true } },
      },
    });

    return NextResponse.json({ tanggal, items, logs });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memuat stok." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = (await req.json()) as {
      product_id: number;
      tanggal?: string;
      stok_awal_baru: number;
      alasan: string;
    };

    if (!body.alasan || body.alasan.trim().length < 3) {
      return NextResponse.json(
        { error: "Alasan perubahan stok wajib diisi (STK-07)." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(body.stok_awal_baru) || body.stok_awal_baru < 0) {
      return NextResponse.json({ error: "Stok baru harus angka >= 0." }, { status: 400 });
    }

    const wib = getWibNow();
    const targetDateStr = body.tanggal || wib.dateStr;
    const product = await prisma.product.findUnique({ where: { id: body.product_id } });
    if (!product) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });

    const row = await ensureDailyStockRow(product, targetDateStr);
    const bucketStr = getStockBucketDateStr(product.mode_stok, targetDateStr);
    const bucketDate = dateStrToUtcDateOnly(bucketStr);

    await prisma.$transaction(async (tx) => {
      await tx.dailyStock.update({
        where: { id: row.id },
        data: { stok_awal: body.stok_awal_baru },
      });
      await tx.stockAdjustmentLog.create({
        data: {
          product_id: product.id,
          admin_id: admin.id,
          tanggal: bucketDate,
          perubahan: body.stok_awal_baru - row.stok_awal,
          stok_sebelum: row.stok_awal,
          stok_sesudah: body.stok_awal_baru,
          alasan: body.alasan.trim(),
        },
      });
    });

    await logAudit(
      admin.id,
      "ADJUST_STOCK",
      `product:${product.id}`,
      `${product.nama} (${bucketStr}): ${row.stok_awal} -> ${body.stok_awal_baru}. Alasan: ${body.alasan}`
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal mengubah stok." }, { status: 500 });
  }
}
