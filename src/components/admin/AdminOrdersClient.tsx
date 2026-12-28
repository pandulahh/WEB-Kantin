"use client";

import { useCallback, useEffect, useState } from "react";
import { OrderStatus } from "@prisma/client";
import { Mail, Printer, RefreshCw, Search } from "lucide-react";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { formatWibDateTime } from "@/lib/time";
import { formatRupiah } from "@/lib/utils";

interface OrderRow {
  id: number;
  kode: string;
  nama: string;
  kelas: string;
  email: string;
  whatsapp: string | null;
  catatan: string | null;
  waktu_ambil: string;
  tanggal_ambil: string;
  total: number;
  status: OrderStatus;
  dibuka_admin: boolean;
  created_at: string;
  items: { id: number; nama_snapshot: string; qty: number; subtotal: number; catatan: string | null }[];
}

export function AdminOrdersClient() {
  const [tab, setTab] = useState<"all" | "today" | "preorder">("all");
  const [statusFilter, setStatusFilter] = useState("");
  const [q, setQ] = useState("");
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [selected, setSelected] = useState<OrderRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    const params = new URLSearchParams({ tab });
    if (statusFilter) params.set("status", statusFilter);
    if (q) params.set("q", q);
    const res = await fetch(`/api/admin/orders?${params.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { orders: OrderRow[] };
      setOrders(data.orders);
      if (selected) {
        const refreshed = data.orders.find((o) => o.id === selected.id);
        if (refreshed) setSelected(refreshed);
      }
    }
    setLoading(false);
  }, [tab, statusFilter, q, selected]);

  useEffect(() => {
    loadOrders();
    const timer = setInterval(loadOrders, 8000);
    return () => clearInterval(timer);
  }, [loadOrders]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const selectOrder = async (order: OrderRow) => {
    setSelected(order);
    if (!order.dibuka_admin) {
      await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_opened" }),
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, dibuka_admin: true } : o))
      );
    }
  };

  const updateStatus = async (order: OrderRow, nextStatus: OrderStatus) => {
    let alasan = "";
    if (nextStatus === OrderStatus.BATAL) {
      const promptVal = window.prompt(`Alasan pembatalan pesanan ${order.kode}:`);
      if (!promptVal) return;
      alasan = promptVal;
    }

    const res = await fetch(`/api/admin/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_status", status: nextStatus, alasan }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(json.error || "Gagal mengubah status.");
      return;
    }
    showToast(`Pesanan ${order.kode} → ${nextStatus.replaceAll("_", " ")}`);
    await loadOrders();
  };

  const resendNota = async (order: OrderRow) => {
    const res = await fetch(`/api/admin/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "resend_nota" }),
    });
    if (res.ok) showToast(`Nota dikirim ulang ke ${order.email}`);
  };

  const nextActionButton = (order: OrderRow) => {
    if (order.status === OrderStatus.DIBAYAR) {
      return { label: "Mulai Proses", next: OrderStatus.DIPROSES };
    }
    if (order.status === OrderStatus.DIPROSES) {
      return { label: "Siap Diambil", next: OrderStatus.SIAP_DIAMBIL };
    }
    if (order.status === OrderStatus.SIAP_DIAMBIL) {
      return { label: "Selesai", next: OrderStatus.SELESAI };
    }
    return null;
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="no-print fixed top-4 right-4 z-50 rounded-[12px] bg-[#145A45] text-white px-4 py-2.5 text-sm font-semibold">
          {toast}
        </div>
      )}

      {/* Tabs & Filters */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E1E4DC] rounded-[12px] p-3">
        <div className="flex items-center gap-1.5">
          {[
            { id: "all", label: "Semua" },
            { id: "today", label: "Hari Ini" },
            { id: "preorder", label: "Pre-order Berikutnya" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as "all" | "today" | "preorder")}
              className={`px-3.5 h-9 rounded-[12px] text-xs font-semibold transition-colors ${
                tab === t.id
                  ? "bg-[#145A45] text-white"
                  : "bg-[#F5F6F3] text-[#5A6B62] hover:text-[#29352F]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5A6B62] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari kode / nama / email..."
              className="h-9 pl-8 pr-3 rounded-[12px] border border-[#E1E4DC] text-xs w-52"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-2.5 rounded-[12px] border border-[#E1E4DC] text-xs bg-white"
          >
            <option value="">Semua Status</option>
            {Object.values(OrderStatus).map((st) => (
              <option key={st} value={st}>
                {st.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadOrders}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[12px] border border-[#E1E4DC] text-xs font-semibold hover:bg-[#F5F6F3]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Split View: Order List + Side Detail */}
      <div className="grid gap-4 lg:grid-cols-12 items-start">
        <div className="no-print lg:col-span-7 bg-white border border-[#E1E4DC] rounded-[12px] overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-[#5A6B62]">Memuat pesanan...</div>
          ) : orders.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A6B62]">Tidak ada pesanan ditemukan.</div>
          ) : (
            <div className="divide-y divide-[#E1E4DC]">
              {orders.map((o) => {
                const isUnread = !o.dibuka_admin && o.status === OrderStatus.DIBAYAR;
                const nextBtn = nextActionButton(o);
                return (
                  <div
                    key={o.id}
                    onClick={() => selectOrder(o)}
                    className={`p-4 cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      selected?.id === o.id
                        ? "bg-[#FFF8EE]/40"
                        : isUnread
                        ? "bg-[#FEF9C3]/60"
                        : "hover:bg-[#F5F6F3]"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {isUnread && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#FFD166]" title="Pesanan baru" />
                        )}
                        <span className="font-bold text-sm text-[#29352F]">{o.kode}</span>
                        <OrderStatusBadge status={o.status} />
                      </div>
                      <div className="text-sm font-medium text-[#29352F]">
                        {o.nama} ({o.kelas}) • {formatRupiah(o.total)}
                      </div>
                      <div className="text-xs text-[#5A6B62]">
                        Ambil: {o.tanggal_ambil.slice(0, 10)} • {o.waktu_ambil}
                      </div>
                    </div>

                    {nextBtn && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateStatus(o, nextBtn.next);
                        }}
                        className="h-12 px-5 rounded-[12px] bg-[#145A45] text-white text-sm font-bold hover:opacity-90 shrink-0"
                      >
                        {nextBtn.label}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail & Print Panel */}
        <div className="lg:col-span-5 bg-white border border-[#E1E4DC] rounded-[12px] p-5 space-y-4">
          {!selected ? (
            <div className="text-sm text-[#5A6B62] py-12 text-center">
              Pilih pesanan di sebelah kiri untuk melihat detail, cetak daftar siapkan, atau kirim ulang nota.
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-[#E1E4DC] pb-3">
                <div>
                  <div className="text-xs text-[#5A6B62]">{formatWibDateTime(selected.created_at)}</div>
                  <h2 className="text-lg font-bold text-[#29352F]">{selected.kode}</h2>
                </div>
                <OrderStatusBadge status={selected.status} />
              </div>

              <div className="text-sm space-y-1">
                <div>
                  <strong>Pembeli:</strong> {selected.nama} ({selected.kelas})
                </div>
                <div>
                  <strong>Email:</strong> {selected.email}
                </div>
                {selected.whatsapp && (
                  <div>
                    <strong>WhatsApp:</strong> {selected.whatsapp}
                  </div>
                )}
                <div>
                  <strong>Ambil:</strong> {selected.tanggal_ambil.slice(0, 10)} • {selected.waktu_ambil}
                </div>
                {selected.catatan && (
                  <div className="rounded-[12px] bg-[#F5F6F3] p-2.5 text-xs mt-2">
                    <strong>Catatan:</strong> {selected.catatan}
                  </div>
                )}
              </div>

              <div className="border-t border-[#E1E4DC] pt-3 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
                  Daftar Item (Pick List)
                </h3>
                <ul className="divide-y divide-[#E1E4DC] text-sm">
                  {selected.items.map((item) => (
                    <li key={item.id} className="py-2 flex justify-between gap-2">
                      <div>
                        <span className="font-bold">{item.qty}×</span> {item.nama_snapshot}
                        {item.catatan && (
                          <div className="text-xs text-[#5A6B62]">Catatan: {item.catatan}</div>
                        )}
                      </div>
                      <span className="font-semibold">{formatRupiah(item.subtotal)}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-between font-bold text-base pt-2 border-t border-[#E1E4DC]">
                  <span>Total</span>
                  <span>{formatRupiah(selected.total)}</span>
                </div>
              </div>

              {/* Big Status Action + Utility Buttons */}
              <div className="no-print space-y-2.5 pt-2">
                {nextActionButton(selected) && (
                  <button
                    type="button"
                    onClick={() => updateStatus(selected, nextActionButton(selected)!.next)}
                    className="w-full h-12 rounded-[12px] bg-[#145A45] text-white font-bold text-sm hover:opacity-95"
                  >
                    {nextActionButton(selected)!.label}
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => resendNota(selected)}
                    className="inline-flex items-center justify-center gap-1.5 h-10 rounded-[12px] border border-[#E1E4DC] text-xs font-semibold hover:bg-[#F5F6F3]"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Kirim Ulang Nota</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 h-10 rounded-[12px] border border-[#E1E4DC] text-xs font-semibold hover:bg-[#F5F6F3]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak Daftar</span>
                  </button>
                </div>

                {["MENUNGGU_PEMBAYARAN", "DIBAYAR", "DIPROSES", "SIAP_DIAMBIL"].includes(
                  selected.status
                ) && (
                  <button
                    type="button"
                    onClick={() => updateStatus(selected, OrderStatus.BATAL)}
                    className="w-full h-10 rounded-[12px] border border-[#B3261E]/30 text-[#B3261E] text-xs font-semibold hover:bg-[#FEE2E2]"
                  >
                    Batalkan Pesanan
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
