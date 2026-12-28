"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PublicCategoryDTO } from "@/lib/catalog";
import { CategoryIcon } from "./CategoryIcon";

export function CategoryCollage({
  categories,
  onSelectCategory,
  variant = "bento",
}: {
  categories: PublicCategoryDTO[];
  onSelectCategory?: (slug: string) => void;
  variant?: "bento" | "gallery";
}) {
  if (categories.length === 0) return null;

  const first = categories[0];
  const rest = categories.slice(1, 3);

  const renderTile = (cat: PublicCategoryDTO, isLarge: boolean, isGallery = false) => {
    const images = cat.mosaic_images.slice(0, isGallery ? 3 : 4);

    const content = (
      <div
        className={`group relative overflow-hidden rounded-[12px] p-5 bg-white text-[#29352F] transition-transform duration-200 ease-out hover:-translate-y-1 flex flex-col justify-between border border-[#29352F]/10 ${
          isGallery
            ? "h-full min-h-[250px]"
            : isLarge
            ? "h-full min-h-[280px] lg:min-h-[420px] sm:p-6"
            : "h-full min-h-[195px] sm:p-6"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-[12px] bg-[#FFF8EE] px-3 py-1.5 text-xs font-bold text-[#145A45]">
            <CategoryIcon name={cat.ikon} className="w-4 h-4" />
            <span>
              {cat.available_now_count > 0
                ? `${cat.available_now_count} tersedia sekarang`
                : cat.next_schedule_label || `${cat.total_products} menu`}
            </span>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#FF784F] text-[#29352F] opacity-90 group-hover:opacity-100 transition-opacity shrink-0">
            <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
          </span>
        </div>

        {/* Mosaic of 3-4 product images or big fallback icon (KAT-06, KAT-07) */}
        <div className="my-4">
          {images.length > 0 ? (
            <div
              className={`grid gap-2 ${
                images.length === 1
                  ? "grid-cols-1"
                  : images.length === 2
                  ? "grid-cols-2"
                  : isGallery
                  ? "grid-cols-3"
                  : isLarge
                  ? "grid-cols-2"
                  : "grid-cols-3"
              }`}
            >
              {images.map((src, idx) => (
                <div
                  key={idx}
                  className={`relative overflow-hidden rounded-[12px] bg-white/60 ${
                    isLarge && !isGallery ? "aspect-[4/3]" : "aspect-square"
                  }`}
                >
                  <img
                    src={src}
                    alt={cat.nama}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center py-6 rounded-[12px] bg-white/50">
              <CategoryIcon name={cat.ikon} className="w-12 h-12 text-[#145A45]" />
            </div>
          )}
        </div>

        <div>
          <h3 className={`${isLarge ? "text-2xl sm:text-3xl" : "text-xl"} font-bold tracking-tight`}>
            {cat.nama}
          </h3>
          <p className="text-sm text-[#145A45]/80 mt-1 line-clamp-1">{cat.deskripsi_singkat}</p>
        </div>
      </div>
    );

    if (onSelectCategory) {
      return (
        <button
          key={cat.id}
          type="button"
          onClick={() => onSelectCategory(cat.slug)}
          className="text-left w-full h-full focus-visible:rounded-[12px]"
        >
          {content}
        </button>
      );
    }

    return (
      <Link key={cat.id} href={`/menu?kategori=${cat.slug}`} className="block w-full h-full">
        {content}
      </Link>
    );
  };

  const renderCompactGalleryTile = (cat: PublicCategoryDTO) => {
    const card = (
      <div className="group h-full rounded-[12px] bg-white border border-[#29352F]/10 px-3.5 py-3 flex items-center justify-between gap-3 text-[#29352F] transition-transform duration-200 ease-out hover:-translate-y-0.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-[12px] bg-[#FFF8EE] shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
            <CategoryIcon name={cat.ikon} className="w-5 h-5 text-[#145A45]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold tracking-tight text-[#29352F] truncate">
              {cat.nama}
            </h3>
            <div className="text-[11px] font-medium text-[#145A45] truncate">
              {cat.available_now_count > 0
                ? `${cat.available_now_count} tersedia`
                : cat.next_schedule_label || `${cat.total_products} menu`}
            </div>
          </div>
        </div>

        <span className="inline-flex h-8 w-8 items-center justify-center rounded-[12px] bg-[#FF784F] text-[#29352F] shrink-0 transition-transform duration-200 group-hover:scale-105">
          <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
        </span>
      </div>
    );

    if (onSelectCategory) {
      return (
        <button
          key={cat.id}
          type="button"
          onClick={() => onSelectCategory(cat.slug)}
          className="text-left w-full h-full focus-visible:rounded-[12px]"
        >
          {card}
        </button>
      );
    }

    return (
      <Link key={cat.id} href={`/menu?kategori=${cat.slug}`} className="block w-full h-full">
        {card}
      </Link>
    );
  };

  return (
    <section
      aria-label="Kolase kategori menu"
      className={`rounded-[12px] bg-[#145A45] text-[#FFF8EE] ${
        variant === "gallery" ? "p-4 sm:p-5" : "p-5 sm:p-7"
      }`}
    >
      <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-1 ${variant === "gallery" ? "mb-3.5" : "mb-5"}`}>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFD166]">
            Jelajahi Kategori
          </span>
          <h2 className={`${variant === "gallery" ? "text-xl sm:text-[24px]" : "text-2xl sm:text-[32px]"} font-bold tracking-tight leading-tight mt-0.5 text-white`}>
            Pilih sesuai kebutuhanmu
          </h2>
        </div>
      </div>

      {variant === "gallery" ? (
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 no-scrollbar -mx-1 px-1 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 sm:gap-3.5 sm:overflow-visible">
          {categories.map((cat) => (
            <div key={cat.id} className="min-w-[72%] snap-start sm:min-w-0">
              {renderCompactGalleryTile(cat)}
            </div>
          ))}
        </div>
      ) : (
        /* Desktop: 1 large tile left, 2 stacked tiles right. Mobile/Tablet: 1 large full-width, 2 side-by-side */
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-4">
          <div className="col-span-2 lg:col-span-7">{renderTile(first, true)}</div>
          <div className="col-span-2 lg:col-span-5 grid grid-cols-2 lg:grid-cols-1 gap-4">
            {rest.map((cat) => (
              <div key={cat.id} className="col-span-1">
                {renderTile(cat, false)}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
