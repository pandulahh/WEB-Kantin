"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Calendar, Lock, ShieldCheck } from "lucide-react";
import type { PublicProductDTO } from "@/lib/catalog";
import type { CanteenStatus } from "@/lib/schedule";
import { formatRupiah } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import { StepIndicator } from "./StepIndicator";

export function CheckoutClient({
  canteenStatus,
  liveProducts,
  pickupSlots,
  nextOperationalDates,
  refundPolicy,
}: {
  canteenStatus: CanteenStatus;
  liveProducts: PublicProductDTO[];
  pickupSlots: { id: number; nama: string; jam_mulai: string; jam_selesai: string }[];
  nextOperationalDates: { dateStr: string; label: string; buka: string; tutup: string }[];
  refundPolicy: string;
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  const items = useCartStore((s) => s.items);
  const savedProfile = useCartStore((s) => s.savedProfile);
  const rememberProfile = useCartStore((s) => s.rememberProfile);
  const setSavedProfile = useCartStore((s) => s.setSavedProfile);
  const clearCart = useCartStore((s) => s.clearCart);

  const [nama, setNama] = useState("");
  const [kelas, setKelas] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [catatan, setCatatan] = useState("");
  const [waktuAmbil, setWaktuAmbil] = useState(pickupSlots[0]?.nama || "Istirahat 1");
  const [tanggalAmbil, setTanggalAmbil] = useState(canteenStatus.dateStr);
  const [remember, setRemember] = useState(false);
  const [agreePolicy, setAgreePolicy] = useState(false);

  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const productMap = new Map(liveProducts.map((p) => [p.id, p]));
  const allPreorderable =
    items.length > 0 && items.every((i) => productMap.get(i.productId)?.bisa_preorder);

  useEffect(() => {
    setMounted(true);
    if (savedProfile) {
      setNama(savedProfile.nama);
      setKelas(savedProfile.kelas);
      setEmail(savedProfile.email);
      setWhatsapp(savedProfile.whatsapp);
      setRemember(rememberProfile);
    }
  }, [savedProfile, rememberProfile]);

  useEffect(() => {
    // CO-03: If canteen is closed today and all items are pre-orderable, default to next operational day
    if (!canteenStatus.isOpen && allPreorderable && nextOperationalDates[0]) {
      setTanggalAmbil(nextOperationalDates[0].dateStr);
    } else {
      setTanggalAmbil(canteenStatus.dateStr);
    }
  }, [canteenStatus.isOpen, canteenStatus.dateStr, allPreorderable, nextOperationalDates]);

  if (!mounted) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6">
        <div className="h-80 rounded-[12px] bg-[#FFF8EE] animate-pulse" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6">
        <StepIndicator current={3} />
        <div className="rounded-[12px] bg-[#FFFFFF] p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#145A45]">Keranjang kosong</h1>
          <p className="text-sm text-[#5A6B62]">Pilih menu dulu sebelum melanjutkan ke checkout.</p>
          <Link
            href="/menu"
            className="inline-flex items-center justify-center rounded-[12px] bg-[#FF784F] text-[#145A45] px-6 h-[48px] font-bold"
          >
            Pilih Menu
          </Link>
        </div>
      </div>
    );
  }

  const total = items.reduce((sum, i) => {
    const price = productMap.get(i.productId)?.harga ?? i.harga;
    return sum + price * i.qty;
  }, 0);

  const validateEmailInline = (val: string) => {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
    setEmailError(ok || !val ? null : "Email belum benar. Contoh: nama@email.com");
    return ok;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateEmailInline(email)) {
      setEmailError("Email belum benar. Contoh: nama@email.com");
      return;
    }
    if (!agreePolicy) {
      setSubmitError("Centang persetujuan ringkasan pesanan & kebijakan kantin.");
      return;
    }

    setLoading(true);
    try {
      setSavedProfile({ nama, kelas, email, whatsapp }, remember);

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama,
          kelas,
          email,
          whatsapp,
          catatan,
          waktu_ambil: waktuAmbil,
          tanggal_ambil: tanggalAmbil,
          agree_policy: true,
          items: items.map((i) => ({
            productId: i.productId,
            qty: i.qty,
            catatan: i.catatan,
          })),
        }),
      });

      const data = (await res.json()) as { kode?: string; email?: string; error?: string };
      if (!res.ok || !data.kode) {
        setSubmitError(data.error || "Gagal membuat pesanan.");
        setLoading(false);
        return;
      }

      sessionStorage.setItem("bradis_last_order_email", data.email || email.trim().toLowerCase());
      clearCart();
      router.push(`/pesanan/${data.kode}?email=${encodeURIComponent(data.email || email)}`);
    } catch {
      setSubmitError("Terjadi gangguan koneksi. Coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6">
      <StepIndicator current={3} />
      <h1 className="text-2xl sm:text-3xl font-bold text-[#145A45] mb-6">Checkout Pesanan</h1>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Form */}
        <div className="lg:col-span-7 rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/12 p-5 sm:p-7 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="co-nama" className="block text-sm font-semibold text-[#145A45] mb-1.5">
                Nama Lengkap *
              </label>
              <input
                id="co-nama"
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
              />
            </div>

            <div>
              <label htmlFor="co-kelas" className="block text-sm font-semibold text-[#145A45] mb-1.5">
                Kelas / Jabatan *
              </label>
              <input
                id="co-kelas"
                type="text"
                required
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                placeholder="Contoh: XI-IPA 2 / Guru"
                className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="co-email" className="block text-sm font-semibold text-[#145A45] mb-1.5">
                Email (untuk nota otomatis) *
              </label>
              <input
                id="co-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  validateEmailInline(e.target.value);
                }}
                placeholder="nama@email.com"
                className={`w-full h-[48px] px-4 rounded-[12px] bg-white border text-sm ${
                  emailError ? "border-[#B3261E]" : "border-[#145A45]/20"
                }`}
              />
              {emailError && <p className="text-xs font-semibold text-[#B3261E] mt-1">{emailError}</p>}
            </div>

            <div>
              <label htmlFor="co-wa" className="block text-sm font-semibold text-[#145A45] mb-1.5">
                Nomor WhatsApp (opsional)
              </label>
              <input
                id="co-wa"
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
              />
            </div>
          </div>

          {/* Pickup Date & Slot (CO-02, CO-03) */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="co-tanggal" className="block text-sm font-semibold text-[#145A45] mb-1.5">
                Tanggal Pengambilan *
              </label>
              {allPreorderable ? (
                <select
                  id="co-tanggal"
                  value={tanggalAmbil}
                  onChange={(e) => setTanggalAmbil(e.target.value)}
                  className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
                >
                  {canteenStatus.isOpen && (
                    <option value={canteenStatus.dateStr}>Hari ini ({canteenStatus.dateStr})</option>
                  )}
                  {nextOperationalDates.map((d) => (
                    <option key={d.dateStr} value={d.dateStr}>
                      Pre-order: {d.label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="h-[48px] px-4 rounded-[12px] bg-[#FFF8EE]/60 border border-[#145A45]/15 flex items-center gap-2 text-sm font-semibold text-[#145A45]">
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>Hari ini ({canteenStatus.dateStr})</span>
                </div>
              )}
              {!allPreorderable && (
                <p className="text-xs text-[#5A6B62] mt-1">
                  Otomatis hari ini karena ada item non-pre-order di keranjang.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="co-waktu" className="block text-sm font-semibold text-[#145A45] mb-1.5">
                Waktu Ambil *
              </label>
              <select
                id="co-waktu"
                value={waktuAmbil}
                onChange={(e) => setWaktuAmbil(e.target.value)}
                className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
              >
                {pickupSlots.map((slot) => (
                  <option key={slot.id} value={slot.nama}>
                    {slot.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="co-catatan" className="block text-sm font-semibold text-[#145A45] mb-1.5">
              Catatan Pesanan (opsional)
            </label>
            <textarea
              id="co-catatan"
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Misal: diambil perwakilan kelas"
              className="w-full p-3.5 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
            />
          </div>

          {/* Remember profile (UX-07) */}
          <label className="flex items-center gap-2.5 text-sm text-[#145A45] cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4 accent-[#145A45]"
            />
            <span>Ingat nama, kelas, dan email di perangkat ini untuk pesanan berikutnya</span>
          </label>
        </div>

        {/* Right: Order Summary & Payment CTA */}
        <aside className="lg:col-span-5 rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/12 p-6 space-y-5 sticky top-28">
          <h2 className="text-xl font-bold text-[#145A45]">Ringkasan Pesanan</h2>

          <ul className="divide-y divide-[#145A45]/10 text-sm">
            {items.map((i) => {
              const price = productMap.get(i.productId)?.harga ?? i.harga;
              return (
                <li key={i.productId} className="py-2.5 flex justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[#145A45]">
                      {i.qty}× {i.nama}
                    </div>
                    {i.catatan && <div className="text-xs text-[#5A6B62]">{i.catatan}</div>}
                  </div>
                  <div className="font-semibold text-[#145A45] shrink-0">
                    {formatRupiah(price * i.qty)}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-[#145A45]/15 pt-4 flex items-baseline justify-between">
            <span className="font-bold text-[#145A45]">Total Pembayaran</span>
            <div className="text-right">
              <div className="text-2xl font-bold text-[#145A45]">{formatRupiah(total)}</div>
              <div className="text-xs font-semibold text-[#24A879]">Tanpa biaya layanan</div>
            </div>
          </div>

          <div className="rounded-[12px] bg-white/80 border border-[#145A45]/10 p-3 text-xs text-[#5A6B62] leading-relaxed">
            <div className="font-semibold text-[#145A45] mb-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#24A879]" />
              <span>Kebijakan Pesanan & Refund</span>
            </div>
            {refundPolicy}
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#145A45] cursor-pointer">
            <input
              type="checkbox"
              checked={agreePolicy}
              onChange={(e) => setAgreePolicy(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#145A45]"
            />
            <span>Saya menyetujui ringkasan pesanan dan kebijakan SMART-K.</span>
          </label>

          {submitError && (
            <div className="flex items-start gap-2 rounded-[12px] bg-[#B3261E]/10 px-3.5 py-3 text-xs font-semibold text-[#B3261E]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#FF784F] text-[#145A45] h-[48px] font-bold text-base hover:brightness-95 disabled:opacity-60 transition-all"
          >
            <Lock className="w-4 h-4" strokeWidth={2} />
            <span>{loading ? "Membuat QRIS..." : "Bayar dengan QRIS"}</span>
          </button>
        </aside>
      </form>
    </div>
  );
}
