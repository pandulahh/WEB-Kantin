import { ManagerStatusMode } from "@prisma/client";
import { prisma } from "./db";
import { getWibNow, parseTimeToMinutes } from "./time";

export type ResolvedManagerStatus =
  | "SEDANG_BERTUGAS"
  | "AKAN_BERTUGAS"
  | "TIDAK_BERTUGAS"
  | "LIBUR";

export interface PublicManagerDTO {
  id: number;
  nama: string;
  jabatan: string;
  foto_url: string | null;
  hari_tugas: number[];
  hari_label: string;
  shift_mulai: string;
  shift_selesai: string;
  shift_label: string;
  status: ResolvedManagerStatus;
  status_label: string;
  status_manual: ManagerStatusMode;
  deskripsi: string | null;
  pengganti: { id: number; nama: string; jabatan: string } | null;
}

const DAY_NAMES: Record<number, string> = {
  0: "Minggu",
  1: "Senin",
  2: "Selasa",
  3: "Rabu",
  4: "Kamis",
  5: "Jumat",
  6: "Sabtu",
};

export function formatHariTugas(days: number[]): string {
  const sorted = [...new Set(days.filter((d) => d >= 0 && d <= 6))].sort((a, b) => a - b);
  if (sorted.length === 0) return "Belum dijadwalkan";
  if (sorted.length === 5 && sorted.join(",") === "1,2,3,4,5") return "Senin – Jumat";
  if (sorted.length === 6 && sorted.join(",") === "1,2,3,4,5,6") return "Senin – Sabtu";
  if (sorted.length === 7) return "Setiap Hari";
  return sorted.map((d) => DAY_NAMES[d] || "").filter(Boolean).join(", ");
}

export function resolveManagerStatus(
  hariTugas: number[],
  shiftMulai: string,
  shiftSelesai: string,
  statusManual: ManagerStatusMode,
  now: Date = new Date()
): { status: ResolvedManagerStatus; label: string } {
  if (statusManual === ManagerStatusMode.SEDANG_BERTUGAS) {
    return { status: "SEDANG_BERTUGAS", label: "Sedang Bertugas" };
  }
  if (statusManual === ManagerStatusMode.AKAN_BERTUGAS) {
    return { status: "AKAN_BERTUGAS", label: "Akan Bertugas" };
  }
  if (statusManual === ManagerStatusMode.TIDAK_BERTUGAS) {
    return { status: "TIDAK_BERTUGAS", label: "Tidak Bertugas" };
  }
  if (statusManual === ManagerStatusMode.LIBUR) {
    return { status: "LIBUR", label: "Libur / Berhalangan" };
  }

  // AUTO: compute dynamically from WIB schedule & shift hours
  const wib = getWibNow(now);
  if (!hariTugas.includes(wib.dayOfWeek)) {
    return { status: "TIDAK_BERTUGAS", label: "Tidak Bertugas" };
  }

  const startMin = parseTimeToMinutes(shiftMulai);
  const endMin = parseTimeToMinutes(shiftSelesai);

  if (wib.minutesOfDay >= startMin && wib.minutesOfDay < endMin) {
    return { status: "SEDANG_BERTUGAS", label: "Sedang Bertugas" };
  }
  if (wib.minutesOfDay < startMin) {
    return { status: "AKAN_BERTUGAS", label: "Akan Bertugas" };
  }
  return { status: "TIDAK_BERTUGAS", label: "Tidak Bertugas" };
}

export async function getPublicCanteenManagers(): Promise<PublicManagerDTO[]> {
  const rows = await prisma.canteenManager.findMany({
    where: { aktif: true },
    orderBy: [{ urutan: "asc" }, { id: "asc" }],
    include: {
      pengganti: { select: { id: true, nama: true, jabatan: true } },
    },
  });

  const now = new Date();
  return rows.map((m) => {
    const hariList = Array.isArray(m.hari_tugas)
      ? (m.hari_tugas as unknown[]).map(Number).filter((n) => Number.isInteger(n))
      : [];
    const resolved = resolveManagerStatus(
      hariList,
      m.shift_mulai,
      m.shift_selesai,
      m.status_manual,
      now
    );

    return {
      id: m.id,
      nama: m.nama,
      jabatan: m.jabatan,
      foto_url: m.foto_url,
      hari_tugas: hariList,
      hari_label: formatHariTugas(hariList),
      shift_mulai: m.shift_mulai,
      shift_selesai: m.shift_selesai,
      shift_label: `${m.shift_mulai} – ${m.shift_selesai} WIB`,
      status: resolved.status,
      status_label: resolved.label,
      status_manual: m.status_manual,
      deskripsi: m.deskripsi,
      pengganti: m.pengganti,
    };
  });
}
