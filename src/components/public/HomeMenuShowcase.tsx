"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { PublicCategoryDTO, PublicProductDTO } from "@/lib/catalog";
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

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#145A45]">
            Siap Diambil Hari Ini
          </span>
          <h2 className="text-2xl sm:text-[30px] font-bold tracking-tight text-[#29352F] mt-0.5">
            Menu Favorit Kantin
          </h2>
          <p className="text-xs sm:text-sm text-[#5A6B62] mt-0.5">
            Langsung pesan sekarang, ambil saat istirahat tanpa antre.
          </p>
        </div>

        <Link
          href={selectedSlug === "semua" ? "/menu" : `/menu?kategori=${selectedSlug}`}
          className="inline-flex items-center justify-center gap-1.5 rounded-[12px] border-[1.5px] border-[#145A45] px-4 h-[38px] text-xs sm:text-sm font-semibold text-[#145A45] hover:bg-white transition-colors self-start sm:self-auto shrink-0"
        >
          <span>Lihat semua menu</span>
          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </Link>
      </div>

      {/* Quick Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedSlug("semua")}
          className={`relative inline-flex items-center gap-1.5 rounded-[12px] px-3.5 h-[36px] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            selectedSlug === "semua"
              ? "text-white"
              : "bg-white text-[#29352F] border border-[#29352F]/15 hover:bg-[#FFF8EE]"
          }`}
        >
          {selectedSlug === "semua" && (
            <motion.span
              layoutId="home-menu-tab"
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className="absolute inset-0 rounded-[12px] bg-[#145A45]"
            />
          )}
          <CategoryIcon name="grid" className="relative z-10 w-3.5 h-3.5" />
          <span className="relative z-10">Semua</span>
        </button>

        {categories.map((cat) => {
          const active = selectedSlug === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedSlug(cat.slug)}
              className={`relative inline-flex items-center gap-1.5 rounded-[12px] px-3.5 h-[36px] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? "text-white"
                  : "bg-white text-[#29352F] border border-[#29352F]/15 hover:bg-[#FFF8EE]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="home-menu-tab"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-[12px] bg-[#145A45]"
                />
              )}
              <CategoryIcon name={cat.ikon} className="relative z-10 w-3.5 h-3.5" />
              <span className="relative z-10">{cat.nama}</span>
            </button>
          );
        })}
      </div>

      {/* Uniform Compact 4-column Grid (horizontal snap carousel on mobile) */}
      {visibleProducts.length > 0 ? (
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 sm:overflow-visible">
          {visibleProducts.map((p) => (
            <div key={p.id} className="min-w-[58%] snap-start sm:min-w-0 h-full">
              <ProductCard product={p} maxQty={maxQty} />
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-[12px] bg-white border border-[#29352F]/10 p-6 text-center text-xs sm:text-sm text-[#5A6B62]">
          Belum ada produk pada kategori ini.
        </div>
      )}
    </section>
  );
}
