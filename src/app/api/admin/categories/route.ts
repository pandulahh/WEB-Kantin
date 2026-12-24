import { NextRequest, NextResponse } from "next/server";
import { logAudit, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils";

export async function GET() {
  try {
    await requireAdmin();
    const categories = await prisma.category.findMany({
      orderBy: { urutan: "asc" },
      include: { _count: { select: { products: true } } },
    });
    return NextResponse.json({ categories });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memuat kategori." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = (await req.json()) as {
      nama: string;
      deskripsi_singkat: string;
      ikon: string;
      warna_aksen: string;
      foto_kolase_url?: string | null;
    };
    const count = await prisma.category.count();
    const cat = await prisma.category.create({
      data: {
        nama: body.nama,
        slug: slugify(body.nama),
        urutan: count + 1,
        deskripsi_singkat: body.deskripsi_singkat,
        ikon: body.ikon || "utensils",
        warna_aksen: body.warna_aksen || "#FFF8EC",
        foto_kolase_url: body.foto_kolase_url || null,
      },
    });
    await logAudit(admin.id, "CREATE_CATEGORY", `category:${cat.id}`, `Tambah kategori ${cat.nama}`);
    return NextResponse.json({ category: cat });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal menambah kategori." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = (await req.json()) as {
      id: number;
      nama?: string;
      urutan?: number;
      deskripsi_singkat?: string;
      ikon?: string;
      warna_aksen?: string;
      foto_kolase_url?: string | null;
    };
    const updated = await prisma.category.update({
      where: { id: body.id },
      data: {
        nama: body.nama,
        urutan: body.urutan,
        deskripsi_singkat: body.deskripsi_singkat,
        ikon: body.ikon,
        warna_aksen: body.warna_aksen,
        foto_kolase_url: body.foto_kolase_url,
      },
    });
    await logAudit(admin.id, "UPDATE_CATEGORY", `category:${updated.id}`, `Ubah kategori ${updated.nama}`);
    return NextResponse.json({ category: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal mengubah kategori." }, { status: 500 });
  }
}
