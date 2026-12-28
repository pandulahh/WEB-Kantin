"use client";

import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import type { PublicProductDTO } from "@/lib/catalog";
import { formatRupiah } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import { CategoryIcon } from "./CategoryIcon";

export function ProductCard({
  product,
  maxQty = 5,
}: {
  product: PublicProductDTO;
  maxQty?: number;
}) {
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQty = useCartStore((s) => s.updateQty);

  const inCart = items.find((i) => i.productId === product.id);
  const isOrderable = product.can_order_today || product.can_preorder;

  const statusTextClass =
    product.status_code === "HABIS"
      ? "text-[#B3261E]"
      : product.status_code === "MENIPIS"
      ? "text-[#B26A00]"
      : product.status_code === "TERSEDIA"
      ? "text-[#24A879]"
      : "text-[#5A6B62]";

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
      Math.min(maxQty, product.can_order_today ? product.stok_tersedia : product.stok_preorder)
    );
  };

  return (
    <article className="group h-full flex flex-col rounded-[12px] bg-[#FFFFFF] border border-[#29352F]/10 overflow-hidden shadow-[0_2px_10px_rgba(20,90,69,0.04)] hover:shadow-[0_8px_22px_rgba(20,90,69,0.08)] hover:-translate-y-0.5 transition-all duration-200">
      {/* 4:3 Image with consistent aspect ratio and lazy loading */}
      <Link
        href={`/menu/${product.slug}`}
        className="relative block aspect-[4/3] bg-[#FFF8EE] overflow-hidden"
      >
        {product.foto_url ? (
          <img
            src={product.foto_url}
            alt={product.nama}
            loading="lazy"
            className={`w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
              !isOrderable ? "grayscale opacity-60" : ""
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#145A45]/40">
            <CategoryIcon name="utensils" className="w-10 h-10" />
          </div>
        )}
      </Link>

      {/* Compact card body */}
      <div className="flex flex-col flex-1 justify-between p-3 gap-2.5">
        <div className="space-y-1">
          <Link href={`/menu/${product.slug}`} className="block hover:underline">
            <h3 className="text-[14px] font-bold leading-snug text-[#29352F] line-clamp-1">
              {product.nama}
            </h3>
          </Link>

          <div className="text-[14px] font-extrabold text-[#145A45]">
            {formatRupiah(product.harga)}
          </div>

          <div className="flex flex-wrap items-center gap-1 text-[11px] font-semibold">
            <span className="text-[#5A6B62]">{product.category_nama}</span>
            <span className={statusTextClass}>• {product.status_label}</span>
          </div>

          <p className="text-[11px] text-[#5A6B62] leading-snug line-clamp-1">
            {product.deskripsi}
          </p>
        </div>

        {/* Compact Add to Cart / Stepper button */}
        <div className="pt-0.5">
          {isOrderable ? (
            inCart ? (
              <div className="flex items-center justify-between w-full rounded-[12px] bg-[#145A45] text-white h-[36px] px-1.5">
                <button
                  type="button"
                  aria-label={`Kurangi ${product.nama}`}
                  onClick={() => updateQty(product.id, inCart.qty - 1, maxQty)}
                  className="w-7 h-7 rounded-[12px] flex items-center justify-center hover:bg-white/15 active:scale-90 transition-transform"
                >
                  <Minus className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
                <span className="text-xs font-bold">{inCart.qty} di keranjang</span>
                <button
                  type="button"
                  aria-label={`Tambah ${product.nama}`}
                  onClick={handleAdd}
                  className="w-7 h-7 rounded-[12px] flex items-center justify-center hover:bg-white/15 active:scale-90 transition-transform"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAdd}
                className="w-full inline-flex items-center justify-center gap-1 rounded-[12px] bg-[#FF784F] text-[#29352F] h-[36px] px-3 text-xs font-bold hover:brightness-95 active:scale-[0.98] transition-all"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
                <span>Tambah</span>
              </button>
            )
          ) : (
            <button
              type="button"
              disabled
              className="w-full rounded-[12px] bg-[#29352F]/10 text-[#5A6B62] h-[36px] px-3 text-[11px] font-semibold cursor-not-allowed"
            >
              {product.status_label}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
