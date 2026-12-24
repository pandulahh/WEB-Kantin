import Link from "next/link";
import { redirect } from "next/navigation";
import { OrderStatus } from "@prisma/client";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureDailyStockRow, getCanteenStatus } from "@/lib/schedule";
import { getAllSettings } from "@/lib/settings";
import { dateStrToUtcDateOnly, getWibNow } from "@/lib/time";
import { formatRupiah } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  const wib = getWibNow();
  const todayUtc = dateStrToUtcDateOnly(wib.dateStr);
  const [canteenStatus, settings, todayOrders, pendingConsignCount, products] = await Promise.all([
    getCanteenStatus(),
    getAllSettings(),
    prisma.order.findMany({
      where: { tanggal_ambil: todayUtc },
      orderBy: { created_at: "desc" },
      include: { items: true },
    }),
    prisma.consignRequest.count({ where: { status: "MENUNGGU" } }),
    prisma.product.findMany({ where: { aktif: true } }),
  ]);

  const lowThreshold = Number(settings.low_stock_threshold) || 5;
  const stockChecks = await Promise.all(
    products.map(async (p) => {
      const row = await ensureDailyStockRow(p, wib.dateStr);
      const tersedia = Math.max(0, row.stok_awal - row.terjual - row.ditahan);
      return { id: p.id, nama: p.nama, tersedia };
    })
  );
  const lowStockItems = stockChecks.filter((s) => s.tersedia <= lowThreshold);

  const paidStatuses = new Set<OrderStatus>([
    OrderStatus.DIBAYAR,
    OrderStatus.DIPROSES,
    OrderStatus.SIAP_DIAMBIL,
    OrderStatus.SELESAI,
  ]);
  const paidOrders = todayOrders.filter((o) => paidStatuses.has(o.status));
  const todayRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
  const waitingProcessCount = todayOrders.filter(
    (o) => o.status === OrderStatus.DIBAYAR || o.status === OrderStatus.DIPROSES
  ).length;

  // Top products today
  const prodCount = new Map<string, number>();
  for (const o of paidOrders) {
    for (const item of o.items) {
      prodCount.set(item.nama_snapshot, (prodCount.get(item.nama_snapshot) || 0) + item.qty);
    }
  }
  const topProducts = Array.from(prodCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <AdminShell
      admin={admin}
      title="Dashboard"
      canteenOpen={canteenStatus.isOpen}
      emergencyClosed={canteenStatus.emergencyClosed}
      lowStockCount={lowStockItems.length}
    >
      <div className="space-y-6">
        {/* 4 Summary Cards (design.md B3) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[10px] bg-white border border-[#E1E4DC] p-4">
            <div className="text-xs font-semibold text-[#5A6B62]">Pesanan Hari Ini</div>
            <div className="text-2xl font-bold text-[#26332C] mt-1">{paidOrders.length}</div>
            <div className="text-xs text-[#5A6B62] mt-1">Total masuk: {todayOrders.length}</div>
          </div>

          <div className="rounded-[10px] bg-white border border-[#E1E4DC] p-4">
            <div className="text-xs font-semibold text-[#5A6B62]">Pendapatan Hari Ini</div>
            <div className="text-2xl font-bold text-[#26332C] mt-1">{formatRupiah(todayRevenue)}</div>
            <div className="text-xs text-[#2FA36B] mt-1">Pesanan terbayar</div>
          </div>

          <div className="rounded-[10px] bg-white border border-[#E1E4DC] p-4">
            <div className="text-xs font-semibold text-[#5A6B62]">Menunggu Diproses</div>
            <div className="text-2xl font-bold text-[#F5B942] mt-1">{waitingProcessCount}</div>
            <Link href="/admin/pesanan" className="text-xs font-semibold text-[#176B45] hover:underline mt-1 inline-block">
              Buka antrean pesanan →
            </Link>
          </div>

          <div className="rounded-[10px] bg-white border border-[#E1E4DC] p-4">
            <div className="text-xs font-semibold text-[#5A6B62]">Stok Menipis & Titipan</div>
            <div className="text-2xl font-bold text-[#26332C] mt-1">
              {lowStockItems.length} <span className="text-sm font-normal text-[#5A6B62]">produk</span>
            </div>
            <div className="text-xs text-[#5A6B62] mt-1">
              Pengajuan titipan menunggu: <strong>{pendingConsignCount}</strong>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Recent Orders */}
          <div className="lg:col-span-8 rounded-[10px] bg-white border border-[#E1E4DC] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E1E4DC] flex items-center justify-between">
              <h2 className="font-bold text-sm text-[#26332C]">Pesanan Terbaru Hari Ini</h2>
              <Link href="/admin/pesanan" className="text-xs font-semibold text-[#176B45] hover:underline">
                Lihat semua
              </Link>
            </div>
            {todayOrders.length === 0 ? (
              <div className="p-6 text-sm text-[#5A6B62]">Belum ada pesanan hari ini.</div>
            ) : (
              <div className="divide-y divide-[#E1E4DC]">
                {todayOrders.slice(0, 8).map((o) => (
                  <div key={o.id} className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-semibold text-[#26332C]">
                        {o.kode} • {o.nama} ({o.kelas})
                      </div>
                      <div className="text-xs text-[#5A6B62]">
                        {o.waktu_ambil} • {formatRupiah(o.total)}
                      </div>
                    </div>
                    <OrderStatusBadge status={o.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Products & Low Stock */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-[10px] bg-white border border-[#E1E4DC] p-4 space-y-3">
              <h2 className="font-bold text-sm text-[#26332C]">Produk Terlaris Hari Ini</h2>
              {topProducts.length === 0 ? (
                <p className="text-xs text-[#5A6B62]">Belum ada penjualan hari ini.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {topProducts.map(([name, qty]) => (
                    <li key={name} className="flex justify-between">
                      <span className="truncate">{name}</span>
                      <span className="font-bold">{qty}×</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-[10px] bg-white border border-[#E1E4DC] p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h2 className="font-bold text-sm text-[#26332C]">Stok Menipis (≤ {lowThreshold})</h2>
                <Link href="/admin/stok" className="text-xs font-semibold text-[#176B45] hover:underline">
                  Kelola
                </Link>
              </div>
              {lowStockItems.length === 0 ? (
                <p className="text-xs text-[#2FA36B]">Semua stok aman.</p>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {lowStockItems.map((s) => (
                    <li key={s.id} className="flex justify-between text-xs">
                      <span>{s.nama}</span>
                      <span className="font-bold text-[#F5B942]">Sisa {s.tersedia}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
