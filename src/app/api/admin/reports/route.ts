import { NextRequest, NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getWibNow } from "@/lib/time";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const wib = getWibNow();
    const startStr = searchParams.get("start") || wib.dateStr;
    const endStr = searchParams.get("end") || wib.dateStr;

    const start = new Date(`${startStr}T00:00:00.000Z`);
    const end = new Date(`${endStr}T23:59:59.999Z`);

    const paidStatuses = [
      OrderStatus.DIBAYAR,
      OrderStatus.DIPROSES,
      OrderStatus.SIAP_DIAMBIL,
      OrderStatus.SELESAI,
    ];

    const orders = await prisma.order.findMany({
      where: {
        status: { in: paidStatuses },
        created_at: { gte: start, lte: end },
      },
      include: {
        items: {
          include: {
            product: { select: { category: { select: { nama: true } } } },
          },
        },
        payments: { where: { status: "PAID" }, take: 1 },
      },
    });

    let grossRevenue = 0;
    let totalGatewayFee = 0;
    let totalConsignorShare = 0;
    let totalKantinCommission = 0;

    const byProduct = new Map<string, { nama: string; qty: number; revenue: number }>();
    const byCategory = new Map<string, { nama: string; qty: number; revenue: number }>();

    for (const o of orders) {
      grossRevenue += o.total;
      totalGatewayFee += o.payments[0]?.fee_gateway || 0;
      for (const item of o.items) {
        totalConsignorShare += item.bagian_penitip;
        totalKantinCommission += item.komisi_snapshot;

        const pEntry = byProduct.get(item.nama_snapshot) || {
          nama: item.nama_snapshot,
          qty: 0,
          revenue: 0,
        };
        pEntry.qty += item.qty;
        pEntry.revenue += item.subtotal;
        byProduct.set(item.nama_snapshot, pEntry);

        const catName = item.product?.category?.nama || "Lainnya";
        const cEntry = byCategory.get(catName) || { nama: catName, qty: 0, revenue: 0 };
        cEntry.qty += item.qty;
        cEntry.revenue += item.subtotal;
        byCategory.set(catName, cEntry);
      }
    }

    const netRevenue = grossRevenue - totalGatewayFee - totalConsignorShare;

    return NextResponse.json({
      range: { start: startStr, end: endStr },
      summary: {
        orderCount: orders.length,
        grossRevenue,
        totalGatewayFee,
        totalConsignorShare,
        totalKantinCommission,
        netRevenue,
      },
      byProduct: Array.from(byProduct.values()).sort((a, b) => b.revenue - a.revenue),
      byCategory: Array.from(byCategory.values()).sort((a, b) => b.revenue - a.revenue),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memuat laporan." }, { status: 500 });
  }
}
