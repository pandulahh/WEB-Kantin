import { NextRequest, NextResponse } from "next/server";
import { EmailStatus, StockMode } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deliverEmailLog } from "@/lib/email";
import { expireOverdueOrders } from "@/lib/payment";
import { ensureDailyStockRow, getCanteenStatus } from "@/lib/schedule";
import { getWibNow } from "@/lib/time";

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  const expected = process.env.CRON_SECRET || "bradis-cron-secret-2026";
  const admin = await getAdminSession();

  if (secret !== expected && !admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const job = searchParams.get("job") || "all";

  const results: Record<string, unknown> = {};

  if (job === "reset-stock" || job === "all") {
    const wib = getWibNow();
    const status = await getCanteenStatus();
    if (status.todayHoursLabel !== "Libur") {
      const dailyProducts = await prisma.product.findMany({
        where: { aktif: true, mode_stok: StockMode.HARIAN },
      });
      for (const p of dailyProducts) {
        await ensureDailyStockRow(p, wib.dateStr);
      }
      results.resetStock = dailyProducts.length;
    } else {
      results.resetStock = "skipped_holiday";
    }
  }

  if (job === "expire-orders" || job === "all") {
    results.expiredOrders = await expireOverdueOrders();
  }

  if (job === "retry-emails" || job === "all") {
    const pending = await prisma.emailLog.findMany({
      where: {
        status: { in: [EmailStatus.PENDING, EmailStatus.FAILED] },
        retry_count: { lt: 3 },
      },
      take: 20,
    });
    for (const e of pending) {
      await deliverEmailLog(e.id);
    }
    results.retriedEmails = pending.length;
  }

  return NextResponse.json({ ok: true, results });
}
