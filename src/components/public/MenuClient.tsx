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
  }, [products, selectedSlug, search]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
      {/* Clean Centered Search & Category Filter Header (inspired by reference, zero overlap) */}
      <div className="flex flex-col items-center text-center space-y-4 pt-1">
        <div>
          <h1 className="text-[28px] sm:text-[36px] font-bold tracking-tight text-[#26332C]">
            Menu Kantin
          </h1>
          <p className="text-xs sm:text-sm text-[#5A6B62] mt-1">
            {canteenStatus.statusLabel} • Jam operasional hari ini: {canteenStatus.todayHoursLabel}
          </p>
        </div>

        {/* Centered Search Input */}
        <div className="relative w-full max-w-[520px]">
          <Search
            className="w-4 h-4 text-[#5A6B62] absolute left-4 top-1/2 -translate-y-1/2"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari menu makanan, camilan, atau alat tulis..."
            aria-label="Cari menu"
            className="w-full h-[46px] pl-11 pr-10 rounded-[14px] bg-white border border-[#26332C]/15 text-sm text-[#26332C] placeholder:text-[#5A6B62]"
          />
          {search && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[#FFF8EC]"
            >
              <X className="w-4 h-4 text-[#5A6B62]" />
            </button>
          )}
        </div>

        {/* Centered Category Chips */}
        <div className="flex items-center justify-start sm:justify-center gap-2 w-full overflow-x-auto no-scrollbar py-1">
          <button
            ref={(el) => {
              chipRefs.current["semua"] = el;
            }}
            type="button"
            onClick={() => handleSelectCategory("semua")}
            className={`relative inline-flex items-center gap-2 rounded-full px-4 h-[42px] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedSlug === "semua"
                ? "text-white"
                : "bg-white text-[#26332C] border border-[#26332C]/15 hover:bg-[#FFF8EC]"
            }`}
          >
            {selectedSlug === "semua" && (
              <motion.span
                layoutId="menu-cat-pill"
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
                ref={(el) => {
                  chipRefs.current[cat.slug] = el;
                }}
                type="button"
                onClick={() => handleSelectCategory(cat.slug)}
                className={`relative inline-flex items-center gap-2 rounded-full px-4 h-[42px] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? "text-white"
                    : "bg-white text-[#26332C] border border-[#26332C]/15 hover:bg-[#FFF8EC]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="menu-cat-pill"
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
      </div>

      {/* Product Grid or Friendly Empty State (KAT-11) */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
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
        <div className="rounded-[28px] bg-[#FFFFFF] border border-[#176B45]/12 p-8 sm:p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-[#F5EDE0] mx-auto flex items-center justify-center">
            <Clock className="w-7 h-7 text-[#176B45]" strokeWidth={1.75} />
          </div>
          <h3 className="text-lg font-bold text-[#176B45]">Menu belum tersedia</h3>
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
              className="inline-flex items-center justify-center rounded-full bg-[#FFF8EC] text-[#176B45] px-5 h-[44px] text-sm font-bold"
            >
              Tampilkan semua menu
            </button>
          )}
        </div>
      )}
    </div>
  );
}
