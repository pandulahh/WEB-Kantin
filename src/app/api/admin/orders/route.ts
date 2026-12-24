import { NextRequest, NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { expireOverdueOrders } from "@/lib/payment";
import { getNextOperationalDates } from "@/lib/schedule";
import { dateStrToUtcDateOnly, getWibNow } from "@/lib/time";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    await expireOverdueOrders().catch(() => 0);

    const { searchParams } = new URL(req.url);
    const tab = searchParams.get("tab") || "all"; // all | today | preorder
    const statusParam = searchParams.get("status") || "";
    const q = searchParams.get("q")?.trim() || "";

    const wib = getWibNow();
    const todayDate = dateStrToUtcDateOnly(wib.dateStr);
    const nextOp = await getNextOperationalDates(1, wib.dateStr);
    const nextOpDate = nextOp[0] ? dateStrToUtcDateOnly(nextOp[0].dateStr) : null;

    const where: Record<string, unknown> = {};

    if (tab === "today") {
      where.tanggal_ambil = todayDate;
    } else if (tab === "preorder" && nextOpDate) {
      where.tanggal_ambil = { gte: nextOpDate };
    }

    if (statusParam && Object.values(OrderStatus).includes(statusParam as OrderStatus)) {
      where.status = statusParam as OrderStatus;
    }

    if (q) {
      where.OR = [
        { kode: { contains: q } },
        { nama: { contains: q } },
        { email: { contains: q } },
        { kelas: { contains: q } },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      orderBy: { created_at: "desc" },
      take: 100,
      include: {
        items: true,
        payments: {
          orderBy: { created_at: "desc" },
          take: 1,
        },
      },
    });

    return NextResponse.json({ orders, todayStr: wib.dateStr, nextPreorderStr: nextOp[0]?.dateStr || null });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memuat pesanan." }, { status: 500 });
  }
}
