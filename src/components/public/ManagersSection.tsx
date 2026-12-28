"use client";

import Link from "next/link";
import { ArrowRight, Calendar, Clock, RefreshCw, ShieldCheck, User } from "lucide-react";
import type { PublicManagerDTO, ResolvedManagerStatus } from "@/lib/managers";

const STATUS_STYLES: Record<
  ResolvedManagerStatus,
  { dot: string; bg: string; text: string; border: string }
> = {
  SEDANG_BERTUGAS: {
    dot: "bg-[#24A879]",
    bg: "bg-[#24A879]/15",
    text: "text-[#145A45]",
    border: "border-[#24A879]/30",
  },
  AKAN_BERTUGAS: {
    dot: "bg-[#FFD166]",
    bg: "bg-[#FFD166]/20",
    text: "text-[#29352F]",
    border: "border-[#FFD166]/40",
  },
  TIDAK_BERTUGAS: {
    dot: "bg-[#6B7280]",
    bg: "bg-[#E5E7EB]",
    text: "text-[#374151]",
    border: "border-[#6B7280]/20",
  },
  LIBUR: {
    dot: "bg-[#B3261E]",
    bg: "bg-[#FEE2E2]",
    text: "text-[#991B1B]",
    border: "border-[#B3261E]/25",
  },
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function ManagerAvatar({
  nama,
  fotoUrl,
  sizeClass = "w-16 h-16",
}: {
  nama: string;
  fotoUrl: string | null;
  sizeClass?: string;
}) {
  if (fotoUrl) {
    return (
      <img
        src={fotoUrl}
        alt={nama}
        loading="lazy"
        className={`${sizeClass} rounded-[12px] object-cover border-2 border-white shadow-xs shrink-0`}
      />
    );
  }
  return (
    <div
      aria-label={nama}
      className={`${sizeClass} rounded-[12px] bg-[#FFF8EE] text-[#145A45] border-2 border-white flex items-center justify-center font-bold text-lg shrink-0`}
    >
      {getInitials(nama) || <User className="w-6 h-6" strokeWidth={1.75} />}
    </div>
  );
}

export function ManagersSection({
  managers,
  compact = false,
}: {
  managers: PublicManagerDTO[];
  compact?: boolean;
}) {
  const onDuty = managers.filter((m) => m.status === "SEDANG_BERTUGAS");

  return (
    <section id="pengelola" aria-labelledby="heading-pengelola" className="scroll-mt-28 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#145A45]">
            Tim SMART-K
          </span>
          <h2
            id="heading-pengelola"
            className="text-2xl sm:text-[36px] font-bold tracking-tight text-[#29352F] mt-1"
          >
            {compact ? "Petugas Kantin Hari Ini" : "Kenali Pengelola Kantin"}
          </h2>
          <p className="text-sm sm:text-base text-[#5A6B62] mt-1.5 max-w-2xl">
            {compact
              ? "Lihat siapa saja petugas yang sedang menjaga kantin saat ini."
              : "Kenali petugas ramah yang menyiapkan pesanan, menjaga loket pengambilan, dan memastikan kantin selalu bersih setiap hari."}
          </p>
        </div>

        {compact && (
          <Link
            href="/pengelola"
            className="inline-flex items-center justify-center gap-2 rounded-[12px] border-[1.5px] border-[#145A45] px-5 h-[44px] text-sm font-semibold text-[#145A45] hover:bg-white transition-colors self-start sm:self-auto shrink-0"
          >
            <span>Lihat semua pengelola</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Link>
        )}
      </div>

      {/* Prominent On-Duty Spotlight */}
      <div className="rounded-[12px] bg-[#145A45] text-[#FFF8EE] p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#FFD166]">
            <span className="w-2 h-2 rounded-full bg-[#24A879]" aria-hidden="true" />
            <span>Sedang Bertugas Saat Ini</span>
          </div>
          <span className="text-xs text-[#FFF8EE]/80">
            {onDuty.length > 0 ? `${onDuty.length} petugas aktif di kantin` : "Status real-time WIB"}
          </span>
        </div>

        {onDuty.length > 0 ? (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {onDuty.map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-3.5 rounded-[12px] bg-white/12 p-3.5"
              >
                <ManagerAvatar nama={m.nama} fotoUrl={m.foto_url} sizeClass="w-14 h-14" />
                <div className="min-w-0">
                  <div className="font-bold text-base text-white truncate">{m.nama}</div>
                  <div className="text-xs text-[#FFF8EE]/85 truncate">{m.jabatan}</div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] text-[#FFF8EE]/90 mt-1">
                    <Clock className="w-3 h-3 text-[#FF784F]" />
                    <span>{m.shift_label}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm sm:text-base font-medium text-[#FFF8EE]/90 pt-1">
            <ShieldCheck className="w-5 h-5 text-[#FF784F] shrink-0" strokeWidth={1.75} />
            <span>Belum Ada Petugas yang Bertugas Saat Ini</span>
          </div>
        )}
      </div>

      {/* All Managers Profile Cards (shown in full on /pengelola) */}
      {!compact && managers.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {managers.map((m) => {
            const st = STATUS_STYLES[m.status];
            return (
              <article
                key={m.id}
                className="h-full flex flex-col justify-between rounded-[12px] bg-[#FFFFFF] border border-[#29352F]/10 p-5 space-y-4 transition-transform duration-200 ease-out hover:-translate-y-1 shadow-[0_2px_12px_rgba(41,53,47,0.04)]"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start gap-3.5">
                    <ManagerAvatar nama={m.nama} fotoUrl={m.foto_url} sizeClass="w-16 h-16" />
                    <div className="min-w-0 flex-1">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold ${st.text}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${st.dot}`} aria-hidden="true" />
                        <span>{m.status_label}</span>
                      </span>
                      <h3 className="text-lg font-bold text-[#29352F] mt-1.5 leading-snug">
                        {m.nama}
                      </h3>
                      <p className="text-xs font-semibold text-[#5A6B62]">{m.jabatan}</p>
                    </div>
                  </div>

                  {m.deskripsi && (
                    <p className="text-xs sm:text-sm text-[#5A6B62] leading-relaxed">
                      {m.deskripsi}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 pt-3 border-t border-[#29352F]/10 text-xs text-[#29352F]">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#145A45] shrink-0" strokeWidth={1.75} />
                    <span>{m.hari_label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#145A45] shrink-0" strokeWidth={1.75} />
                    <span>Shift: {m.shift_label}</span>
                  </div>
                  {m.pengganti && (
                    <div className="flex items-center gap-2 text-[#FFD166] font-semibold pt-0.5">
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                      <span>Pengganti: {m.pengganti.nama}</span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
