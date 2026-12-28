"use client";

import { useEffect, useState } from "react";
import { ConsignStatus, PayoutStatus, RevenueShareType } from "@prisma/client";
import { formatRupiah } from "@/lib/utils";

interface ConsignReqRow {
  id: number;
  nama_penitip: string;
  kelas_status: string;
  whatsapp: string;
  email: string;
  status: ConsignStatus;
  catatan_admin: string | null;
  data_produk: { nama: string; harga: number; estimasi_stok: number; deskripsi: string }[];
}

interface ConsignorRow {
  id: number;
  nama: string;
  kelas_status: string;
  email: string;
  recap: { qty: number; penjualan: number; komisi: number; hak_penitip: number };
}

interface PayoutRow {
  id: number;
  periode_awal: string;
  periode_akhir: string;
  total_penjualan: number;
  total_komisi: number;
  total_dibayar: number;
  status: PayoutStatus;
  consignor: { nama: string };
}

export function AdminConsignmentsClient() {
  const [requests, setRequests] = useState<ConsignReqRow[]>([]);
  const [consignors, setConsignors] = useState<ConsignorRow[]>([]);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/consignments", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as {
        requests: ConsignReqRow[];
        consignors: ConsignorRow[];
        payouts: PayoutRow[];
      };
      setRequests(json.requests);
      setConsignors(json.consignors);
      setPayouts(json.payouts);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const approveRequest = async (reqRow: ConsignReqRow) => {
    const pctStr = window.prompt(
      `Setujui titipan dari ${reqRow.nama_penitip}. Masukkan komisi kantin dalam persen (%) — misal 10:`,
      "10"
    );
    if (pctStr === null) return;
    const pct = Number(pctStr);
    const res = await fetch("/api/admin/consignments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_request",
        requestId: reqRow.id,
        status: ConsignStatus.DISETUJUI,
        tipe_bagi_hasil: RevenueShareType.PERSEN,
        nilai_bagi_hasil: Number.isFinite(pct) ? pct : 10,
      }),
    });
    if (res.ok) setMsg("Pengajuan disetujui & produk otomatis masuk katalog.");
    await load();
  };

  const rejectOrRevise = async (reqRow: ConsignReqRow, status: ConsignStatus) => {
    const catatan = window.prompt(`Catatan untuk ${reqRow.nama_penitip}:`);
    if (catatan === null) return;
    await fetch("/api/admin/consignments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_request",
        requestId: reqRow.id,
        status,
        catatan_admin: catatan,
      }),
    });
    setMsg(`Pengajuan ditandai ${status}.`);
    await load();
  };

  const createPayout = async (consignor: ConsignorRow) => {
    const start = window.prompt("Periode awal (YYYY-MM-DD):", new Date().toISOString().slice(0, 10));
    if (!start) return;
    const end = window.prompt("Periode akhir (YYYY-MM-DD):", new Date().toISOString().slice(0, 10));
    if (!end) return;

    await fetch("/api/admin/consignments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_payout",
        consignor_id: consignor.id,
        periode_awal: start,
        periode_akhir: end,
      }),
    });
    setMsg(`Pencairan dibuat untuk ${consignor.nama}.`);
    await load();
  };

  const markPaid = async (payoutId: number) => {
    const catatan = window.prompt("Catatan transfer/pencairan (opsional):") || "";
    await fetch("/api/admin/consignments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_payout_paid", payout_id: payoutId, catatan }),
    });
    setMsg("Pencairan ditandai sudah dibayar.");
    await load();
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-[12px] bg-white border border-[#E1E4DC] px-4 py-2.5 text-sm font-semibold">
          {msg}
        </div>
      )}

      {/* Requests Queue */}
      <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 space-y-3">
        <h2 className="font-bold text-sm">Antrean Pengajuan Titip Jualan</h2>
        {requests.length === 0 ? (
          <p className="text-xs text-[#5A6B62]">Belum ada pengajuan masuk.</p>
        ) : (
          <div className="divide-y divide-[#E1E4DC]">
            {requests.map((r) => (
              <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 text-sm">
                  <div className="font-bold">
                    {r.nama_penitip} ({r.kelas_status}) •{" "}
                    <span className="text-xs px-2 py-0.5 rounded bg-[#F5F6F3]">{r.status}</span>
                  </div>
                  <div className="text-xs text-[#5A6B62]">
                    {r.email} • {r.whatsapp}
                  </div>
                  <div className="text-xs">
                    Produk:{" "}
                    {Array.isArray(r.data_produk)
                      ? r.data_produk.map((p) => `${p.nama} (${formatRupiah(p.harga)})`).join(", ")
                      : "-"}
                  </div>
                </div>
                {r.status === "MENUNGGU" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => approveRequest(r)}
                      className="rounded-[12px] bg-[#145A45] text-white px-3 h-9 text-xs font-semibold"
                    >
                      Setujui
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectOrRevise(r, ConsignStatus.REVISI)}
                      className="rounded-[12px] border border-[#E1E4DC] px-3 h-9 text-xs font-semibold"
                    >
                      Revisi
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectOrRevise(r, ConsignStatus.DITOLAK)}
                      className="rounded-[12px] border border-[#B3261E]/30 text-[#B3261E] px-3 h-9 text-xs font-semibold"
                    >
                      Tolak
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Consignors & Revenue Recap (REV-03) */}
      <div className="bg-white border border-[#E1E4DC] rounded-[12px] overflow-x-auto">
        <div className="px-4 py-3 border-b border-[#E1E4DC] font-bold text-sm">
          Rekap Penjualan & Hak Penitip
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F6F3] border-b border-[#E1E4DC] text-xs uppercase text-[#5A6B62]">
            <tr>
              <th className="px-4 py-3">Penitip</th>
              <th className="px-4 py-3">Terjual</th>
              <th className="px-4 py-3">Total Penjualan</th>
              <th className="px-4 py-3">Komisi Kantin</th>
              <th className="px-4 py-3">Hak Penitip</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E4DC]">
            {consignors.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold">{c.nama}</div>
                  <div className="text-xs text-[#5A6B62]">{c.kelas_status}</div>
                </td>
                <td className="px-4 py-3">{c.recap.qty} pcs</td>
                <td className="px-4 py-3">{formatRupiah(c.recap.penjualan)}</td>
                <td className="px-4 py-3 text-[#5A6B62]">{formatRupiah(c.recap.komisi)}</td>
                <td className="px-4 py-3 font-bold text-[#24A879]">
                  {formatRupiah(c.recap.hak_penitip)}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => createPayout(c)}
                    className="rounded-[12px] border border-[#E1E4DC] px-3 h-8 text-xs font-semibold hover:bg-[#F5F6F3]"
                  >
                    Buat Pencairan
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Payout History (REV-04) */}
      <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 space-y-3">
        <h2 className="font-bold text-sm">Riwayat Pencairan Penitip</h2>
        {payouts.length === 0 ? (
          <p className="text-xs text-[#5A6B62]">Belum ada pencairan.</p>
        ) : (
          <div className="divide-y divide-[#E1E4DC] text-sm">
            {payouts.map((p) => (
              <div key={p.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <strong>{p.consignor.nama}</strong> ({p.periode_awal.slice(0, 10)} s/d{" "}
                  {p.periode_akhir.slice(0, 10)}) • Hak:{" "}
                  <strong>{formatRupiah(p.total_dibayar)}</strong>
                </div>
                {p.status === "BELUM" ? (
                  <button
                    type="button"
                    onClick={() => markPaid(p.id)}
                    className="rounded-[12px] bg-[#145A45] text-white px-3 h-8 text-xs font-semibold"
                  >
                    Tandai Sudah Dibayar
                  </button>
                ) : (
                  <span className="rounded-[12px] bg-[#DCFCE7] text-[#166534] px-2.5 py-1 text-xs font-bold">
                    SUDAH DIBAYAR
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
