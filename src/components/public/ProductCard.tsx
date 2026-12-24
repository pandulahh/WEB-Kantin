"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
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
  const shouldReduce = useReducedMotion();

  const inCart = items.find((i) => i.productId === product.id);
  const isOrderable = product.can_order_today || product.can_preorder;

  const statusBadgeClass =
    product.status_code === "HABIS"
      ? "bg-white/95 text-[#B3261E] border-[#B3261E]/20"
      : product.status_code === "MENIPIS"
      ? "bg-white/95 text-[#8A5A00] border-[#F5B942]/45"
      : product.status_code === "TERSEDIA"
      ? "bg-white/95 text-[#176B45] border-[#2FA36B]/30"
      : "bg-white/95 text-[#5A6B62] border-[#26332C]/15";

  const statusDotClass =
    product.status_code === "HABIS"
      ? "bg-[#B3261E]"
      : product.status_code === "MENIPIS"
      ? "bg-[#F5B942]"
      : product.status_code === "TERSEDIA"
      ? "bg-[#2FA36B]"
      : "bg-[#5A6B62]";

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
    <motion.article
      whileHover={shouldReduce ? undefined : { y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className="group h-full flex flex-col rounded-[20px] bg-[#FFFFFF] border border-[#26332C]/10 overflow-hidden shadow-[0_2px_12px_rgba(23,107,69,0.04)] hover:shadow-[0_10px_28px_rgba(23,107,69,0.09)] transition-shadow duration-300"
    >
      {/* 4:3 Image with status & pre-order overlay pills */}
      <Link
        href={`/menu/${product.slug}`}
        className="relative block aspect-[4/3] bg-[#FFF8EC] overflow-hidden"
      >
        {product.foto_url ? (
          <img
            src={product.foto_url}
            alt={product.nama}
            loading="lazy"
            className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
              !isOrderable ? "grayscale opacity-60" : ""
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#176B45]/40">
            <CategoryIcon name="utensils" className="w-10 h-10" />
          </div>
        )}

        {product.bisa_preorder && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-[#FFF8EC]/95 text-[#176B45] border border-[#176B45]/20 px-2.5 py-0.5 text-[10px] font-bold">
            Pre-order
          </span>
        )}

        <span
          className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusBadgeClass}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${statusDotClass}`} aria-hidden="true" />
          <span className="max-w-[110px] truncate">{product.status_label}</span>
        </span>
      </Link>

      {/* Clean airy card body */}
      <div className="flex flex-col flex-1 justify-between p-4 gap-3">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <Link href={`/menu/${product.slug}`} className="hover:underline min-w-0">
              <h3 className="text-[16px] font-bold leading-snug text-[#26332C] line-clamp-2">
                {product.nama}
              </h3>
            </Link>
            <span className="text-[15px] font-bold text-[#176B45] whitespace-nowrap shrink-0">
              {formatRupiah(product.harga)}
            </span>
          </div>

          <span className="inline-block rounded-full bg-[#FFF8EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#176B45]">
            {product.category_nama}
          </span>

          <p className="text-xs text-[#5A6B62] leading-relaxed line-clamp-2">
            {product.deskripsi}
          </p>

          {product.consignor_label && (
            <p className="text-[11px] text-[#5A6B62]/90">{product.consignor_label}</p>
          )}
        </div>

        {/* Full-width Add to Cart / Stepper button */}
        <div className="pt-1">
          {isOrderable ? (
            inCart ? (
              <motion.div
                initial={shouldReduce ? false : { scale: 0.96, opacity: 0.8 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-between w-full rounded-full bg-[#176B45] text-white h-[44px] px-2"
              >
                <motion.button
                  whileTap={shouldReduce ? undefined : { scale: 0.84 }}
                  type="button"
                  aria-label={`Kurangi ${product.nama}`}
                  onClick={() => updateQty(product.id, inCart.qty - 1, maxQty)}
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors"
                >
                  <Minus className="w-4 h-4" strokeWidth={2} />
                </motion.button>
                <motion.span
                  key={inCart.qty}
                  initial={shouldReduce ? false : { scale: 1.25 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 20 }}
                  className="text-sm font-bold"
                >
                  {inCart.qty} di keranjang
                </motion.span>
                <motion.button
                  whileTap={shouldReduce ? undefined : { scale: 0.84 }}
                  type="button"
                  aria-label={`Tambah ${product.nama}`}
                  onClick={handleAdd}
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                </motion.button>
              </motion.div>
            ) : (
              <motion.button
                whileTap={shouldReduce ? undefined : { scale: 0.96 }}
                type="button"
                onClick={handleAdd}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FF9F43] text-[#26332C] h-[44px] px-4 text-sm font-bold hover:brightness-95 transition-all"
              >
                <Plus className="w-4 h-4" strokeWidth={2.2} />
                <span>Tambah ke Keranjang</span>
              </motion.button>
            )
          ) : (
            <button
              type="button"
              disabled
              className="w-full rounded-full bg-[#26332C]/10 text-[#5A6B62] h-[44px] px-4 text-xs font-semibold cursor-not-allowed"
            >
              {product.status_label}
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
