"use client";

import { useEffect, useState } from "react";
import { RevenueShareType, StockMode } from "@prisma/client";
import { Pencil, Plus, Trash2, Upload } from "lucide-react";
import { formatRupiah } from "@/lib/utils";

interface ProductRow {
  id: number;
  category_id: number;
  consignor_id: number | null;
  nama: string;
  deskripsi: string;
  harga: number;
  foto_url: string | null;
  aktif: boolean;
  mode_stok: StockMode;
  stok_default: number;
  bisa_preorder: boolean;
  tipe_bagi_hasil: RevenueShareType;
  nilai_bagi_hasil: number;
  category: { id: number; nama: string };
  consignor: { id: number; nama: string } | null;
}

export function AdminProductsClient() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<{ id: number; nama: string }[]>([]);
  const [consignors, setConsignors] = useState<{ id: number; nama: string }[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    category_id: 1,
    consignor_id: "" as string | number,
    nama: "",
    deskripsi: "",
    harga: "10000",
    foto_url: "",
    aktif: true,
    mode_stok: StockMode.HARIAN as StockMode,
    stok_default: "20",
    bisa_preorder: false,
    tipe_bagi_hasil: RevenueShareType.NONE as RevenueShareType,
    nilai_bagi_hasil: "0",
  });

  const load = async () => {
    const res = await fetch("/api/admin/products", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as {
        products: ProductRow[];
        categories: { id: number; nama: string }[];
        consignors: { id: number; nama: string }[];
      };
      setProducts(json.products);
      setCategories(json.categories);
      setConsignors(json.consignors);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setForm({
      category_id: categories[0]?.id || 1,
      consignor_id: "",
      nama: "",
      deskripsi: "",
      harga: "10000",
      foto_url: "",
      aktif: true,
      mode_stok: StockMode.HARIAN,
      stok_default: "20",
      bisa_preorder: false,
      tipe_bagi_hasil: RevenueShareType.NONE,
      nilai_bagi_hasil: "0",
    });
    setShowForm(true);
  };

  const openEdit = (p: ProductRow) => {
    setEditingId(p.id);
    setForm({
      category_id: p.category_id,
      consignor_id: p.consignor_id || "",
      nama: p.nama,
      deskripsi: p.deskripsi,
      harga: String(p.harga),
      foto_url: p.foto_url || "",
      aktif: p.aktif,
      mode_stok: p.mode_stok,
      stok_default: String(p.stok_default),
      bisa_preorder: p.bisa_preorder,
      tipe_bagi_hasil: p.tipe_bagi_hasil,
      nilai_bagi_hasil: String(p.nilai_bagi_hasil),
    });
    setShowForm(true);
  };

  const uploadPhoto = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const json = (await res.json()) as { url?: string };
    if (json.url) setForm((f) => ({ ...f, foto_url: json.url! }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...(editingId ? { id: editingId } : {}),
      category_id: Number(form.category_id),
      consignor_id: form.consignor_id ? Number(form.consignor_id) : null,
      nama: form.nama,
      deskripsi: form.deskripsi,
      harga: Number(form.harga),
      foto_url: form.foto_url || null,
      aktif: form.aktif,
      mode_stok: form.mode_stok,
      stok_default: Number(form.stok_default),
      bisa_preorder: form.bisa_preorder,
      tipe_bagi_hasil: form.consignor_id ? form.tipe_bagi_hasil : RevenueShareType.NONE,
      nilai_bagi_hasil: form.consignor_id ? Number(form.nilai_bagi_hasil) : 0,
    };

    const res = await fetch("/api/admin/products", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowForm(false);
      await load();
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Hapus / nonaktifkan produk ini?")) return;
    await fetch(`/api/admin/products?id=${id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-[#5A6B62]">Total {products.length} produk terdaftar</p>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#145A45] text-white px-4 h-10 text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Produk</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E1E4DC] rounded-[12px] p-5 space-y-4 max-w-2xl"
        >
          <h2 className="font-bold text-base">
            {editingId ? "Edit Produk" : "Tambah Produk Baru"}
          </h2>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Nama Produk *</label>
              <input
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Kategori *</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Harga (Rp) *</label>
              <input
                type="number"
                required
                min={100}
                value={form.harga}
                onChange={(e) => setForm({ ...form, harga: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Stok Default</label>
              <input
                type="number"
                required
                min={0}
                value={form.stok_default}
                onChange={(e) => setForm({ ...form, stok_default: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mode Stok</label>
              <select
                value={form.mode_stok}
                onChange={(e) => setForm({ ...form, mode_stok: e.target.value as StockMode })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm bg-white"
              >
                <option value="HARIAN">Harian (Reset Tiap Hari)</option>
                <option value="KUMULATIF">Kumulatif (Tidak Direset)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Penitip (Opsional)</label>
              <select
                value={form.consignor_id}
                onChange={(e) => setForm({ ...form, consignor_id: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm bg-white"
              >
                <option value="">Milik Kantin (Bukan Titipan)</option>
                {consignors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.consignor_id && (
            <div className="grid gap-3.5 sm:grid-cols-2 bg-[#F5F6F3] p-3 rounded-[12px]">
              <div>
                <label className="block text-xs font-semibold mb-1">Skema Bagi Hasil</label>
                <select
                  value={form.tipe_bagi_hasil}
                  onChange={(e) =>
                    setForm({ ...form, tipe_bagi_hasil: e.target.value as RevenueShareType })
                  }
                  className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm bg-white"
                >
                  <option value="PERSEN">Persentase Komisi Kantin (%)</option>
                  <option value="NOMINAL_PER_UNIT">Nominal Komisi / Unit (Rp)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nilai Komisi</label>
                <input
                  type="number"
                  min={0}
                  value={form.nilai_bagi_hasil}
                  onChange={(e) => setForm({ ...form, nilai_bagi_hasil: e.target.value })}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm bg-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">Deskripsi *</label>
            <textarea
              rows={2}
              required
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              className="w-full p-3 rounded-[12px] border border-[#E1E4DC] text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 rounded-[12px] border border-[#E1E4DC] px-3 h-9 text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah Foto</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadPhoto(f);
                }}
              />
            </label>
            {form.foto_url && (
              <img src={form.foto_url} alt="Preview" className="w-10 h-10 rounded-[12px] object-cover" />
            )}
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.bisa_preorder}
                onChange={(e) => setForm({ ...form, bisa_preorder: e.target.checked })}
              />
              <span>Bisa Pre-order</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.aktif}
                onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
              />
              <span>Aktif</span>
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-[12px] bg-[#145A45] text-white px-5 h-10 text-sm font-semibold"
            >
              Simpan Produk
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-[12px] border border-[#E1E4DC] px-4 h-10 text-sm font-semibold"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E1E4DC] rounded-[12px] overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F6F3] border-b border-[#E1E4DC] text-xs uppercase text-[#5A6B62]">
            <tr>
              <th className="px-4 py-3">Produk</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Harga</th>
              <th className="px-4 py-3">Stok</th>
              <th className="px-4 py-3">Pre-order</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E4DC]">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {p.foto_url && (
                      <img src={p.foto_url} alt={p.nama} className="w-10 h-10 rounded-[12px] object-cover" />
                    )}
                    <div>
                      <div className="font-semibold">{p.nama}</div>
                      {p.consignor && (
                        <div className="text-xs text-[#5A6B62]">Titipan: {p.consignor.nama}</div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs">{p.category.nama}</td>
                <td className="px-4 py-3 font-semibold">{formatRupiah(p.harga)}</td>
                <td className="px-4 py-3 text-xs">
                  {p.stok_default} ({p.mode_stok})
                </td>
                <td className="px-4 py-3 text-xs">{p.bisa_preorder ? "Ya" : "Tidak"}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-[12px] px-2 py-0.5 text-xs font-semibold ${
                      p.aktif ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#E5E7EB] text-[#374151]"
                    }`}
                  >
                    {p.aktif ? "Aktif" : "Nonaktif"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-1.5 rounded-[12px] border border-[#E1E4DC] hover:bg-[#F5F6F3]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="p-1.5 rounded-[12px] border border-[#B3261E]/30 text-[#B3261E] hover:bg-[#FEE2E2]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
