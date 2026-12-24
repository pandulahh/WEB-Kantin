"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Minus, Plus, Sparkles } from "lucide-react";
import type { PublicCategoryDTO, PublicProductDTO } from "@/lib/catalog";
import { formatRupiah } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import { CategoryIcon } from "./CategoryIcon";
import { ProductCard } from "./ProductCard";

export function HomeMenuShowcase({
  categories,
  products,
  maxQty,
}: {
  categories: PublicCategoryDTO[];
  products: PublicProductDTO[];
  maxQty: number;
}) {
  const [selectedSlug, setSelectedSlug] = useState<string>("semua");
  const shouldReduce = useReducedMotion();

  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQty = useCartStore((s) => s.updateQty);

  const visibleProducts = useMemo(() => {
    const base =
      selectedSlug === "semua"
        ? products
        : products.filter((p) => p.category_slug === selectedSlug);
    const availableFirst = [
      ...base.filter((p) => p.can_order_today || p.can_preorder),
      ...base.filter((p) => !p.can_order_today && !p.can_preorder),
    ];
    return availableFirst.slice(0, 4);
  }, [products, selectedSlug]);

  const spotlight = visibleProducts[0] || null;
  const others = visibleProducts.slice(1, 4);

  const renderSpotlight = (p: PublicProductDTO) => {
    const inCart = items.find((i) => i.productId === p.id);
    const isOrderable = p.can_order_today || p.can_preorder;
    const maxAllowed = Math.min(maxQty, p.can_order_today ? p.stok_tersedia : p.stok_preorder);

    const handleAdd = () => {
      if (!isOrderable) return;
      addItem(
        {
          productId: p.id,
          slug: p.slug,
          nama: p.nama,
          harga: p.harga,
          foto_url: p.foto_url,
          bisa_preorder: p.bisa_preorder,
        },
        maxAllowed
      );
    };

    return (
      <motion.article
        key={p.id}
        initial={shouldReduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="group rounded-[24px] bg-[#FFFFFF] border border-[#26332C]/10 overflow-hidden shadow-[0_4px_20px_rgba(23,107,69,0.06)] hover:shadow-[0_12px_32px_rgba(23,107,69,0.1)] transition-shadow duration-300 grid md:grid-cols-12"
      >
        <Link
          href={`/menu/${p.slug}`}
          className="relative md:col-span-6 block aspect-[4/3] md:aspect-auto md:min-h-[290px] bg-[#FFF8EC] overflow-hidden"
        >
          {p.foto_url ? (
            <img
              src={p.foto_url}
              alt={p.nama}
              className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                !isOrderable ? "grayscale opacity-60" : ""
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#176B45]/40">
              <CategoryIcon name="utensils" className="w-12 h-12" />
            </div>
          )}

          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#176B45] text-white px-3 py-1 text-xs font-bold shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#FF9F43]" strokeWidth={2} />
            <span>Favorit Hari Ini</span>
          </span>

          <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#2FA36B]/30 text-[#176B45] px-3 py-1 text-[11px] font-bold">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                p.status_code === "HABIS"
                  ? "bg-[#B3261E]"
                  : p.status_code === "MENIPIS"
                  ? "bg-[#F5B942]"
                  : p.status_code === "TERSEDIA"
                  ? "bg-[#2FA36B]"
                  : "bg-[#5A6B62]"
              }`}
              aria-hidden="true"
            />
            <span>{p.status_label}</span>
          </span>
        </Link>

        <div className="md:col-span-6 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FFF8EC] px-3 py-1 text-xs font-semibold text-[#176B45]">
                {p.category_nama}
              </span>
              {p.bisa_preorder && (
                <span className="rounded-full bg-[#E8F5EE] px-3 py-1 text-xs font-semibold text-[#176B45]">
                  Bisa Pre-order
                </span>
              )}
            </div>

            <div>
              <Link href={`/menu/${p.slug}`} className="hover:underline">
                <h3 className="text-2xl sm:text-3xl font-bold text-[#26332C] tracking-tight">
                  {p.nama}
                </h3>
              </Link>
              {p.consignor_label && (
                <p className="text-xs text-[#5A6B62] mt-1">{p.consignor_label}</p>
              )}
            </div>

            <p className="text-sm text-[#5A6B62] leading-relaxed line-clamp-3">{p.deskripsi}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#26332C]/8">
            <div className="text-2xl font-bold text-[#176B45]">{formatRupiah(p.harga)}</div>

            {isOrderable ? (
              inCart ? (
                <div className="inline-flex items-center rounded-full bg-[#176B45] text-white h-[46px] px-2 gap-2">
                  <motion.button
                    whileTap={shouldReduce ? undefined : { scale: 0.85 }}
                    type="button"
                    aria-label={`Kurangi ${p.nama}`}
                    onClick={() => updateQty(p.id, inCart.qty - 1, maxAllowed)}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15"
                  >
                    <Minus className="w-4 h-4" />
                  </motion.button>
                  <span className="min-w-[24px] text-center text-sm font-bold">{inCart.qty}</span>
                  <motion.button
                    whileTap={shouldReduce ? undefined : { scale: 0.85 }}
                    type="button"
                    aria-label={`Tambah ${p.nama}`}
                    onClick={handleAdd}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15"
                  >
                    <Plus className="w-4 h-4" />
                  </motion.button>
                </div>
              ) : (
                <motion.button
                  whileTap={shouldReduce ? undefined : { scale: 0.96 }}
                  type="button"
                  onClick={handleAdd}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FF9F43] text-[#26332C] px-6 h-[46px] text-sm font-bold hover:brightness-95 transition-all"
                >
                  <Plus className="w-4 h-4" strokeWidth={2.2} />
                  <span>Pesan Sekarang</span>
                </motion.button>
              )
            ) : (
              <span className="rounded-full bg-[#26332C]/10 text-[#5A6B62] px-4 h-[46px] inline-flex items-center text-xs font-semibold">
                {p.status_label}
              </span>
            )}
          </div>
        </div>
      </motion.article>
    );
  };

  return (
    <section className="space-y-6">
      {/* Header with warmer copy */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#176B45]">
            Siap Diambil Hari Ini
          </span>
          <h2 className="text-2xl sm:text-[36px] font-bold tracking-tight text-[#26332C] mt-1">
            Menu Favorit Kantin
          </h2>
          <p className="text-sm sm:text-base text-[#5A6B62] mt-1">
            Langsung pesan sekarang, ambil saat istirahat tanpa antre.
          </p>
        </div>

        <Link
          href={selectedSlug === "semua" ? "/menu" : `/menu?kategori=${selectedSlug}`}
          className="inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[#176B45] px-5 h-[44px] text-sm font-semibold text-[#176B45] hover:bg-white transition-colors self-start sm:self-auto shrink-0"
        >
          <span>Lihat semua menu</span>
          <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
        </Link>
      </div>

      {/* Quick Category Filter Tabs directly on Home */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedSlug("semua")}
          className={`relative inline-flex items-center gap-2 rounded-full px-4 h-[40px] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
            selectedSlug === "semua"
              ? "text-white"
              : "bg-white text-[#26332C] border border-[#26332C]/15 hover:bg-[#FFF8EC]"
          }`}
        >
          {selectedSlug === "semua" && (
            <motion.span
              layoutId="home-menu-tab"
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className="absolute inset-0 rounded-full bg-[#176B45]"
            />
          )}
          <CategoryIcon name="grid" className="relative z-10 w-4 h-4" />
          <span className="relative z-10">Semua</span>
        </button>

        {categories.map((cat) => {
          const active = selectedSlug === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedSlug(cat.slug)}
              className={`relative inline-flex items-center gap-2 rounded-full px-4 h-[40px] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? "text-white"
                  : "bg-white text-[#26332C] border border-[#26332C]/15 hover:bg-[#FFF8EC]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="home-menu-tab"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#176B45]"
                />
              )}
              <CategoryIcon name={cat.ikon} className="relative z-10 w-4 h-4" />
              <span className="relative z-10">{cat.nama}</span>
            </button>
          );
        })}
      </div>

      {/* Featured Spotlight + 3-column Grid (horizontal snap carousel on mobile) */}
      {spotlight ? (
        <div className="space-y-5">
          {renderSpotlight(spotlight)}

          {others.length > 0 && (
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-5 sm:overflow-visible">
              {others.map((p) => (
                <div key={p.id} className="min-w-[78%] snap-start sm:min-w-0 h-full">
                  <ProductCard product={p} maxQty={maxQty} />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[24px] bg-white border border-[#26332C]/10 p-8 text-center text-sm text-[#5A6B62]">
          Belum ada produk pada kategori ini.
        </div>
      )}
    </section>
  );
}
