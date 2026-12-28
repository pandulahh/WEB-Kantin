"use client";

import { useEffect, useState } from "react";
import { formatWibDateTime } from "@/lib/time";

interface StockItem {
  product_id: number;
  nama: string;
  kategori: string;
  mode_stok: string;
  stok_default: number;
  stok_awal: number;
  terjual: number;
  ditahan: number;
  tersedia: number;
}

interface StockLog {
  id: number;
  perubahan: number;
  stok_sebelum: number;
  stok_sesudah: number;
  alasan: string;
  created_at: string;
  product: { nama: string };
  admin: { nama: string } | null;
}

export function AdminStockClient() {
  const [tanggal, setTanggal] = useState("");
  const [items, setItems] = useState<StockItem[]>([]);
  const [logs, setLogs] = useState<StockLog[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/stock", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as {
        tanggal: string;
        items: StockItem[];
        logs: StockLog[];
      };
      setTanggal(json.tanggal);
      setItems(json.items);
      setLogs(json.logs);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const adjust = async (item: StockItem) => {
    const valStr = window.prompt(
      `Ubah stok awal untuk ${item.nama} (saat ini: ${item.stok_awal}):`,
      String(item.stok_awal)
    );
    if (valStr === null) return;
    const newVal = Number(valStr);
    if (!Number.isInteger(newVal) || newVal < 0) {
      window.alert("Masukkan angka bulat >= 0.");
      return;
    }
    const alasan = window.prompt("Alasan perubahan stok (wajib diisi):");
    if (!alasan || alasan.trim().length < 3) return;

    const res = await fetch("/api/admin/stock", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: item.product_id,
        tanggal,
        stok_awal_baru: newVal,
        alasan,
      }),
    });
    const json = (await res.json()) as { error?: string };
    setMsg(res.ok ? "Stok berhasil diperbarui." : json.error || "Gagal.");
    await load();
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-[12px] bg-white border border-[#E1E4DC] px-4 py-2.5 text-sm font-semibold">
          {msg}
        </div>
      )}

      <div className="bg-white border border-[#E1E4DC] rounded-[12px] overflow-x-auto">
        <div className="px-4 py-3 border-b border-[#E1E4DC] text-sm font-bold">
          Stok Hari Ini ({tanggal})
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F6F3] border-b border-[#E1E4DC] text-xs uppercase text-[#5A6B62]">
            <tr>
              <th className="px-4 py-3">Produk</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Stok Awal</th>
              <th className="px-4 py-3">Terjual</th>
              <th className="px-4 py-3">Ditahan</th>
              <th className="px-4 py-3">Tersedia</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E4DC]">
            {items.map((item) => (
              <tr key={item.product_id}>
                <td className="px-4 py-3">
                  <div className="font-semibold">{item.nama}</div>
                  <div className="text-xs text-[#5A6B62]">{item.kategori}</div>
                </td>
                <td className="px-4 py-3 text-xs">{item.mode_stok}</td>
                <td className="px-4 py-3 font-semibold">{item.stok_awal}</td>
                <td className="px-4 py-3">{item.terjual}</td>
                <td className="px-4 py-3 text-[#FFD166] font-semibold">{item.ditahan}</td>
                <td className="px-4 py-3 font-bold text-[#24A879]">{item.tersedia}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => adjust(item)}
                    className="rounded-[12px] border border-[#E1E4DC] px-3 h-8 text-xs font-semibold hover:bg-[#F5F6F3]"
                  >
                    Ubah Stok
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 space-y-3">
        <h2 className="font-bold text-sm">Riwayat Perubahan Stok Manual</h2>
        {logs.length === 0 ? (
          <p className="text-xs text-[#5A6B62]">Belum ada perubahan stok manual.</p>
        ) : (
          <ul className="divide-y divide-[#E1E4DC] text-xs">
            {logs.map((l) => (
              <li key={l.id} className="py-2.5 flex justify-between gap-4">
                <div>
                  <strong>{l.product.nama}</strong>: {l.stok_sebelum} → {l.stok_sesudah} ({l.alasan})
                </div>
                <div className="text-[#5A6B62] shrink-0">
                  {l.admin?.nama || "Admin"} • {formatWibDateTime(l.created_at)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
