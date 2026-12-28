import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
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
      <section className="rounded-[12px] bg-[#145A45] text-[#FFF8EE] p-6 sm:p-10 lg:p-12 overflow-hidden">
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          {/* Mobile: Photo top, Text below */}
          <div className="order-2 lg:order-1 lg:col-span-6 space-y-5">
            <h1 className="text-[30px] sm:text-[44px] lg:text-[50px] font-bold tracking-[-0.025em] leading-[1.12] text-white">
              Lapar Saat Istirahat? Pesan Sekarang, Ambil Tanpa Antre!
            </h1>
            <p className="text-base sm:text-lg text-[#FFF8EE]/90 leading-relaxed max-w-xl">
              {settings.canteen_name} memudahkan siswa memilih makanan, camilan, dan alat tulis langsung dari kelas. Bayar praktis lewat QRIS dan ambil saat istirahat tanpa mengantre panjang.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                href="/menu"
                className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#FF784F] text-[#29352F] px-7 h-[48px] font-bold text-base hover:brightness-95 transition-all shadow-sm"
              >
                <span>Pesan Sekarang</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </Link>

              <div className="inline-flex items-center gap-2 text-sm text-[#FFF8EE]/90">
                <Clock className="w-4 h-4 text-[#FF784F] shrink-0" strokeWidth={1.75} />
                <span>
                  {canteenStatus.statusLabel} • Jam hari ini: {canteenStatus.todayHoursLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-6">
            <ParallaxHeroMedia>
              <div className="rounded-[12px] bg-white p-3 sm:p-4 shadow-[0_16px_40px_rgba(0,0,0,0.2)]">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[12px] bg-[#FFF8EE]">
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
        <section className="rounded-[12px] bg-white border border-[#29352F]/10 p-6 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#145A45]">
              Program Titip Jualan
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#29352F]">
              Punya jajanan atau produk kreatif? Titip jual di SMART-K.
            </h2>
            <p className="text-sm sm:text-base text-[#5A6B62] leading-relaxed">
              Siswa, guru, atau pihak luar dapat mengajukan produk secara online dengan sistem bagi hasil yang transparan dan tercatat otomatis.
            </p>
          </div>
          <Link
            href="/titip-jualan"
            className="inline-flex items-center justify-center rounded-[12px] bg-[#FF784F] text-[#29352F] px-6 h-[48px] font-bold text-base hover:brightness-95 transition-all shrink-0"
          >
            Ajukan Titip Jualan
          </Link>
        </section>
      </ScrollRevealSection>
    </div>
  );
}
