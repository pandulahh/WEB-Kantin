"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { formatRupiah } from "@/lib/utils";

interface ReportData {
  range: { start: string; end: string };
  summary: {
    orderCount: number;
    grossRevenue: number;
    totalGatewayFee: number;
    totalConsignorShare: number;
    totalKantinCommission: number;
    netRevenue: number;
  };
  byProduct: { nama: string; qty: number; revenue: number }[];
  byCategory: { nama: string; qty: number; revenue: number }[];
}

export function AdminReportsClient({ defaultDate }: { defaultDate: string }) {
  const [start, setStart] = useState(defaultDate);
  const [end, setEnd] = useState(defaultDate);
  const [data, setData] = useState<ReportData | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/reports?start=${start}&end=${end}`, { cache: "no-store" });
    if (res.ok) {
      setData((await res.json()) as ReportData);
    }
  }, [start, end]);

  useEffect(() => {
    load();
  }, [load]);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ["Produk", "Qty Terjual", "Pendapatan (Rp)"],
      ...data.byProduct.map((p) => [p.nama, String(p.qty), String(p.revenue)]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-kantin-bradis-${start}-${end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="h-9 px-3 rounded-[12px] border border-[#E1E4DC] text-xs"
          />
          <span>s/d</span>
          <input
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="h-9 px-3 rounded-[12px] border border-[#E1E4DC] text-xs"
          />
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#145A45] text-white px-4 h-9 text-xs font-semibold"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Ekspor CSV</span>
        </button>
      </div>

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4">
              <div className="text-xs text-[#5A6B62]">Pendapatan Kotor ({data.summary.orderCount} order)</div>
              <div className="text-xl font-bold mt-1">{formatRupiah(data.summary.grossRevenue)}</div>
            </div>
            <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4">
              <div className="text-xs text-[#5A6B62]">Biaya Gateway (Ditanggung Kantin)</div>
              <div className="text-xl font-bold text-[#FFD166] mt-1">
                -{formatRupiah(data.summary.totalGatewayFee)}
              </div>
            </div>
            <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4">
              <div className="text-xs text-[#5A6B62]">Hak Penitip</div>
              <div className="text-xl font-bold text-[#5A6B62] mt-1">
                -{formatRupiah(data.summary.totalConsignorShare)}
              </div>
            </div>
            <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4">
              <div className="text-xs text-[#5A6B62]">Pendapatan Bersih Kantin</div>
              <div className="text-xl font-bold text-[#24A879] mt-1">
                {formatRupiah(data.summary.netRevenue)}
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 space-y-3">
              <h2 className="font-bold text-sm">Penjualan per Kategori</h2>
              <div className="divide-y divide-[#E1E4DC] text-sm">
                {data.byCategory.map((c) => (
                  <div key={c.nama} className="py-2 flex justify-between">
                    <span>
                      {c.nama} ({c.qty} pcs)
                    </span>
                    <span className="font-semibold">{formatRupiah(c.revenue)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 space-y-3">
              <h2 className="font-bold text-sm">Penjualan per Produk</h2>
              <div className="divide-y divide-[#E1E4DC] text-sm">
                {data.byProduct.map((p) => (
                  <div key={p.nama} className="py-2 flex justify-between">
                    <span>
                      {p.nama} ({p.qty} pcs)
                    </span>
                    <span className="font-semibold">{formatRupiah(p.revenue)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
