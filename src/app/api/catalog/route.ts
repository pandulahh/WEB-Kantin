import { NextRequest, NextResponse } from "next/server";
import { getPublicCatalog } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get("kategori") || undefined;
    const search = searchParams.get("q") || undefined;
    const data = await getPublicCatalog({ categorySlug, search });
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/catalog error:", err);
    return NextResponse.json({ error: "Gagal memuat katalog." }, { status: 500 });
  }
}
