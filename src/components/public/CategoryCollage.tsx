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
        className={`group relative overflow-hidden rounded-[24px] p-5 bg-white text-[#26332C] transition-transform duration-200 ease-out hover:-translate-y-1 flex flex-col justify-between border border-[#26332C]/10 ${
          isGallery
            ? "h-full min-h-[250px]"
            : isLarge
            ? "h-full min-h-[280px] lg:min-h-[420px] sm:p-6"
            : "h-full min-h-[195px] sm:p-6"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF8EC] px-3 py-1.5 text-xs font-bold text-[#176B45]">
            <CategoryIcon name={cat.ikon} className="w-4 h-4" />
            <span>
              {cat.available_now_count > 0
                ? `${cat.available_now_count} tersedia sekarang`
                : cat.next_schedule_label || `${cat.total_products} menu`}
            </span>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FF9F43] text-[#26332C] opacity-90 group-hover:opacity-100 transition-opacity shrink-0">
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
                  className={`relative overflow-hidden rounded-[14px] bg-white/60 ${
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
            <div className="flex items-center justify-center py-6 rounded-[18px] bg-white/50">
              <CategoryIcon name={cat.ikon} className="w-12 h-12 text-[#176B45]" />
            </div>
          )}
        </div>

        <div>
          <h3 className={`${isLarge ? "text-2xl sm:text-3xl" : "text-xl"} font-bold tracking-tight`}>
            {cat.nama}
          </h3>
          <p className="text-sm text-[#176B45]/80 mt-1 line-clamp-1">{cat.deskripsi_singkat}</p>
        </div>
      </div>
    );

    if (onSelectCategory) {
      return (
        <button
          key={cat.id}
          type="button"
          onClick={() => onSelectCategory(cat.slug)}
          className="text-left w-full h-full focus-visible:rounded-[24px]"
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
    const coverImg = cat.mosaic_images[0] || null;
    const card = (
      <div className="group h-full min-h-[164px] rounded-[22px] bg-white border border-[#26332C]/10 p-4 flex flex-col justify-between gap-3.5 text-[#26332C] transition-transform duration-200 ease-out hover:-translate-y-1">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-16 h-16 rounded-[14px] bg-[#FFF8EC] overflow-hidden shrink-0 flex items-center justify-center">
              {coverImg ? (
                <img
                  src={coverImg}
                  alt={cat.nama}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <CategoryIcon name={cat.ikon} className="w-7 h-7 text-[#176B45]" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold tracking-tight text-[#26332C] truncate">
                {cat.nama}
              </h3>
              <p className="text-xs text-[#5A6B62] line-clamp-2 mt-0.5">{cat.deskripsi_singkat}</p>
            </div>
          </div>

          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FF9F43] text-[#26332C] shrink-0 transition-transform duration-200 group-hover:scale-105">
            <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 self-start rounded-full bg-[#FFF8EC] px-3 py-1 text-xs font-bold text-[#176B45]">
          <CategoryIcon name={cat.ikon} className="w-3.5 h-3.5" />
          <span>
            {cat.available_now_count > 0
              ? `${cat.available_now_count} tersedia sekarang`
              : cat.next_schedule_label || `${cat.total_products} menu`}
          </span>
        </div>
      </div>
    );

    if (onSelectCategory) {
      return (
        <button
          key={cat.id}
          type="button"
          onClick={() => onSelectCategory(cat.slug)}
          className="text-left w-full h-full focus-visible:rounded-[22px]"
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
      className="rounded-[28px] bg-[#176B45] p-5 sm:p-7 text-[#FFF8EC]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#FF9F43]">
            Jelajahi Kategori
          </span>
          <h2 className="text-2xl sm:text-[32px] font-bold tracking-tight leading-tight mt-1 text-white">
            Pilih sesuai kebutuhanmu
          </h2>
        </div>
      </div>

      {variant === "gallery" ? (
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-1 no-scrollbar -mx-1 px-1 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible">
          {categories.map((cat) => (
            <div key={cat.id} className="min-w-[80%] snap-start sm:min-w-0">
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
