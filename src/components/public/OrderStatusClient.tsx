"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { CheckCircle2, Clock, Mail, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { formatRupiah } from "@/lib/utils";

interface OrderDetailResponse {
  order: {
    id: number;
    kode: string;
    nama: string;
    kelas: string;
    email: string;
    waktu_ambil: string;
    tanggal_ambil: string;
    total: number;
    status: string;
    items: { id: number; nama: string; harga: number; qty: number; subtotal: number; catatan?: string }[];
  };
  payment: {
    id: number;
    provider: string;
    provider_ref: string;
    amount: number;
    status: string;
    qris_payload: string | null;
    expires_at: string;
    paid_at: string | null;
  } | null;
  nota: {
    status: string;
    sent_at: string | null;
    hasPreview: boolean;
    html_body: string | null;
  } | null;
}

export function OrderStatusClient({ kode }: { kode: string }) {
  const searchParams = useSearchParams();
  const [emailInput, setEmailInput] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [data, setData] = useState<OrderDetailResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simMessage, setSimMessage] = useState<string | null>(null);
  const [showNotaPreview, setShowNotaPreview] = useState(false);

  useEffect(() => {
    const qEmail = searchParams.get("email") || sessionStorage.getItem("bradis_last_order_email");
    if (qEmail) {
      setVerifiedEmail(qEmail);
      setEmailInput(qEmail);
    }
  }, [searchParams]);

  const fetchOrder = useCallback(async () => {
    if (!verifiedEmail) return;
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(kode)}?email=${encodeURIComponent(verifiedEmail)}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as OrderDetailResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "Pesanan tidak ditemukan.");
        return;
      }
      setError(null);
      setData(json);

      if (json.payment?.qris_payload && json.order.status === "MENUNGGU_PEMBAYARAN") {
        const url = await QRCode.toDataURL(json.payment.qris_payload, {
          width: 280,
          margin: 2,
          color: { dark: "#145A45", light: "#FFFFFF" },
        });
        setQrDataUrl(url);
      }
    } catch {
      setError("Gagal memuat status pesanan.");
    }
  }, [kode, verifiedEmail]);

  useEffect(() => {
    fetchOrder();
    const poll = setInterval(fetchOrder, 3000);
    return () => clearInterval(poll);
  }, [fetchOrder]);

  useEffect(() => {
    if (!data?.payment?.expires_at || data.order.status !== "MENUNGGU_PEMBAYARAN") {
      setSecondsLeft(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(data.payment!.expires_at).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
      if (diff === 0) fetchOrder();
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [data?.payment?.expires_at, data?.order.status, fetchOrder]);

  const simulateWebhook = async (duplicateTest = false) => {
    if (!data?.payment) return;
    setSimulating(true);
    setSimMessage(null);
    try {
      const eventId = `SBX-EVT-${data.order.kode}`;
      const res = await fetch("/api/webhooks/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "SANDBOX",
          event_id: duplicateTest ? eventId : `${eventId}-${Date.now()}`,
          order_id: data.order.kode,
          transaction_id: data.payment.provider_ref,
          transaction_status: "settlement",
        }),
      });
      const json = (await res.json()) as { alreadyProcessed?: boolean; latePayment?: boolean };
      if (json.alreadyProcessed) {
        setSimMessage("Webhook ganda diabaikan (idempoten: nota tidak dikirim dua kali).");
      } else if (json.latePayment) {
        setSimMessage("Pembayaran terlambat tercatat untuk ditinjau admin.");
      } else {
        setSimMessage("Pembayaran QRIS berhasil disimulasikan! Nota dikirim.");
      }
      await fetchOrder();
    } finally {
      setSimulating(false);
    }
  };

  if (!verifiedEmail) {
    return (
      <div className="max-w-[520px] mx-auto px-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setVerifiedEmail(emailInput.trim().toLowerCase());
          }}
          className="rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/12 p-6 sm:p-8 space-y-4"
        >
          <h1 className="text-2xl font-bold text-[#145A45]">Cek Pesanan {kode}</h1>
          <p className="text-sm text-[#5A6B62]">
            Masukkan email yang kamu gunakan saat checkout untuk melihat QRIS dan status pesanan.
          </p>
          <input
            type="email"
            required
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="nama@email.com"
            className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
          />
          <button
            type="submit"
            className="w-full rounded-[12px] bg-[#FF784F] text-[#145A45] h-[48px] font-bold text-base"
          >
            Buka Pesanan
          </button>
        </form>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-[520px] mx-auto px-4">
        <div className="rounded-[12px] bg-[#FFFFFF] p-8 text-center space-y-4">
          <XCircle className="w-12 h-12 text-[#B3261E] mx-auto" />
          <h1 className="text-xl font-bold text-[#145A45]">{error}</h1>
          <button
            type="button"
            onClick={() => {
              setVerifiedEmail(null);
              setError(null);
            }}
            className="rounded-[12px] bg-[#FFF8EE] px-6 h-[44px] font-bold text-sm"
          >
            Coba email lain
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-[560px] mx-auto px-4">
        <div className="h-96 rounded-[12px] bg-[#FFF8EE] animate-pulse" />
      </div>
    );
  }

  const { order, payment, nota } = data;
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const countdownStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const isUrgent = secondsLeft > 0 && secondsLeft <= 120;

  return (
    <div className="max-w-[600px] mx-auto px-4 space-y-5">
      <div className="rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/12 p-6 sm:p-8 text-center space-y-5">
        {order.status === "MENUNGGU_PEMBAYARAN" && payment && (
          <>
            <div>
              <span className="inline-block rounded-[12px] bg-[#FFF8EE] px-3.5 py-1 text-xs font-bold text-[#145A45]">
                {order.kode}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#145A45] mt-3">
                Scan untuk membayar
              </h1>
              <div className="text-3xl font-bold text-[#145A45] mt-2">
                {formatRupiah(order.total)}
              </div>
              <p className="text-xs text-[#5A6B62] mt-1">Tanpa biaya layanan</p>
            </div>

            {qrDataUrl && (
              <div className="inline-block rounded-[12px] bg-white p-4 border border-[#145A45]/10">
                <img
                  src={qrDataUrl}
                  alt={`QRIS Pesanan ${order.kode}`}
                  className="w-[240px] h-[240px] mx-auto"
                />
              </div>
            )}

            <div className="space-y-1">
              <div
                className={`text-3xl font-bold tabular-nums ${
                  isUrgent ? "text-[#FFD166]" : "text-[#145A45]"
                }`}
              >
                {countdownStr}
              </div>
              <p className="text-xs font-medium text-[#5A6B62]">
                QR berlaku 10 menit • Stok ditahan selama menunggu pembayaran
              </p>
            </div>

            {/* Sandbox QRIS Simulator */}
            {payment.provider === "SANDBOX" && (
              <div className="rounded-[12px] bg-[#FFF8EE]/70 border border-[#145A45]/15 p-4 text-left space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#145A45]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Mode Sandbox QRIS Simulator</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={simulating}
                    onClick={() => simulateWebhook(false)}
                    className="flex-1 rounded-[12px] bg-[#FF784F] text-[#145A45] px-4 h-[44px] font-bold text-sm hover:brightness-95"
                  >
                    {simulating ? "Memproses..." : "Simulasikan Bayar Sukses"}
                  </button>
                  <button
                    type="button"
                    disabled={simulating}
                    onClick={() => simulateWebhook(true)}
                    className="rounded-[12px] border border-[#145A45]/30 px-4 h-[44px] font-semibold text-xs text-[#145A45] hover:bg-white/60"
                  >
                    Uji Webhook Ganda
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {order.status === "KEDALUWARSA" && (
          <div className="space-y-4 py-4">
            <div className="w-16 h-16 rounded-[12px] bg-[#B3261E]/10 mx-auto flex items-center justify-center">
              <Clock className="w-8 h-8 text-[#B3261E]" strokeWidth={1.75} />
            </div>
            <h1 className="text-2xl font-bold text-[#145A45]">QR kedaluwarsa</h1>
            <p className="text-sm text-[#5A6B62]">
              Batas waktu 10 menit telah berakhir dan stok yang ditahan sudah dikembalikan otomatis.
            </p>
            <Link
              href="/menu"
              className="inline-flex items-center justify-center rounded-[12px] bg-[#FF784F] text-[#145A45] px-7 h-[48px] font-bold"
            >
              Pesan lagi
            </Link>
          </div>
        )}

        {["DIBAYAR", "DIPROSES", "SIAP_DIAMBIL", "SELESAI"].includes(order.status) && (
          <div className="space-y-4 py-2">
            <div className="w-16 h-16 rounded-[12px] bg-[#24A879]/15 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9 text-[#24A879]" strokeWidth={1.75} />
            </div>
            <div>
              <span className="inline-block rounded-[12px] bg-[#FFF8EE] px-3.5 py-1 text-xs font-bold text-[#145A45]">
                {order.kode}
              </span>
              <h1 className="text-2xl font-bold text-[#29352F] mt-2">
                {order.status === "SIAP_DIAMBIL"
                  ? "Pesanan Siap Diambil!"
                  : order.status === "SELESAI"
                  ? "Pesanan Selesai"
                  : order.status === "DIPROSES"
                  ? "Pesanan Sedang Diproses"
                  : "Pesanan Diterima"}
              </h1>
              <p className="text-sm text-[#5A6B62] mt-1">
                Pembayaran terkonfirmasi • Ambil pada {order.waktu_ambil}
              </p>
            </div>

            {/* 4-Step Real Order Status Tracker */}
            <ol
              aria-label="Progres status pesanan"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left pt-2"
            >
              {[
                { key: "DIBAYAR", label: "Pesanan diterima" },
                { key: "DIPROSES", label: "Sedang diproses" },
                { key: "SIAP_DIAMBIL", label: "Siap diambil" },
                { key: "SELESAI", label: "Selesai" },
              ].map((step, idx) => {
                const orderFlow = ["DIBAYAR", "DIPROSES", "SIAP_DIAMBIL", "SELESAI"];
                const currentIdx = orderFlow.indexOf(order.status);
                const isReached = idx <= currentIdx;
                const isCurrent = idx === currentIdx;
                return (
                  <li
                    key={step.key}
                    className={`rounded-[12px] px-3 py-2 border text-xs font-semibold transition-colors ${
                      isCurrent
                        ? "bg-[#24A879]/15 border-[#24A879] text-[#145A45]"
                        : isReached
                        ? "bg-white border-[#24A879]/40 text-[#29352F]"
                        : "bg-white/60 border-[#29352F]/10 text-[#5A6B62]"
                    }`}
                  >
                    <div className="text-[10px] opacity-75">Langkah {idx + 1}</div>
                    <div>{step.label}</div>
                  </li>
                );
              })}
            </ol>

            <div className="inline-flex items-center gap-2 rounded-[12px] bg-white px-4 py-2 text-xs font-semibold text-[#24A879] border border-[#24A879]/25">
              <Mail className="w-4 h-4" />
              <span>Nota dikirim ke {order.email}</span>
            </div>

            {nota?.html_body && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowNotaPreview((v) => !v)}
                  className="text-xs font-semibold underline text-[#145A45]"
                >
                  {showNotaPreview ? "Tutup Preview Nota" : "Lihat Preview Nota Email"}
                </button>
              </div>
            )}
          </div>
        )}

        {simMessage && (
          <div className="rounded-[12px] bg-[#24A879]/10 px-4 py-2.5 text-xs font-semibold text-[#24A879]">
            {simMessage}
          </div>
        )}

        {/* Order items summary */}
        <div className="border-t border-[#145A45]/10 pt-4 text-left text-sm space-y-2">
          <div className="flex justify-between text-xs text-[#5A6B62]">
            <span>Pemesan: {order.nama} ({order.kelas})</span>
            <span>Ambil: {order.tanggal_ambil} • {order.waktu_ambil}</span>
          </div>
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between">
              <span>
                {item.qty}× {item.nama}
              </span>
              <span className="font-semibold">{formatRupiah(item.subtotal)}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={fetchOrder}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A6B62] hover:text-[#145A45]"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Perbarui status otomatis setiap 3 detik</span>
        </button>
      </div>

      {showNotaPreview && nota?.html_body && (
        <div className="rounded-[12px] bg-white border border-[#145A45]/15 overflow-hidden">
          <div className="px-4 py-2 bg-[#FFF8EE] text-xs font-bold text-[#145A45]">
            Preview Nota Email (Sandbox)
          </div>
          <div dangerouslySetInnerHTML={{ __html: nota.html_body }} />
        </div>
      )}
    </div>
  );
}
