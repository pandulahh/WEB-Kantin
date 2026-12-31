"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Home, Info, ShoppingBag, Store, UserCheck, UtensilsCrossed } from "lucide-react";
import type { CanteenStatus } from "@/lib/schedule";
import { formatRupiah } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";

export function PublicShell({
  canteenStatus,
  children,
}: {
  canteenStatus: CanteenStatus;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const shouldReduce = useReducedMotion();
  const [compact, setCompact] = useState(false);
  const [mounted, setMounted] = useState(false);

  const items = useCartStore((s) => s.items);
  const lastToast = useCartStore((s) => s.lastToast);
  const clearToast = useCartStore((s) => s.clearToast);

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setCompact(window.scrollY > 36);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!lastToast) return;
    const t = setTimeout(() => clearToast(), 2200);
    return () => clearTimeout(t);
  }, [lastToast, clearToast]);

  const totalCount = mounted ? items.reduce((sum, i) => sum + i.qty, 0) : 0;
  const totalAmount = mounted ? items.reduce((sum, i) => sum + i.harga * i.qty, 0) : 0;

  const navLinks = [
    { href: "/", label: "Beranda" },
    { href: "/menu", label: "Menu" },
    { href: "/pengelola", label: "Pengelola" },
    { href: "/titip-jualan", label: "Titip Jualan" },
    { href: "/tentang", label: "Tentang" },
  ];

  const showFloatingCartBar =
    mounted && totalCount > 0 && pathname !== "/keranjang" && pathname !== "/checkout";

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8EE] text-[#29352F]">
      {/* Floating Island Navbar */}
      <header className="fixed top-0 inset-x-0 z-40 px-4 sm:px-6 pt-[max(12px,env(safe-area-inset-top))] pb-3 bg-gradient-to-b from-[#FFF8EE] via-[#FFF8EE]/95 to-transparent pointer-events-none">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-3">
          {/* Mobile unified island + Desktop Left Pill (Logo & Status) */}
          <motion.div
            initial={false}
            animate={
              shouldReduce
                ? undefined
                : {
                    paddingTop: compact ? 6 : 8,
                    paddingBottom: compact ? 6 : 8,
                  }
            }
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="pointer-events-auto flex items-center justify-between sm:justify-start gap-2.5 w-full sm:w-auto rounded-[12px] bg-[#145A45] text-white border border-[#145A45] shadow-[0_8px_24px_rgba(20,90,69,0.18)] px-3.5 sm:px-4"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                href="/"
                className="flex items-center gap-2 font-bold text-white tracking-tight shrink-0"
              >
                <img
                  src="/images/smart-k-logo.svg"
                  alt="Logo SMART-K"
                  className="w-8 h-8 rounded-[12px]"
                />
                <span className="text-base sm:text-lg font-bold">SMART-K</span>
              </Link>

              {/* Canteen status indicator (clean inline text, no box) */}
              <div
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FFF8EE]/90 truncate"
                title={canteenStatus.todayHoursLabel}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    canteenStatus.isOpen ? "bg-[#24A879]" : "bg-[#FFD166]"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{canteenStatus.statusLabel}</span>
              </div>
            </div>

            {/* Mobile Cart button */}
            <Link
              href="/keranjang"
              aria-label={`Keranjang belanja, ${totalCount} item`}
              className="sm:hidden relative inline-flex items-center gap-2 rounded-[12px] bg-[#FF784F] text-[#29352F] px-3 py-1.5 min-h-[38px] text-sm font-bold shrink-0"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-[12px] bg-[#29352F] text-white text-xs font-bold">
                {totalCount}
              </span>
            </Link>
          </motion.div>

          {/* Desktop Center Floating Pill Links */}
          <motion.nav
            aria-label="Navigasi utama"
            initial={false}
            animate={
              shouldReduce
                ? undefined
                : {
                    paddingTop: compact ? 5 : 6,
                    paddingBottom: compact ? 5 : 6,
                  }
            }
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="pointer-events-auto hidden sm:flex items-center gap-1 rounded-[12px] bg-[#145A45] border border-[#145A45] shadow-[0_8px_24px_rgba(20,90,69,0.18)] px-1.5"
          >
            {navLinks.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname === link.href || pathname.startsWith(link.href + "/");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={true}
                  className={`relative px-4 py-2 rounded-[12px] text-sm font-semibold transition-colors ${
                    active ? "text-[#145A45]" : "text-white/90 hover:bg-white/15"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-[12px] bg-white shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </Link>
              );
            })}
          </motion.nav>

          {/* Desktop Right Pill (Cart button) */}
          <Link
            href="/keranjang"
            aria-label={`Keranjang belanja, ${totalCount} item`}
            className="pointer-events-auto hidden sm:inline-flex items-center gap-2.5 rounded-[12px] bg-[#145A45] text-white px-4 py-2.5 min-h-[46px] text-sm font-semibold shadow-[0_8px_24px_rgba(20,90,69,0.18)] hover:bg-[#145A45]/95 transition-colors shrink-0"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
            <span>Keranjang</span>
            <motion.span
              key={totalCount}
              initial={shouldReduce ? false : { scale: 0.65 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 450, damping: 18 }}
              className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-[12px] bg-[#FFD166] text-[#29352F] text-xs font-bold"
            >
              {totalCount}
            </motion.span>
          </Link>
        </div>
      </header>

      {/* Brief Toast Notification */}
      <AnimatePresence>
        {lastToast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            role="status"
            aria-live="polite"
            className="fixed top-20 inset-x-0 z-50 flex justify-center px-4 pointer-events-none"
          >
            <div className="rounded-[12px] bg-[#145A45] text-white px-5 py-2.5 text-sm font-semibold shadow-lg">
              {lastToast}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content with smooth lightweight fade transition */}
      <main className={`flex-1 pt-24 sm:pt-28 ${showFloatingCartBar ? "pb-36" : "pb-24"} sm:pb-16`}>
        <motion.div
          key={pathname}
          initial={shouldReduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      </main>

      {/* Mobile Floating Cart Bar */}
      {showFloatingCartBar && (
        <div className="sm:hidden fixed bottom-[76px] inset-x-4 z-30">
          <Link
            href="/keranjang"
            className="flex items-center justify-between w-full rounded-[12px] bg-[#FF784F] text-[#29352F] px-5 py-3.5 min-h-[48px] font-bold text-sm shadow-[0_8px_24px_rgba(41,53,47,0.2)]"
          >
            <span>Lihat Keranjang • {totalCount} item</span>
            <span>{formatRupiah(totalAmount)}</span>
          </Link>
        </div>
      )}

      {/* Mobile Bottom Floating Navigation (Beranda on the left) */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="sm:hidden fixed bottom-3 inset-x-4 z-30 rounded-[12px] bg-[#145A45] shadow-[0_6px_20px_rgba(20,90,69,0.25)] px-1.5 py-1 grid grid-cols-5 items-center pb-[max(4px,env(safe-area-inset-bottom))]"
      >
        {[
          { href: "/", label: "Beranda", Icon: Home },
          { href: "/menu", label: "Menu", Icon: UtensilsCrossed },
          { href: "/pengelola", label: "Pengelola", Icon: UserCheck },
          { href: "/titip-jualan", label: "Titip", Icon: Store },
          { href: "/tentang", label: "Tentang", Icon: Info },
        ].map(({ href, label, Icon }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={`relative flex flex-col items-center justify-center min-h-[44px] rounded-[12px] px-1 text-[11px] font-semibold transition-colors ${
                active ? "text-[#145A45]" : "text-white/85"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-[12px] bg-white"
                />
              )}
              <Icon className="relative z-10 w-4 h-4 mb-0.5" strokeWidth={1.75} />
              <span className="relative z-10">{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <footer className="bg-[#145A45] text-[#FFF8EE] mt-auto">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 grid gap-8 sm:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <img src="/images/smart-k-logo.svg" alt="Logo SMART-K" className="w-8 h-8 rounded-[12px]" />
              <span className="text-lg font-bold tracking-tight text-white">SMART-K</span>
            </div>
            <p className="text-sm text-[#FFF8EE]/85 leading-relaxed">
              Pesan dari kelas, ambil tanpa antre. Pembayaran QRIS dinamis tanpa biaya layanan tambahan.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#FFD166] mb-3">
              Jelajahi
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="hover:underline">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/menu" className="hover:underline">
                  Menu Kantin
                </Link>
              </li>
              <li>
                <Link href="/pengelola" className="hover:underline">
                  Pengelola Kantin
                </Link>
              </li>
              <li>
                <Link href="/titip-jualan" className="hover:underline">
                  Titip Jualan
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="hover:underline">
                  Tentang & Kebijakan
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="hover:underline">
                  Kontak & Lokasi
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#FFD166] mb-3">
              Jam Operasional
            </h3>
            <p className="text-sm text-[#FFF8EE]/90">
              Senin – Jumat, pukul {canteenStatus.buka} – {canteenStatus.tutup} WIB.
            </p>
            <p className="text-xs text-[#FFF8EE]/75 mt-2">
              Sabtu, Minggu, dan hari libur nasional tutup.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
