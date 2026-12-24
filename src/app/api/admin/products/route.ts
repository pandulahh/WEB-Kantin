import { NextRequest, NextResponse } from "next/server";
import { RevenueShareType, StockMode } from "@prisma/client";
import { z } from "zod";
import { logAudit, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils";

const productSchema = z.object({
  category_id: z.number().int().positive(),
  consignor_id: z.number().int().positive().nullable().optional(),
  nama: z.string().trim().min(2).max(191),
  deskripsi: z.string().trim().min(3),
  harga: z.number().int().min(100),
  foto_url: z.string().trim().max(255).nullable().optional(),
  aktif: z.boolean().default(true),
  mode_stok: z.nativeEnum(StockMode).default(StockMode.HARIAN),
  stok_default: z.number().int().min(0).default(20),
  stok_per_hari: z.record(z.string(), z.number().int().min(0)).nullable().optional(),
  bisa_preorder: z.boolean().default(false),
  maks_hari_preorder: z.number().int().min(1).max(7).default(1),
  tipe_bagi_hasil: z.nativeEnum(RevenueShareType).default(RevenueShareType.NONE),
  nilai_bagi_hasil: z.number().int().min(0).default(0),
});

export async function GET() {
  try {
    await requireAdmin();
    const [products, categories, consignors] = await Promise.all([
      prisma.product.findMany({
        orderBy: [{ category: { urutan: "asc" } }, { id: "asc" }],
        include: {
          category: { select: { id: true, nama: true, slug: true } },
          consignor: { select: { id: true, nama: true } },
        },
      }),
      prisma.category.findMany({ orderBy: { urutan: "asc" } }),
      prisma.consignor.findMany({ where: { aktif: true }, orderBy: { nama: "asc" } }),
    ]);
    return NextResponse.json({ products, categories, consignors });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memuat produk." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const d = parsed.data;
    let slug = slugify(d.nama);
    const exists = await prisma.product.findUnique({ where: { slug } });
    if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const created = await prisma.product.create({
      data: {
        category_id: d.category_id,
        consignor_id: d.consignor_id || null,
        nama: d.nama,
        slug,
        deskripsi: d.deskripsi,
        harga: d.harga,
        foto_url: d.foto_url || null,
        aktif: d.aktif,
        mode_stok: d.mode_stok,
        stok_default: d.stok_default,
        stok_per_hari: d.stok_per_hari ?? undefined,
        bisa_preorder: d.bisa_preorder,
        maks_hari_preorder: d.maks_hari_preorder,
        tipe_bagi_hasil: d.consignor_id ? d.tipe_bagi_hasil : RevenueShareType.NONE,
        nilai_bagi_hasil: d.consignor_id ? d.nilai_bagi_hasil : 0,
      },
    });

    if (created.mode_stok === StockMode.KUMULATIF) {
      await prisma.dailyStock.create({
        data: {
          product_id: created.id,
          tanggal: new Date("1970-01-01T00:00:00.000Z"),
          stok_awal: created.stok_default,
        },
      });
    }

    await logAudit(admin.id, "CREATE_PRODUCT", `product:${created.id}`, `Tambah produk ${created.nama}`);
    return NextResponse.json({ product: created });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal membuat produk." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = (await req.json()) as { id: number } & Record<string, unknown>;
    if (!body.id) return NextResponse.json({ error: "ID produk wajib." }, { status: 400 });

    const parsed = productSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const d = parsed.data;
    const prev = await prisma.product.findUnique({ where: { id: body.id } });
    if (!prev) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });

    const updated = await prisma.product.update({
      where: { id: body.id },
      data: {
        category_id: d.category_id,
        consignor_id: d.consignor_id === undefined ? undefined : d.consignor_id,
        nama: d.nama,
        deskripsi: d.deskripsi,
        harga: d.harga,
        foto_url: d.foto_url === undefined ? undefined : d.foto_url,
        aktif: d.aktif,
        mode_stok: d.mode_stok,
        stok_default: d.stok_default,
        stok_per_hari: d.stok_per_hari === undefined ? undefined : d.stok_per_hari ?? undefined,
        bisa_preorder: d.bisa_preorder,
        maks_hari_preorder: d.maks_hari_preorder,
        tipe_bagi_hasil: d.tipe_bagi_hasil,
        nilai_bagi_hasil: d.nilai_bagi_hasil,
      },
    });

    await logAudit(
      admin.id,
      "UPDATE_PRODUCT",
      `product:${updated.id}`,
      `Ubah produk ${updated.nama} (harga ${prev.harga} -> ${updated.harga})`
    );
    return NextResponse.json({ product: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal mengubah produk." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    if (!id) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

    // Soft-deactivate if referenced by order_items
    const orderCount = await prisma.orderItem.count({ where: { product_id: id } });
    if (orderCount > 0) {
      await prisma.product.update({ where: { id }, data: { aktif: false } });
      await logAudit(admin.id, "DEACTIVATE_PRODUCT", `product:${id}`, "Nonaktifkan produk (sudah ada pesanan)");
      return NextResponse.json({ ok: true, softDeactivated: true });
    }

    await prisma.product.delete({ where: { id } });
    await logAudit(admin.id, "DELETE_PRODUCT", `product:${id}`, "Hapus produk");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal menghapus produk." }, { status: 500 });
  }
}
