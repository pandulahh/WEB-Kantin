import Link from "next/link";
import { ArrowRight, Clock, Store } from "lucide-react";
import { CategoryCollage } from "@/components/public/CategoryCollage";
import { HomeMenuShowcase } from "@/components/public/HomeMenuShowcase";
import { ManagersSection } from "@/components/public/ManagersSection";
import {
  ParallaxCollageContainer,
  ParallaxHeroMedia,
  ScrollRevealSection,
} from "@/components/public/ScrollEffects";
import { getPublicCatalog } from "@/lib/catalog";
import { getPublicCanteenManagers } from "@/lib/managers";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [catalog, managers] = await Promise.all([
    getPublicCatalog(),
    getPublicCanteenManagers(),
  ]);
  const { canteenStatus, categories, products, settings } = catalog;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-12 sm:space-y-20">
      {/* Block 1: Hero */}
      <section className="rounded-[28px] bg-[#176B45] text-[#FFF8EC] p-6 sm:p-10 lg:p-12 overflow-hidden">
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          {/* Mobile: Photo top, Text below */}
          <div className="order-2 lg:order-1 lg:col-span-6 space-y-5">
            <h1 className="text-[32px] sm:text-[48px] lg:text-[56px] font-bold tracking-[-0.025em] leading-[1.1] lg:leading-[1.05] text-white">
              Pesan dari kelas, ambil tanpa antre.
            </h1>
            <p className="text-base sm:text-lg text-[#FFF8EC]/90 leading-relaxed max-w-xl">
              Pilih makanan, camilan, atau alat tulis di {settings.canteen_name}. Bayar cepat lewat QRIS tanpa buat akun dan tanpa biaya layanan.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                href="/menu"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FF9F43] text-[#26332C] px-7 h-[48px] font-bold text-base hover:brightness-95 transition-all"
              >
                <span>Lihat Menu</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </Link>

              <div className="inline-flex items-center gap-2 text-sm text-[#FFF8EC]/90">
                <Clock className="w-4 h-4 text-[#FF9F43] shrink-0" strokeWidth={1.75} />
                <span>
                  {canteenStatus.statusLabel} • Jam hari ini: {canteenStatus.todayHoursLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-6">
            <ParallaxHeroMedia>
              <div className="rounded-[24px] bg-white p-3 sm:p-4 shadow-[0_16px_40px_rgba(0,0,0,0.2)]">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-[#FFF8EC]">
                  <img
                    src="/images/nasi-ayam-teriyaki.jpg"
                    alt="Nasi Ayam Teriyaki SMART-K"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </ParallaxHeroMedia>
          </div>
        </div>
      </section>

      {/* Block 2: Galeri Kategori Ringkas */}
      <ParallaxCollageContainer>
        <ScrollRevealSection>
          <CategoryCollage categories={categories} variant="gallery" />
        </ScrollRevealSection>
      </ParallaxCollageContainer>

      {/* Block 3: Menu Favorit Kantin (Tabs + Spotlight + Mobile Carousel) */}
      <ScrollRevealSection delay={0.05}>
        <HomeMenuShowcase
          categories={categories}
          products={products}
          maxQty={settings.max_qty_per_product}
        />
      </ScrollRevealSection>

      {/* Block 4: Petugas Kantin Hari Ini (Simple On-Duty Summary) */}
      <ScrollRevealSection delay={0.06}>
        <ManagersSection managers={managers} compact />
      </ScrollRevealSection>

      {/* Block 5: Titip Jualan Promo Card */}
      <ScrollRevealSection delay={0.08}>
        <section className="rounded-[28px] bg-white border border-[#26332C]/10 p-6 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF8EC] border border-[#176B45]/20 px-3.5 py-1 text-xs font-bold text-[#176B45]">
              <Store className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Program Titip Jualan</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#26332C]">
              Punya jajanan atau produk kreatif? Titip jual di SMART-K.
            </h2>
            <p className="text-sm sm:text-base text-[#5A6B62] leading-relaxed">
              Siswa, guru, atau pihak luar dapat mengajukan produk secara online dengan sistem bagi hasil yang transparan dan tercatat otomatis.
            </p>
          </div>
          <Link
            href="/titip-jualan"
            className="inline-flex items-center justify-center rounded-full bg-[#FF9F43] text-[#26332C] px-6 h-[48px] font-bold text-base hover:brightness-95 transition-all shrink-0"
          >
            Ajukan Titip Jualan
          </Link>
        </section>
      </ScrollRevealSection>
    </div>
  );
}
