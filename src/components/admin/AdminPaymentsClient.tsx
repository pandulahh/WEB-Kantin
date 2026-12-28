"use client";

import { useEffect, useState } from "react";
import { AdminRole, PaymentStatus } from "@prisma/client";
import { RefreshCw } from "lucide-react";
import { formatWibDateTime } from "@/lib/time";
import { formatRupiah } from "@/lib/utils";

interface PaymentRow {
  id: number;
  provider: string;
  provider_ref: string;
  amount: number;
  fee_gateway: number;
  status: PaymentStatus;
  alasan_manual: string | null;
  created_at: string;
  paid_at: string | null;
  order: {
    kode: string;
    nama: string;
    kelas: string;
    email: string;
    status: string;
  };
}

export function AdminPaymentsClient({ role }: { role: AdminRole }) {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/payments", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { payments: PaymentRow[] };
      setPayments(json.payments);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (
    paymentId: number,
    action: "reconcile" | "mark_paid_manual" | "refund" | "reactivate_late"
  ) => {
    let alasan = "";
    if (action !== "reconcile") {
      const input = window.prompt("Masukkan alasan wajib untuk tindakan ini:");
      if (!input || input.trim().length < 3) return;
      alasan = input.trim();
    }

    const res = await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId, action, alasan }),
    });
    const json = (await res.json()) as { error?: string };
    setMsg(res.ok ? "Tindakan berhasil dijalankan." : json.error || "Gagal.");
    await load();
  };

  const isSuper = role === AdminRole.SUPER_ADMIN;

  return (
    <div className="space-y-4">
      {msg && (
        <div className="rounded-[12px] bg-white border border-[#E1E4DC] px-4 py-2.5 text-sm font-semibold text-[#145A45]">
          {msg}
        </div>
      )}

      <div className="bg-white border border-[#E1E4DC] rounded-[12px] overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F6F3] border-b border-[#E1E4DC] text-xs uppercase text-[#5A6B62]">
            <tr>
              <th className="px-4 py-3">Pesanan</th>
              <th className="px-4 py-3">Provider / Ref</th>
              <th className="px-4 py-3">Nominal</th>
              <th className="px-4 py-3">Biaya GW</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Waktu</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E4DC]">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-[#5A6B62]">
                  Memuat transaksi...
                </td>
              </tr>
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-[#5A6B62]">
                  Belum ada transaksi pembayaran.
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className="hover:bg-[#F5F6F3]/60">
                  <td className="px-4 py-3">
                    <div className="font-bold">{p.order.kode}</div>
                    <div className="text-xs text-[#5A6B62]">
                      {p.order.nama} ({p.order.kelas})
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-semibold">{p.provider}</div>
                    <div className="text-[#5A6B62]">{p.provider_ref}</div>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatRupiah(p.amount)}</td>
                  <td className="px-4 py-3 text-xs text-[#5A6B62]">{formatRupiah(p.fee_gateway)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-[12px] px-2 py-0.5 text-xs font-bold ${
                        p.status === "PAID"
                          ? "bg-[#DCFCE7] text-[#166534]"
                          : p.status === "LATE_PAID"
                          ? "bg-[#FEF3C7] text-[#92400E]"
                          : p.status === "REFUNDED"
                          ? "bg-[#FEE2E2] text-[#991B1B]"
                          : "bg-[#E5E7EB] text-[#374151]"
                      }`}
                    >
                      {p.status}
                    </span>
                    {p.alasan_manual && (
                      <div className="text-[11px] text-[#5A6B62] mt-0.5">{p.alasan_manual}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5A6B62]">
                    {formatWibDateTime(p.paid_at || p.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => act(p.id, "reconcile")}
                        className="inline-flex items-center gap-1 rounded-[12px] border border-[#E1E4DC] px-2.5 h-8 text-xs font-semibold hover:bg-[#F5F6F3]"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Cek</span>
                      </button>
                      {isSuper && p.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => act(p.id, "mark_paid_manual")}
                          className="rounded-[12px] bg-[#145A45] text-white px-2.5 h-8 text-xs font-semibold"
                        >
                          Lunas Manual
                        </button>
                      )}
                      {isSuper && p.status === "LATE_PAID" && (
                        <button
                          type="button"
                          onClick={() => act(p.id, "reactivate_late")}
                          className="rounded-[12px] bg-[#FFD166] text-white px-2.5 h-8 text-xs font-semibold"
                        >
                          Aktifkan Ulang
                        </button>
                      )}
                      {isSuper && ["PAID", "LATE_PAID"].includes(p.status) && (
                        <button
                          type="button"
                          onClick={() => act(p.id, "refund")}
                          className="rounded-[12px] border border-[#B3261E]/30 text-[#B3261E] px-2.5 h-8 text-xs font-semibold hover:bg-[#FEE2E2]"
                        >
                          Refund
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
