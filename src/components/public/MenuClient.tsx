"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Clock, Search, X } from "lucide-react";
import type { PublicCategoryDTO, PublicProductDTO } from "@/lib/catalog";
import type { CanteenStatus } from "@/lib/schedule";
import { CategoryIcon } from "./CategoryIcon";
import { ProductCard } from "./ProductCard";
import { ScrollRevealSection } from "./ScrollEffects";

export function MenuClient({
  categories,
  products,
  canteenStatus,
  maxQty,
}: {
  categories: PublicCategoryDTO[];
  products: PublicProductDTO[];
  canteenStatus: CanteenStatus;
  maxQty: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("kategori") || "semua";

  const [selectedSlug, setSelectedSlug] = useState(initialCat);
  const [priceFilter, setPriceFilter] = useState<"all" | "under10" | "over10">("all");
  const [search, setSearch] = useState("");
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const paramCat = searchParams.get("kategori") || "semua";
    setSelectedSlug(paramCat);
  }, [searchParams]);

  useEffect(() => {
    const el = chipRefs.current[selectedSlug];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [selectedSlug]);

  const handleSelectCategory = (slug: string) => {
    setSelectedSlug(slug);
    const nextUrl = slug === "semua" ? "/menu" : `/menu?kategori=${encodeURIComponent(slug)}`;
    router.replace(nextUrl, { scroll: false });
  };

  const filteredProducts = useMemo(() => {
    let list = products;
    if (selectedSlug !== "semua") {
      list = list.filter((p) => p.category_slug === selectedSlug);
    }
    if (priceFilter === "under10") {
      list = list.filter((p) => p.harga <= 10000);
    } else if (priceFilter === "over10") {
      list = list.filter((p) => p.harga > 10000);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.nama.toLowerCase().includes(q) ||
          p.deskripsi.toLowerCase().includes(q) ||
          p.category_nama.toLowerCase().includes(q)
      );
    }
    return list;
  }, [products, selectedSlug, priceFilter, search]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-5">
      {/* Compact Centered Search & Category Filter Header */}
      <div className="flex flex-col items-center text-center space-y-3 pt-1">
        <div>
          <h1 className="text-[24px] sm:text-[30px] font-bold tracking-tight text-[#29352F]">
            Menu Kantin
          </h1>
          <p className="text-xs text-[#5A6B62] mt-0.5">
            {canteenStatus.statusLabel} • Jam hari ini: {canteenStatus.todayHoursLabel}
          </p>
        </div>

        {/* Compact Search Input + Price Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 w-full max-w-[600px]">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#5A6B62] absolute left-3.5 top-1/2 -translate-y-1/2"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari menu..."
              aria-label="Cari menu"
              className="w-full h-[40px] pl-10 pr-9 rounded-[12px] bg-white border border-[#29352F]/15 text-xs sm:text-sm text-[#29352F] placeholder:text-[#5A6B62]"
            />
            {search && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-[12px] hover:bg-[#FFF8EE]"
              >
                <X className="w-3.5 h-3.5 text-[#5A6B62]" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter harga"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value as "all" | "under10" | "over10")}
            className="h-[40px] px-3 rounded-[12px] bg-white border border-[#29352F]/15 text-xs font-semibold text-[#29352F] shrink-0"
          >
            <option value="all">Semua Harga</option>
            <option value="under10">≤ Rp 10.000</option>
            <option value="over10">&gt; Rp 10.000</option>
          </select>
        </div>

        {/* Compact Category Chips */}
        <div className="flex items-center justify-start sm:justify-center gap-1.5 w-full overflow-x-auto no-scrollbar py-0.5">
          <button
            ref={(el) => {
              chipRefs.current["semua"] = el;
            }}
            type="button"
            onClick={() => handleSelectCategory("semua")}
            className={`relative inline-flex items-center gap-1.5 rounded-[12px] px-3.5 h-[36px] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedSlug === "semua"
                ? "text-white"
                : "bg-white text-[#29352F] border border-[#29352F]/15 hover:bg-[#FFF8EE]"
            }`}
          >
            {selectedSlug === "semua" && (
              <motion.span
                layoutId="menu-cat-pill"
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
                ref={(el) => {
                  chipRefs.current[cat.slug] = el;
                }}
                type="button"
                onClick={() => handleSelectCategory(cat.slug)}
                className={`relative inline-flex items-center gap-1.5 rounded-[12px] px-3.5 h-[36px] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? "text-white"
                    : "bg-white text-[#29352F] border border-[#29352F]/15 hover:bg-[#FFF8EE]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="menu-cat-pill"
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
      </div>

      {/* Product Grid (compact 2-col mobile, 3-col tablet, 4-col desktop, 5-col xl) */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 items-stretch">
          {filteredProducts.map((p, idx) => (
            <ScrollRevealSection
              key={p.id}
              delay={Math.min((idx % 4) * 0.09, 0.27)}
              className="h-full"
            >
              <ProductCard product={p} maxQty={maxQty} />
            </ScrollRevealSection>
          ))}
        </div>
      ) : (
        <div className="rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/12 p-8 sm:p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-[12px] bg-[#FFF8EE] mx-auto flex items-center justify-center">
            <Clock className="w-7 h-7 text-[#145A45]" strokeWidth={1.75} />
          </div>
          <h3 className="text-lg font-bold text-[#145A45]">Menu belum tersedia</h3>
          <p className="text-sm text-[#5A6B62] max-w-md mx-auto">
            {search
              ? `Tidak ditemukan produk dengan kata kunci "${search}".`
              : `Belum ada produk tersedia pada kategori ini. Jam operasional kantin: ${canteenStatus.todayHoursLabel}.`}
          </p>
          {(search || selectedSlug !== "semua") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                handleSelectCategory("semua");
              }}
              className="inline-flex items-center justify-center rounded-[12px] bg-[#FFF8EE] text-[#145A45] px-5 h-[44px] text-sm font-bold"
            >
              Tampilkan semua menu
            </button>
          )}
        </div>
      )}
    </div>
  );
}
