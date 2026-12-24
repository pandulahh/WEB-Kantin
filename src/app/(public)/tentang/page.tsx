import { getCanteenStatus } from "@/lib/schedule";
import { getAllSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function TentangPage() {
  const [canteenStatus, settings] = await Promise.all([getCanteenStatus(), getAllSettings()]);

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 space-y-6">
      <div className="rounded-[28px] bg-[#FFFFFF] border border-[#176B45]/12 p-6 sm:p-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#176B45]">Tentang {settings.canteen_name}</h1>
        <p className="text-base text-[#5A6B62] leading-relaxed">
          {settings.canteen_name} hadir untuk memangkas antrean istirahat sekolah. Siswa, guru, dan staf dapat memesan makanan, camilan, dan perlengkapan sekolah langsung dari kelas tanpa perlu membuat akun, membayar lewat QRIS dinamis tanpa biaya layanan, dan menerima nota otomatis ke email.
        </p>

        <div className="space-y-2 border-t border-[#176B45]/10 pt-5">
          <h2 className="text-lg font-bold text-[#176B45]">Jam Operasional</h2>
          <p className="text-sm text-[#5A6B62]">
            Senin – Jumat, pukul {canteenStatus.buka} – {canteenStatus.tutup} WIB (Sabtu, Minggu, dan hari libur nasional tutup kecuali ada pembukaan khusus).
          </p>
        </div>

        <div className="space-y-2 border-t border-[#176B45]/10 pt-5">
          <h2 className="text-lg font-bold text-[#176B45]">Kebijakan Refund</h2>
          <p className="text-sm text-[#5A6B62] leading-relaxed">{settings.refund_policy}</p>
        </div>

        <div className="space-y-2 border-t border-[#176B45]/10 pt-5">
          <h2 className="text-lg font-bold text-[#176B45]">Privasi Data</h2>
          <p className="text-sm text-[#5A6B62] leading-relaxed">{settings.privacy_policy}</p>
        </div>
      </div>
    </div>
  );
}
