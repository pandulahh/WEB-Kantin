"use client";

import Link from "next/link";
import { ArrowLeft, CalendarCheck, Clock, Minus, Plus, ShoppingBag } from "lucide-react";
import type { PublicProductDTO } from "@/lib/catalog";
import { formatRupiah } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import { CategoryIcon } from "./CategoryIcon";

export function ProductDetailClient({
  product,
  maxQty,
}: {
  product: PublicProductDTO;
  maxQty: number;
}) {
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQty = useCartStore((s) => s.updateQty);

  const inCart = items.find((i) => i.productId === product.id);
  const isOrderable = product.can_order_today || product.can_preorder;
  const maxAllowed = Math.min(
    maxQty,
    product.can_order_today ? product.stok_tersedia : product.stok_preorder
  );

  const handleAdd = () => {
    if (!isOrderable) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        nama: product.nama,
        harga: product.harga,
        foto_url: product.foto_url,
        bisa_preorder: product.bisa_preorder,
      },
      maxAllowed
    );
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 space-y-6">
      <Link
        href={`/menu?kategori=${product.category_slug}`}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#176B45] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
        <span>Kembali ke {product.category_nama}</span>
      </Link>

      <div className="rounded-[28px] bg-[#FFFFFF] border border-[#176B45]/12 overflow-hidden grid md:grid-cols-12">
        <div className="md:col-span-6 relative aspect-[4/3] md:aspect-auto md:min-h-[380px] bg-[#F5EDE0]">
          {product.foto_url ? (
            <img
              src={product.foto_url}
              alt={product.nama}
              className={`w-full h-full object-cover ${!isOrderable ? "grayscale opacity-60" : ""}`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#176B45]/40">
              <CategoryIcon name="utensils" className="w-16 h-16" />
            </div>
          )}
        </div>

        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F5EDE0] px-3 py-1 text-xs font-bold text-[#176B45]">
                {product.category_nama}
              </span>
              {product.bisa_preorder && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF8EC] px-3 py-1 text-xs font-bold text-[#176B45]">
                  <CalendarCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Bisa pre-order</span>
                </span>
              )}
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#176B45]">
                {product.nama}
              </h1>
              {product.consignor_label && (
                <p className="text-sm text-[#5A6B62] mt-1">{product.consignor_label}</p>
              )}
            </div>

            <div className="text-2xl sm:text-3xl font-bold text-[#176B45]">
              {formatRupiah(product.harga)}
            </div>

            <p className="text-sm sm:text-base text-[#5A6B62] leading-relaxed">
              {product.deskripsi}
            </p>

            <div className="rounded-[16px] bg-white/80 border border-[#176B45]/10 p-4 space-y-2 text-sm">
              <div className="flex items-center gap-2 font-semibold text-[#176B45]">
                <Clock className="w-4 h-4 text-[#5A6B62]" strokeWidth={1.75} />
                <span>Status: {product.status_label}</span>
              </div>
              {product.window_label && (
                <div className="text-xs text-[#5A6B62]">Jadwal jual: {product.window_label}</div>
              )}
              <div className="text-xs text-[#5A6B62]">
                Stok hari ini: {product.stok_tersedia} • Mode stok:{" "}
                {product.mode_stok === "HARIAN" ? "Reset Harian" : "Kumulatif"}
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {isOrderable ? (
              inCart ? (
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-full bg-[#176B45] text-[#FFFFFF] h-[48px] px-2 gap-3">
                    <button
                      type="button"
                      onClick={() => updateQty(product.id, inCart.qty - 1, maxAllowed)}
                      className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="min-w-[24px] text-center font-bold">{inCart.qty}</span>
                    <button
                      type="button"
                      onClick={handleAdd}
                      className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <Link
                    href="/keranjang"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#FF9F43] text-[#176B45] h-[48px] px-6 font-bold text-base"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Lihat Keranjang</span>
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleAdd}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#FF9F43] text-[#176B45] h-[48px] px-6 font-bold text-base hover:brightness-95 transition-all"
                >
                  <Plus className="w-5 h-5" strokeWidth={2} />
                  <span>Tambah ke Keranjang</span>
                </button>
              )
            ) : (
              <button
                type="button"
                disabled
                className="w-full rounded-full bg-[#176B45]/10 text-[#5A6B62] h-[48px] font-semibold cursor-not-allowed"
              >
                {product.status_label}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
