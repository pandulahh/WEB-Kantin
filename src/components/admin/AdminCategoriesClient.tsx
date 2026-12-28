"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Upload } from "lucide-react";

interface CategoryRow {
  id: number;
  nama: string;
  slug: string;
  urutan: number;
  deskripsi_singkat: string;
  ikon: string;
  warna_aksen: string;
  foto_kolase_url: string | null;
  _count: { products: number };
}

export function AdminCategoriesClient() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);

  const load = async () => {
    const res = await fetch("/api/admin/categories", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { categories: CategoryRow[] };
      setCategories(json.categories);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateCat = async (id: number, patch: Partial<CategoryRow>) => {
    await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    await load();
  };

  const swapOrder = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const a = categories[idx];
    const b = categories[targetIdx];
    await Promise.all([
      updateCat(a.id, { urutan: b.urutan }),
      updateCat(b.id, { urutan: a.urutan }),
    ]);
  };

  const uploadOverride = async (id: number, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const json = (await res.json()) as { url?: string };
    if (json.url) await updateCat(id, { foto_kolase_url: json.url });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#5A6B62]">
        Atur urutan kategori (kategori pertama menjadi tile besar di kolase) dan unggah foto kolase khusus jika ingin menimpa mosaik otomatis.
      </p>

      <div className="grid gap-4">
        {categories.map((c, idx) => (
          <div
            key={c.id}
            className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div
                style={{ backgroundColor: c.warna_aksen }}
                className="w-12 h-12 rounded-[12px] border border-[#E1E4DC] flex items-center justify-center font-bold text-sm shrink-0"
              >
                #{c.urutan}
              </div>
              <div>
                <div className="font-bold text-base">
                  {c.nama} <span className="text-xs font-normal text-[#5A6B62]">({c._count.products} produk)</span>
                </div>
                <div className="text-xs text-[#5A6B62]">{c.deskripsi_singkat}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => swapOrder(idx, -1)}
                className="p-2 rounded-[12px] border border-[#E1E4DC] disabled:opacity-40"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={idx === categories.length - 1}
                onClick={() => swapOrder(idx, 1)}
                className="p-2 rounded-[12px] border border-[#E1E4DC] disabled:opacity-40"
              >
                <ArrowDown className="w-4 h-4" />
              </button>

              <label className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#E1E4DC] px-3 h-9 text-xs font-semibold cursor-pointer hover:bg-[#F5F6F3]">
                <Upload className="w-3.5 h-3.5" />
                <span>{c.foto_kolase_url ? "Ganti Foto Kolase" : "Timpa Foto Kolase"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadOverride(c.id, f);
                  }}
                />
              </label>

              {c.foto_kolase_url && (
                <button
                  type="button"
                  onClick={() => updateCat(c.id, { foto_kolase_url: null })}
                  className="rounded-[12px] border border-[#B3261E]/30 text-[#B3261E] px-3 h-9 text-xs font-semibold"
                >
                  Reset Otomatis
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
