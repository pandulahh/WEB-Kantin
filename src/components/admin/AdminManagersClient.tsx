"use client";

import { useEffect, useState } from "react";
import { ManagerStatusMode } from "@prisma/client";
import { Pencil, Plus, Trash2, Upload } from "lucide-react";

interface ManagerRow {
  id: number;
  nama: string;
  jabatan: string;
  foto_url: string | null;
  hari_tugas: number[];
  shift_mulai: string;
  shift_selesai: string;
  status_manual: ManagerStatusMode;
  resolved_status: string;
  resolved_label: string;
  deskripsi: string | null;
  pengganti_id: number | null;
  pengganti: { id: number; nama: string; jabatan: string } | null;
  urutan: number;
  aktif: boolean;
}

const DAY_OPTIONS = [
  { id: 1, label: "Sen" },
  { id: 2, label: "Sel" },
  { id: 3, label: "Rab" },
  { id: 4, label: "Kam" },
  { id: 5, label: "Jum" },
  { id: 6, label: "Sab" },
  { id: 0, label: "Min" },
];

const STATUS_MODE_LABELS: Record<ManagerStatusMode, string> = {
  AUTO: "Otomatis (Sesuai Jadwal)",
  SEDANG_BERTUGAS: "Sedang Bertugas (Hijau)",
  AKAN_BERTUGAS: "Akan Bertugas (Kuning)",
  TIDAK_BERTUGAS: "Tidak Bertugas (Abu-abu)",
  LIBUR: "Libur / Berhalangan (Merah)",
};

export function AdminManagersClient() {
  const [managers, setManagers] = useState<ManagerRow[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    nama: "",
    jabatan: "",
    foto_url: "",
    hari_tugas: [1, 2, 3, 4, 5] as number[],
    shift_mulai: "06:30",
    shift_selesai: "14:00",
    status_manual: ManagerStatusMode.AUTO as ManagerStatusMode,
    deskripsi: "",
    pengganti_id: "" as string | number,
    urutan: "1",
    aktif: true,
  });

  const load = async () => {
    const res = await fetch("/api/admin/managers", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { managers: ManagerRow[] };
      setManagers(json.managers);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setForm({
      nama: "",
      jabatan: "",
      foto_url: "",
      hari_tugas: [1, 2, 3, 4, 5],
      shift_mulai: "06:30",
      shift_selesai: "14:00",
      status_manual: ManagerStatusMode.AUTO,
      deskripsi: "",
      pengganti_id: "",
      urutan: String(managers.length + 1),
      aktif: true,
    });
    setShowForm(true);
  };

  const openEdit = (m: ManagerRow) => {
    setEditingId(m.id);
    setForm({
      nama: m.nama,
      jabatan: m.jabatan,
      foto_url: m.foto_url || "",
      hari_tugas: m.hari_tugas,
      shift_mulai: m.shift_mulai,
      shift_selesai: m.shift_selesai,
      status_manual: m.status_manual,
      deskripsi: m.deskripsi || "",
      pengganti_id: m.pengganti_id || "",
      urutan: String(m.urutan),
      aktif: m.aktif,
    });
    setShowForm(true);
  };

  const toggleDay = (dayId: number) => {
    setForm((prev) => ({
      ...prev,
      hari_tugas: prev.hari_tugas.includes(dayId)
        ? prev.hari_tugas.filter((d) => d !== dayId)
        : [...prev.hari_tugas, dayId],
    }));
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
    setMsg(null);
    const payload = {
      ...(editingId ? { id: editingId } : {}),
      nama: form.nama,
      jabatan: form.jabatan,
      foto_url: form.foto_url || null,
      hari_tugas: form.hari_tugas,
      shift_mulai: form.shift_mulai,
      shift_selesai: form.shift_selesai,
      status_manual: form.status_manual,
      deskripsi: form.deskripsi || null,
      pengganti_id: form.pengganti_id ? Number(form.pengganti_id) : null,
      urutan: Number(form.urutan) || 0,
      aktif: form.aktif,
    };

    const res = await fetch("/api/admin/managers", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setMsg(json.error || "Gagal menyimpan profil.");
      return;
    }
    setShowForm(false);
    setMsg(editingId ? "Profil pengelola diperbarui." : "Pengelola baru ditambahkan.");
    await load();
  };

  const quickPatch = async (id: number, patch: Record<string, unknown>) => {
    const res = await fetch("/api/admin/managers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      setMsg("Status pengelola diperbarui.");
      await load();
    }
  };

  const handleDelete = async (m: ManagerRow) => {
    if (!window.confirm(`Hapus profil ${m.nama}?`)) return;
    await fetch(`/api/admin/managers?id=${m.id}`, { method: "DELETE" });
    setMsg("Profil dihapus.");
    await load();
  };

  return (
    <div className="space-y-4">
      {msg && (
        <div className="rounded-[12px] bg-white border border-[#E1E4DC] px-4 py-2.5 text-sm font-semibold">
          {msg}
        </div>
      )}

      <div className="flex justify-between items-center">
        <p className="text-sm text-[#5A6B62]">
          Kelola profil pengelola kantin, jadwal shift, petugas pengganti, dan status bertugas yang tampil di halaman utama.
        </p>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#145A45] text-white px-4 h-10 text-sm font-semibold shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pengelola</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E1E4DC] rounded-[12px] p-5 space-y-4 max-w-2xl"
        >
          <h2 className="font-bold text-base">
            {editingId ? "Edit Profil Pengelola" : "Tambah Pengelola Baru"}
          </h2>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Nama Lengkap / Panggilan *</label>
              <input
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Jabatan / Peran *</label>
              <input
                type="text"
                required
                value={form.jabatan}
                onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                placeholder="Misal: Kasir & Penyiapan Pesanan"
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Jam Mulai Shift *</label>
              <input
                type="time"
                required
                value={form.shift_mulai}
                onChange={(e) => setForm({ ...form, shift_mulai: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Jam Selesai Shift *</label>
              <input
                type="time"
                required
                value={form.shift_selesai}
                onChange={(e) => setForm({ ...form, shift_selesai: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mode Status Penjagaan</label>
              <select
                value={form.status_manual}
                onChange={(e) =>
                  setForm({ ...form, status_manual: e.target.value as ManagerStatusMode })
                }
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm bg-white"
              >
                {Object.entries(STATUS_MODE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Petugas Pengganti (Opsional)</label>
              <select
                value={form.pengganti_id}
                onChange={(e) => setForm({ ...form, pengganti_id: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm bg-white"
              >
                <option value="">Tidak ada pengganti</option>
                {managers
                  .filter((m) => m.id !== editingId)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nama} ({m.jabatan})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Jadwal Hari Bertugas</label>
            <div className="flex flex-wrap gap-2">
              {DAY_OPTIONS.map((d) => {
                const selected = form.hari_tugas.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDay(d.id)}
                    className={`px-3 h-8 rounded-[12px] text-xs font-semibold border ${
                      selected
                        ? "bg-[#145A45] text-white border-[#145A45]"
                        : "bg-white text-[#5A6B62] border-[#E1E4DC]"
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Deskripsi Singkat (Opsional)</label>
            <textarea
              rows={2}
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              className="w-full p-3 rounded-[12px] border border-[#E1E4DC] text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 rounded-[12px] border border-[#E1E4DC] px-3 h-9 text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah Foto Profil</span>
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
                checked={form.aktif}
                onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
              />
              <span>Tampilkan di Halaman Utama (Aktif)</span>
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-[12px] bg-[#145A45] text-white px-5 h-10 text-sm font-semibold"
            >
              Simpan Profil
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
              <th className="px-4 py-3">Pengelola</th>
              <th className="px-4 py-3">Shift</th>
              <th className="px-4 py-3">Status Saat Ini</th>
              <th className="px-4 py-3">Ubah Mode Status</th>
              <th className="px-4 py-3">Aktif</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E4DC]">
            {managers.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {m.foto_url ? (
                      <img src={m.foto_url} alt={m.nama} className="w-9 h-9 rounded-[12px] object-cover" />
                    ) : (
                      <div className="w-9 h-9 rounded-[12px] bg-[#FFF8EE] flex items-center justify-center font-bold text-xs">
                        {m.nama.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="font-semibold">{m.nama}</div>
                      <div className="text-xs text-[#5A6B62]">{m.jabatan}</div>
                      {m.pengganti && (
                        <div className="text-[11px] text-[#FFD166]">Pengganti: {m.pengganti.nama}</div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs">
                  {m.shift_mulai} – {m.shift_selesai} WIB
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-[12px] px-2 py-0.5 text-xs font-bold ${
                      m.resolved_status === "SEDANG_BERTUGAS"
                        ? "bg-[#DCFCE7] text-[#166534]"
                        : m.resolved_status === "AKAN_BERTUGAS"
                        ? "bg-[#FEF3C7] text-[#92400E]"
                        : m.resolved_status === "LIBUR"
                        ? "bg-[#FEE2E2] text-[#991B1B]"
                        : "bg-[#E5E7EB] text-[#374151]"
                    }`}
                  >
                    {m.resolved_label}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={m.status_manual}
                    onChange={(e) =>
                      quickPatch(m.id, { status_manual: e.target.value as ManagerStatusMode })
                    }
                    className="h-8 px-2 rounded-[12px] border border-[#E1E4DC] text-xs bg-white"
                  >
                    {Object.entries(STATUS_MODE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={m.aktif}
                    onChange={(e) => quickPatch(m.id, { aktif: e.target.checked })}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      className="p-1.5 rounded-[12px] border border-[#E1E4DC] hover:bg-[#F5F6F3]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m)}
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
