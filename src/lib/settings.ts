import { cache } from "react";
import { prisma } from "./db";

export const DEFAULT_SETTINGS: Record<string, string> = {
  canteen_name: "SMART-K",
  canteen_tagline: "Pesan dari kelas, ambil tanpa antre.",
  announcement: "",
  emergency_closed: "false",
  special_open_today: "false",
  qr_expiry_minutes: "10",
  max_items_per_order: "15",
  max_qty_per_product: "5",
  low_stock_threshold: "5",
  show_consignor_label: "true",
  contact_whatsapp: "0812-3456-7890",
  contact_email: "kantin@bradis.sch.id",
  contact_location: "Gedung Kantin Lt. 1, Area Tengah Sekolah",
  email_footer_text:
    "Terima kasih sudah memesan di SMART-K. Tunjukkan kode pesanan saat mengambil di loket.",
  refund_policy:
    "Pembatalan oleh kantin (misalnya stok habis setelah pembayaran terkonfirmasi) akan dikembalikan penuh 100% melalui admin.",
  privacy_policy:
    "Data pembeli hanya digunakan untuk pemrosesan pesanan, pengiriman nota, dan konfirmasi pengambilan di SMART-K.",
};

export const getAllSettings = cache(async (): Promise<Record<string, string>> => {
  const rows = await prisma.setting.findMany();
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
});

export async function getSetting(key: string): Promise<string> {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? DEFAULT_SETTINGS[key] ?? "";
}

export async function getNumericSetting(key: string, fallback: number): Promise<number> {
  const val = await getSetting(key);
  const parsed = Number(val);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
