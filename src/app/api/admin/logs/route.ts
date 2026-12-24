import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const aksi = searchParams.get("aksi") || "";
    const q = searchParams.get("q")?.trim() || "";

    const where: Record<string, unknown> = {};
    if (aksi) where.aksi = aksi;
    if (q) {
      where.OR = [{ target: { contains: q } }, { detail: { contains: q } }];
    }

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { created_at: "desc" },
      take: 100,
      include: { admin: { select: { nama: true, email: true } } },
    });
    return NextResponse.json({ logs });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memuat log aktivitas." }, { status: 500 });
  }
}
