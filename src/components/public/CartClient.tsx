"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import type { PublicProductDTO } from "@/lib/catalog";
import { formatRupiah } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import { StepIndicator } from "./StepIndicator";

export function CartClient({
  liveProducts,
  maxQty,
}: {
  liveProducts: PublicProductDTO[];
  maxQty: number;
}) {
  const [mounted, setMounted] = useState(false);
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const updateNote = useCartStore((s) => s.updateNote);
  const removeItem = useCartStore((s) => s.removeItem);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6">
        <div className="h-64 rounded-[12px] bg-[#FFF8EE] animate-pulse" />
      </div>
    );
  }

  const productMap = new Map(liveProducts.map((p) => [p.id, p]));

  if (items.length === 0) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6">
        <StepIndicator current={2} />
        <div className="rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/12 p-8 sm:p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-[12px] bg-[#FFF8EE] mx-auto flex items-center justify-center">
            <ShoppingBag className="w-8 h-8 text-[#145A45]" strokeWidth={1.75} />
          </div>
          <h1 className="text-2xl font-bold text-[#145A45]">Keranjang masih kosong</h1>
          <p className="text-sm sm:text-base text-[#5A6B62]">
            Yuk pilih makanan, camilan, atau peralatan sekolah dulu dari menu kantin.
          </p>
          <Link
            href="/menu"
            className="inline-flex items-center justify-center rounded-[12px] bg-[#FF784F] text-[#145A45] px-7 h-[48px] font-bold text-base"
          >
            Pilih menu
          </Link>
        </div>
      </div>
    );
  }

  let hasBlockingIssue = false;
  const enriched = items.map((item) => {
    const live = productMap.get(item.productId);
    let warning: string | null = null;
    if (!live) {
      warning = "Produk tidak lagi tersedia di katalog.";
      hasBlockingIssue = true;
    } else if (!live.can_order_today && !live.can_preorder) {
      warning = `Saat ini tidak tersedia (${live.status_label}). Hapus untuk melanjutkan.`;
      hasBlockingIssue = true;
    } else {
      const avail = live.can_order_today ? live.stok_tersedia : live.stok_preorder;
      if (item.qty > avail) {
        warning = `Stok tersisa ${avail}. Kurangi jumlah pesanan.`;
        hasBlockingIssue = true;
      } else if (live.harga !== item.harga) {
        warning = `Harga diperbarui menjadi ${formatRupiah(live.harga)}.`;
      }
    }
    const unitPrice = live?.harga ?? item.harga;
    return { item, live, warning, unitPrice };
  });

  const total = enriched.reduce((sum, e) => sum + e.unitPrice * e.item.qty, 0);

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6">
      <StepIndicator current={2} />
      <h1 className="text-2xl sm:text-3xl font-bold text-[#145A45] mb-6">Keranjang Belanja</h1>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-3.5">
          {enriched.map(({ item, live, warning, unitPrice }) => (
            <div
              key={item.productId}
              className="rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/12 p-4 space-y-3"
            >
              <div className="flex gap-3.5 items-start">
                <div className="w-20 h-16 rounded-[12px] bg-[#FFF8EE] overflow-hidden shrink-0">
                  {item.foto_url && (
                    <img src={item.foto_url} alt={item.nama} className="w-full h-full object-cover" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/menu/${item.slug}`}
                      className="font-semibold text-base text-[#145A45] hover:underline truncate"
                    >
                      {item.nama}
                    </Link>
                    <button
                      type="button"
                      aria-label={`Hapus ${item.nama}`}
                      onClick={() => removeItem(item.productId)}
                      className="p-1.5 rounded-[12px] text-[#B3261E] hover:bg-[#B3261E]/10"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="text-sm font-bold text-[#145A45] mt-0.5">
                    {formatRupiah(unitPrice)}
                    {live?.bisa_preorder && (
                      <span className="ml-2 inline-block rounded-[12px] bg-[#FFF8EE] px-2 py-0.5 text-[11px] font-bold">
                        Bisa pre-order
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center rounded-[12px] bg-white border border-[#145A45]/15 h-[40px] px-1 gap-1">
                      <button
                        type="button"
                        aria-label={`Kurangi ${item.nama}`}
                        onClick={() => updateQty(item.productId, item.qty - 1, maxQty)}
                        className="w-8 h-8 rounded-[12px] flex items-center justify-center hover:bg-[#FFF8EE]"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="min-w-[24px] text-center text-sm font-bold">{item.qty}</span>
                      <button
                        type="button"
                        aria-label={`Tambah ${item.nama}`}
                        onClick={() => updateQty(item.productId, item.qty + 1, maxQty)}
                        className="w-8 h-8 rounded-[12px] flex items-center justify-center hover:bg-[#FFF8EE]"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="font-bold text-[#145A45]">
                      {formatRupiah(unitPrice * item.qty)}
                    </div>
                  </div>
                </div>
              </div>

              <input
                type="text"
                value={item.catatan || ""}
                onChange={(e) => updateNote(item.productId, e.target.value)}
                placeholder="Catatan item (opsional, misal: tidak pedas)"
                className="w-full h-[40px] px-3 rounded-[12px] bg-white border border-[#145A45]/15 text-xs text-[#145A45] placeholder:text-[#5A6B62]"
              />

              {warning && (
                <div className="flex items-center gap-2 rounded-[12px] bg-[#FFD166]/10 px-3 py-2 text-xs font-semibold text-[#FFD166]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{warning}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Summary panel */}
        <aside className="lg:col-span-5 rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/12 p-6 space-y-5 sticky top-28">
          <h2 className="text-xl font-bold text-[#145A45]">Ringkasan Keranjang</h2>

          <div className="space-y-2 text-sm border-b border-[#145A45]/10 pb-4">
            <div className="flex justify-between">
              <span className="text-[#5A6B62]">Total Item</span>
              <span className="font-semibold">
                {items.reduce((s, i) => s + i.qty, 0)} item
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6B62]">Biaya Layanan</span>
              <span className="font-semibold text-[#24A879]">Rp 0 (Gratis)</span>
            </div>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="font-bold text-[#145A45]">Total</span>
            <div className="text-right">
              <div className="text-2xl font-bold text-[#145A45]">{formatRupiah(total)}</div>
              <div className="text-xs text-[#5A6B62]">Tanpa biaya layanan</div>
            </div>
          </div>

          {hasBlockingIssue ? (
            <button
              type="button"
              disabled
              className="w-full rounded-[12px] bg-[#145A45]/15 text-[#5A6B62] h-[48px] font-bold text-sm cursor-not-allowed"
            >
              Perbaiki item bertanda peringatan dulu
            </button>
          ) : (
            <Link
              href="/checkout"
              className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#FF784F] text-[#145A45] h-[48px] font-bold text-base hover:brightness-95 transition-all"
            >
              <span>Lanjut ke Checkout</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
