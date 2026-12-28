"use client";

import { useEffect, useState } from "react";
import { formatWibDateTime } from "@/lib/time";

interface EmailLogRow {
  id: number;
  tujuan: string;
  subjek: string;
  tipe: string;
  status: string;
  error_msg: string | null;
  created_at: string;
}

export function AdminSettingsClient() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [emailLogs, setEmailLogs] = useState<EmailLogRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/settings", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as {
        settings: Record<string, string>;
        emailLogs: EmailLogRow[];
      };
      setSettings(json.settings);
      setEmailLogs(json.emailLogs);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings }),
    });
    setMsg(res.ok ? "Pengaturan disimpan." : "Gagal menyimpan.");
  };

  const fields = [
    { key: "canteen_name", label: "Nama Kantin" },
    { key: "announcement", label: "Pengumuman Beranda" },
    { key: "qr_expiry_minutes", label: "Masa Berlaku QRIS (Menit)" },
    { key: "max_items_per_order", label: "Maks Item per Pesanan" },
    { key: "max_qty_per_product", label: "Maks Qty per Produk" },
    { key: "low_stock_threshold", label: "Ambang Stok Menipis" },
    { key: "contact_whatsapp", label: "WhatsApp Kantin" },
    { key: "contact_email", label: "Email Kantin" },
    { key: "contact_location", label: "Lokasi Kantin" },
    { key: "email_footer_text", label: "Teks Penutup Nota Email" },
  ];

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-[12px] bg-white border border-[#E1E4DC] px-4 py-2.5 text-sm font-semibold">
          {msg}
        </div>
      )}

      <form onSubmit={save} className="bg-white border border-[#E1E4DC] rounded-[12px] p-5 space-y-4 max-w-2xl">
        <div className="grid gap-3.5 sm:grid-cols-2">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="block text-xs font-semibold mb-1">{f.label}</label>
              <input
                type="text"
                value={settings[f.key] || ""}
                onChange={(e) => setSettings({ ...settings, [f.key]: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
              />
            </div>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Tampilkan Label Penitip di Katalog</label>
          <select
            value={settings.show_consignor_label || "true"}
            onChange={(e) => setSettings({ ...settings, show_consignor_label: e.target.value })}
            className="h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm bg-white"
          >
            <option value="true">Ya, tampilkan &quot;Titipan oleh [nama]&quot;</option>
            <option value="false">Sembunyikan</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Kebijakan Refund</label>
          <textarea
            rows={2}
            value={settings.refund_policy || ""}
            onChange={(e) => setSettings({ ...settings, refund_policy: e.target.value })}
            className="w-full p-3 rounded-[12px] border border-[#E1E4DC] text-sm"
          />
        </div>

        <button
          type="submit"
          className="rounded-[12px] bg-[#145A45] text-white px-6 h-10 text-sm font-semibold"
        >
          Simpan Pengaturan
        </button>
      </form>

      {/* Email Logs Outbox */}
      <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 space-y-3">
        <h2 className="font-bold text-sm">Log Pengiriman Email (email_logs)</h2>
        {emailLogs.length === 0 ? (
          <p className="text-xs text-[#5A6B62]">Belum ada email terkirim.</p>
        ) : (
          <div className="divide-y divide-[#E1E4DC] text-xs">
            {emailLogs.map((e) => (
              <div key={e.id} className="py-2.5 flex justify-between gap-4">
                <div>
                  <strong>{e.subjek}</strong> → {e.tujuan} ({e.tipe})
                  {e.error_msg && <div className="text-[#5A6B62]">{e.error_msg}</div>}
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold">{e.status}</span> • {formatWibDateTime(e.created_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
