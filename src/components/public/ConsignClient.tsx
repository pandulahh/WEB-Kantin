"use client";

import { useState } from "react";
import { CheckCircle2, Plus, Trash2, Upload } from "lucide-react";

interface ProductDraft {
  category_id: number;
  nama: string;
  deskripsi: string;
  harga: string;
  estimasi_stok: string;
  foto_url: string;
}

export function ConsignClient({
  categories,
}: {
  categories: { id: number; nama: string }[];
}) {
  const [namaPenitip, setNamaPenitip] = useState("");
  const [kelasStatus, setKelasStatus] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [produkList, setProdukList] = useState<ProductDraft[]>([
    {
      category_id: categories[1]?.id || categories[0]?.id || 1,
      nama: "",
      deskripsi: "",
      harga: "",
      estimasi_stok: "15",
      foto_url: "",
    },
  ]);

  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const updateProduct = (idx: number, patch: Partial<ProductDraft>) => {
    setProdukList((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const handleUpload = async (idx: number, file: File) => {
    setUploadingIdx(idx);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setError(json.error || "Gagal unggah foto.");
        return;
      }
      updateProduct(idx, { foto_url: json.url });
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!agreeTerms) {
      setError("Centang persetujuan syarat dan ketentuan titip jualan.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/consign-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_penitip: namaPenitip,
          kelas_status: kelasStatus,
          whatsapp,
          email,
          agree_terms: true,
          produk: produkList.map((p) => ({
            category_id: Number(p.category_id),
            nama: p.nama,
            deskripsi: p.deskripsi,
            harga: Number(p.harga),
            estimasi_stok: Number(p.estimasi_stok),
            foto_url: p.foto_url || null,
          })),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(json.error || "Gagal mengirim pengajuan.");
        return;
      }
      setSuccess(true);
    } catch {
      setError("Terjadi gangguan jaringan.");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/12 p-8 sm:p-12 text-center space-y-4">
        <CheckCircle2 className="w-14 h-14 text-[#24A879] mx-auto" strokeWidth={1.75} />
        <h2 className="text-2xl font-bold text-[#145A45]">Pengajuan Terkirim!</h2>
        <p className="text-sm sm:text-base text-[#5A6B62] max-w-md mx-auto">
          Terima kasih, pengajuan titip jualan kamu sudah masuk antrean review pengurus SMART-K. Keputusan akan dikirim ke email <strong>{email}</strong> dalam maksimal 3 hari kerja.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/12 p-6 sm:p-8 space-y-6"
    >
      <h2 className="text-2xl font-bold text-[#145A45]">Formulir Pengajuan Titip Jualan</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold mb-1.5">Nama Lengkap Penitip *</label>
          <input
            type="text"
            required
            value={namaPenitip}
            onChange={(e) => setNamaPenitip(e.target.value)}
            placeholder="Contoh: Ibu Sari / Raka XI-B"
            className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1.5">Kelas / Status *</label>
          <input
            type="text"
            required
            value={kelasStatus}
            onChange={(e) => setKelasStatus(e.target.value)}
            placeholder="Contoh: Siswa XI-B / Orang Tua / UMKM"
            className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1.5">Nomor WhatsApp *</label>
          <input
            type="tel"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="08xxxxxxxxxx"
            className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1.5">Email Aktif *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full h-[48px] px-4 rounded-[12px] bg-white border border-[#145A45]/20 text-sm"
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#145A45]">Produk yang Diajukan</h3>
          {produkList.length < 5 && (
            <button
              type="button"
              onClick={() =>
                setProdukList((prev) => [
                  ...prev,
                  {
                    category_id: categories[0]?.id || 1,
                    nama: "",
                    deskripsi: "",
                    harga: "",
                    estimasi_stok: "10",
                    foto_url: "",
                  },
                ])
              }
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#FFF8EE] px-4 h-[38px] text-xs font-bold text-[#145A45]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Produk</span>
            </button>
          )}
        </div>

        {produkList.map((prod, idx) => (
          <div
            key={idx}
            className="rounded-[12px] bg-white border border-[#145A45]/12 p-4 sm:p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
                Produk #{idx + 1}
              </span>
              {produkList.length > 1 && (
                <button
                  type="button"
                  onClick={() => setProdukList((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-xs font-semibold text-[#B3261E] inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Kategori *</label>
                <select
                  value={prod.category_id}
                  onChange={(e) => updateProduct(idx, { category_id: Number(e.target.value) })}
                  className="w-full h-[46px] px-3 rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/15 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Produk *</label>
                <input
                  type="text"
                  required
                  value={prod.nama}
                  onChange={(e) => updateProduct(idx, { nama: e.target.value })}
                  placeholder="Contoh: Pastel Isi Sayur"
                  className="w-full h-[46px] px-3 rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/15 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Harga Jual (Rp) *</label>
                <input
                  type="number"
                  required
                  min={500}
                  value={prod.harga}
                  onChange={(e) => updateProduct(idx, { harga: e.target.value })}
                  placeholder="5000"
                  className="w-full h-[46px] px-3 rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/15 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Estimasi Stok / Hari *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={prod.estimasi_stok}
                  onChange={(e) => updateProduct(idx, { estimasi_stok: e.target.value })}
                  className="w-full h-[46px] px-3 rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/15 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Deskripsi Produk *</label>
              <textarea
                rows={2}
                required
                value={prod.deskripsi}
                onChange={(e) => updateProduct(idx, { deskripsi: e.target.value })}
                placeholder="Jelaskan komposisi, ukuran, atau keterangan alergen..."
                className="w-full p-3 rounded-[12px] bg-[#FFFFFF] border border-[#145A45]/15 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 rounded-[12px] bg-[#FFF8EE] px-4 h-[40px] text-xs font-bold text-[#145A45] cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>
                  {uploadingIdx === idx
                    ? "Mengunggah..."
                    : prod.foto_url
                    ? "Ganti Foto Produk"
                    : "Unggah Foto Produk (JPG/PNG/WEBP, maks 2MB)"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(idx, f);
                  }}
                />
              </label>
              {prod.foto_url && (
                <img
                  src={prod.foto_url}
                  alt="Preview"
                  className="w-12 h-12 rounded-[12px] object-cover border border-[#145A45]/15"
                />
              )}
            </div>
          </div>
        ))}
      </div>

      <label className="flex items-start gap-2.5 text-sm text-[#145A45] cursor-pointer">
        <input
          type="checkbox"
          checked={agreeTerms}
          onChange={(e) => setAgreeTerms(e.target.checked)}
          className="w-4 h-4 mt-1 accent-[#145A45]"
        />
        <span>
          Saya menjamin produk higienis, halal/aman dikonsumsi warga sekolah, dan bersedia mengikuti skema bagi hasil yang ditetapkan pengurus SMART-K.
        </span>
      </label>

      {error && (
        <div className="rounded-[12px] bg-[#B3261E]/10 px-4 py-3 text-sm font-semibold text-[#B3261E]">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto rounded-[12px] bg-[#FF784F] text-[#145A45] px-8 h-[48px] font-bold text-base hover:brightness-95 disabled:opacity-60"
      >
        {submitting ? "Mengirim Pengajuan..." : "Kirim Pengajuan Titip Jualan"}
      </button>
    </form>
  );
}
