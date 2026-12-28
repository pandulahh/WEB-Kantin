"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AdminRole } from "@prisma/client";
import {
  Activity,
  BarChart3,
  Boxes,
  CalendarClock,
  CreditCard,
  FolderKanban,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingBag,
  UserCheck,
  Users,
  X,
} from "lucide-react";

interface AdminUser {
  id: number;
  nama: string;
  email: string;
  role: AdminRole;
}

export function AdminShell({
  admin,
  title,
  canteenOpen,
  emergencyClosed,
  lowStockCount = 0,
  children,
}: {
  admin: AdminUser;
  title: string;
  canteenOpen: boolean;
  emergencyClosed: boolean;
  lowStockCount?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [togglingEmergency, setTogglingEmergency] = useState(false);

  const navItems = [
    { href: "/admin", label: "Dashboard", Icon: LayoutDashboard, superOnly: false },
    { href: "/admin/pesanan", label: "Pesanan", Icon: ShoppingBag, superOnly: false },
    { href: "/admin/pembayaran", label: "Pembayaran", Icon: CreditCard, superOnly: false },
    { href: "/admin/produk", label: "Produk", Icon: Package, superOnly: false },
    { href: "/admin/kategori", label: "Kategori", Icon: FolderKanban, superOnly: false },
    {
      href: "/admin/stok",
      label: "Stok Harian",
      Icon: Boxes,
      superOnly: false,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
    },
    { href: "/admin/jadwal", label: "Jadwal", Icon: CalendarClock, superOnly: false },
    { href: "/admin/pengelola", label: "Pengelola Kantin", Icon: UserCheck, superOnly: false },
    { href: "/admin/penitip", label: "Titip Jualan", Icon: Handshake, superOnly: false },
    { href: "/admin/laporan", label: "Laporan", Icon: BarChart3, superOnly: false },
    { href: "/admin/pengguna", label: "Pengguna", Icon: Users, superOnly: true },
    { href: "/admin/pengaturan", label: "Pengaturan", Icon: Settings, superOnly: true },
    { href: "/admin/log", label: "Log Aktivitas", Icon: Activity, superOnly: false },
  ].filter((item) => !item.superOnly || admin.role === AdminRole.SUPER_ADMIN);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleEmergencyToggle = async () => {
    setTogglingEmergency(true);
    try {
      await fetch("/api/admin/schedule", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_emergency",
          value: !emergencyClosed,
        }),
      });
      router.refresh();
    } finally {
      setTogglingEmergency(false);
    }
  };

  const renderLinks = (isMobile = false) => (
    <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
      {navItems.map(({ href, label, Icon, badge }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => isMobile && setMobileOpen(false)}
            className={`flex items-center justify-between gap-2.5 rounded-[12px] px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-[#FFF8EE] text-[#145A45] font-semibold"
                : "text-[#5A6B62] hover:bg-[#F5F6F3] hover:text-[#29352F]"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
            </div>
            {badge !== undefined && (!collapsed || isMobile) && (
              <span className="rounded-[12px] bg-[#FEF3C7] text-[#FFD166] px-2 py-0.5 text-[11px] font-bold">
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="admin-shell min-h-screen flex bg-[#F5F6F3] text-[#29352F]">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden md:flex flex-col border-r border-[#E1E4DC] bg-white transition-all duration-150 shrink-0 ${
          collapsed ? "w-[72px]" : "w-[232px]"
        }`}
      >
        <div className="h-14 px-3.5 border-b border-[#E1E4DC] flex items-center justify-between">
          {!collapsed && (
            <Link href="/admin" className="flex items-center gap-2 font-bold text-[#145A45]">
              <img src="/images/smart-k-logo.svg" alt="SMART-K" className="w-7 h-7 rounded-[12px]" />
              <span className="text-sm">SMART-K Admin</span>
            </Link>
          )}
          <button
            type="button"
            aria-label="Lipat sidebar"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-[12px] text-[#5A6B62] hover:bg-[#F5F6F3]"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>
        {renderLinks(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-[250px] bg-white h-full flex flex-col border-r border-[#E1E4DC]">
            <div className="h-14 px-4 border-b border-[#E1E4DC] flex items-center justify-between">
              <span className="font-bold text-sm text-[#145A45]">SMART-K Admin</span>
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setMobileOpen(false)}
                className="p-1.5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderLinks(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print h-14 bg-white border-b border-[#E1E4DC] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Buka menu"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-1.5 rounded-[12px] border border-[#E1E4DC]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[#29352F] truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-[12px] px-2.5 py-1 text-xs font-semibold border ${
                emergencyClosed
                  ? "bg-[#FEE2E2] text-[#B3261E] border-[#B3261E]/20"
                  : canteenOpen
                  ? "bg-[#DCFCE7] text-[#24A879] border-[#24A879]/20"
                  : "bg-[#F5F6F3] text-[#5A6B62] border-[#E1E4DC]"
              }`}
            >
              {emergencyClosed ? "Tutup Darurat" : canteenOpen ? "Kantin Buka" : "Kantin Tutup"}
            </span>

            <button
              type="button"
              disabled={togglingEmergency}
              onClick={handleEmergencyToggle}
              className={`rounded-[12px] px-3 h-8 text-xs font-semibold border transition-colors ${
                emergencyClosed
                  ? "bg-[#145A45] text-white border-[#145A45]"
                  : "bg-white text-[#B3261E] border-[#B3261E]/40 hover:bg-[#FEE2E2]"
              }`}
            >
              {emergencyClosed ? "Cabut Tutup Darurat" : "Tutup Darurat"}
            </button>

            <div className="hidden lg:block text-right text-xs">
              <div className="font-semibold text-[#29352F]">{admin.nama}</div>
              <div className="text-[#5A6B62]">{admin.role === "SUPER_ADMIN" ? "Super Admin" : "Pengurus"}</div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#E1E4DC] px-2.5 h-8 text-xs font-semibold text-[#5A6B62] hover:bg-[#F5F6F3]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
