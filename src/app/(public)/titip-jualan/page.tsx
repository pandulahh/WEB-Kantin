import { ConsignClient } from "@/components/public/ConsignClient";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function TitipJualanPage() {
  const categories = await prisma.category.findMany({
    orderBy: { urutan: "asc" },
    select: { id: true, nama: true },
  });

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 space-y-8">
      <section className="rounded-[28px] bg-[#176B45] text-[#FFFFFF] p-6 sm:p-10 space-y-6">
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#FFF8EC]">
            Program Kemitraan Kantin
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Titip Jualan di SMART-K
          </h1>
          <p className="text-sm sm:text-base text-[#FFFFFF]/85 max-w-2xl">
            Terbuka untuk siswa, guru, orang tua, maupun pelaku UMKM sekitar sekolah. Penjualan tercatat otomatis di sistem dan bagi hasil dicairkan secara berkala.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 text-sm">
          {[
            {
              step: "1. Ajukan Produk",
              desc: "Isi formulir di bawah lengkap dengan foto, harga jual, dan estimasi stok harian.",
            },
            {
              step: "2. Review & Bagi Hasil",
              desc: "Pengurus meninjau kelayakan produk (maks. 3 hari kerja) dan menetapkan bagi hasil.",
            },
            {
              step: "3. Jual & Pencairan",
              desc: "Produk tampil di katalog dengan label penitip. Rekap penjualan & pencairan transparan.",
            },
          ].map((item) => (
            <div key={item.step} className="rounded-[20px] bg-white/10 p-4 space-y-1.5">
              <div className="font-bold text-[#FF9F43]">{item.step}</div>
              <p className="text-xs text-[#FFFFFF]/80 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <ConsignClient categories={categories} />
    </div>
  );
}
