import { cache } from "react";
import { OverrideType, StockMode } from "@prisma/client";
import { prisma } from "./db";
import { getAllSettings } from "./settings";
import {
  addDaysToDateStr,
  CUMULATIVE_STOCK_SENTINEL_DATE,
  dateStrToUtcDateOnly,
  formatTanggalIndonesia,
  getDayOfWeekFromDateStr,
  getWibNow,
  parseTimeToMinutes,
} from "./time";

export interface CanteenStatus {
  isOpen: boolean;
  emergencyClosed: boolean;
  specialOpenToday: boolean;
  dateStr: string;
  timeStr: string;
  dayOfWeek: number;
  todayHoursLabel: string;
  statusLabel: string;
  announcement: string;
  buka: string;
  tutup: string;
}

export const getCanteenStatus = cache(async (now: Date = new Date()): Promise<CanteenStatus> => {
  const wib = getWibNow(now);
  const settings = await getAllSettings();
  const emergencyClosed = settings.emergency_closed === "true";
  const specialOpenToday = settings.special_open_today === "true";
  const announcement = settings.announcement || "";

  const todayUtc = dateStrToUtcDateOnly(wib.dateStr);
  const [storeHour, override, allHours, upcomingOverrides] = await Promise.all([
    prisma.storeHour.findUnique({ where: { hari: wib.dayOfWeek } }),
    prisma.scheduleOverride.findUnique({ where: { tanggal: todayUtc } }),
    prisma.storeHour.findMany({ orderBy: { hari: "asc" } }),
    prisma.scheduleOverride.findMany({
      where: { tanggal: { gt: todayUtc } },
    }),
  ]);

  let isOperationalDay = storeHour ? !storeHour.libur : wib.dayOfWeek >= 1 && wib.dayOfWeek <= 5;
  let buka = storeHour?.buka ?? "06:30";
  let tutup = storeHour?.tutup ?? "14:00";

  if (override) {
    if (override.tipe === OverrideType.TUTUP) {
      isOperationalDay = false;
    } else if (override.tipe === OverrideType.BUKA) {
      isOperationalDay = true;
      buka = override.buka || buka;
      tutup = override.tutup || tutup;
    }
  }

  if (specialOpenToday) {
    isOperationalDay = true;
  }

  const startMin = parseTimeToMinutes(buka);
  const endMin = parseTimeToMinutes(tutup);
  const withinHours = specialOpenToday || (wib.minutesOfDay >= startMin && wib.minutesOfDay < endMin);
  const isOpen = !emergencyClosed && isOperationalDay && withinHours;

  const todayHoursLabel = isOperationalDay ? `${buka} – ${tutup} WIB` : "Libur";

  let statusLabel = "";
  if (emergencyClosed) {
    statusLabel = "Tutup Darurat";
  } else if (isOpen) {
    statusLabel = "Kantin Buka";
  } else if (isOperationalDay && wib.minutesOfDay < startMin) {
    statusLabel = `Tutup, buka pukul ${buka}`;
  } else {
    // Find next operational day
    const nextOp = findNextOperationalDayFromData(wib.dateStr, allHours, upcomingOverrides);
    statusLabel = nextOp
      ? `Tutup, buka ${nextOp.shortDay} pukul ${nextOp.buka}`
      : "Kantin Tutup";
  }

  return {
    isOpen,
    emergencyClosed,
    specialOpenToday,
    dateStr: wib.dateStr,
    timeStr: wib.timeStr,
    dayOfWeek: wib.dayOfWeek,
    todayHoursLabel,
    statusLabel,
    announcement,
    buka,
    tutup,
  };
});

function findNextOperationalDayFromData(
  fromDateStr: string,
  allHours: { hari: number; nama_hari: string; buka: string; tutup: string; libur: boolean }[],
  overrides: { tanggal: Date; tipe: OverrideType; buka: string | null; tutup: string | null }[]
) {
  const hourMap = new Map(allHours.map((h) => [h.hari, h]));
  const overrideMap = new Map(overrides.map((o) => [o.tanggal.toISOString().slice(0, 10), o]));

  for (let i = 1; i <= 14; i++) {
    const candidate = addDaysToDateStr(fromDateStr, i);
    const dow = getDayOfWeekFromDateStr(candidate);
    const ov = overrideMap.get(candidate);
    const sh = hourMap.get(dow);

    let open = sh ? !sh.libur : dow >= 1 && dow <= 5;
    let buka = sh?.buka ?? "06:30";
    let tutup = sh?.tutup ?? "14:00";

    if (ov) {
      if (ov.tipe === OverrideType.TUTUP) open = false;
      if (ov.tipe === OverrideType.BUKA) {
        open = true;
        buka = ov.buka || buka;
        tutup = ov.tutup || tutup;
      }
    }

    if (open) {
      return {
        dateStr: candidate,
        shortDay: i === 1 ? "besok" : sh?.nama_hari || "",
        label: formatTanggalIndonesia(candidate),
        buka,
        tutup,
      };
    }
  }
  return null;
}

export async function getNextOperationalDates(count: number = 1, fromDateStr?: string) {
  const baseDate = fromDateStr || getWibNow().dateStr;
  const allHours = await prisma.storeHour.findMany();
  const overrides = await prisma.scheduleOverride.findMany({
    where: { tanggal: { gt: dateStrToUtcDateOnly(baseDate) } },
  });

  const hourMap = new Map(allHours.map((h) => [h.hari, h]));
  const overrideMap = new Map(overrides.map((o) => [o.tanggal.toISOString().slice(0, 10), o]));
  const results: { dateStr: string; label: string; buka: string; tutup: string }[] = [];

  for (let i = 1; i <= 30 && results.length < count; i++) {
    const candidate = addDaysToDateStr(baseDate, i);
    const dow = getDayOfWeekFromDateStr(candidate);
    const ov = overrideMap.get(candidate);
    const sh = hourMap.get(dow);

    let open = sh ? !sh.libur : dow >= 1 && dow <= 5;
    let buka = sh?.buka ?? "06:30";
    let tutup = sh?.tutup ?? "14:00";

    if (ov) {
      if (ov.tipe === OverrideType.TUTUP) open = false;
      if (ov.tipe === OverrideType.BUKA) {
        open = true;
        buka = ov.buka || buka;
        tutup = ov.tutup || tutup;
      }
    }

    if (open) {
      results.push({
        dateStr: candidate,
        label: formatTanggalIndonesia(candidate),
        buka,
        tutup,
      });
    }
  }

  return results;
}

export function evaluateProductWindow(
  productSchedules: { hari: number | null; jam_mulai: string; jam_selesai: string; aktif: boolean }[],
  categorySchedules: { hari: number | null; jam_mulai: string; jam_selesai: string; aktif: boolean }[],
  dayOfWeek: number,
  minutesOfDay: number
): { withinWindow: boolean; nextWindowTime: string | null; windowLabel: string | null } {
  const activeProd = productSchedules.filter((s) => s.aktif && (s.hari === null || s.hari === dayOfWeek));
  const activeCat = categorySchedules.filter((s) => s.aktif && (s.hari === null || s.hari === dayOfWeek));

  // SCH-02: Product schedule overrides category schedule
  const effective = activeProd.length > 0 ? activeProd : activeCat;

  if (effective.length === 0) {
    return { withinWindow: true, nextWindowTime: null, windowLabel: null };
  }

  for (const s of effective) {
    const start = parseTimeToMinutes(s.jam_mulai);
    const end = parseTimeToMinutes(s.jam_selesai);
    if (minutesOfDay >= start && minutesOfDay < end) {
      return {
        withinWindow: true,
        nextWindowTime: null,
        windowLabel: `${s.jam_mulai} – ${s.jam_selesai} WIB`,
      };
    }
  }

  // Find earliest upcoming window today
  const upcoming = effective
    .filter((s) => parseTimeToMinutes(s.jam_mulai) > minutesOfDay)
    .sort((a, b) => parseTimeToMinutes(a.jam_mulai) - parseTimeToMinutes(b.jam_mulai));

  const nextWindowTime = upcoming[0]?.jam_mulai ?? effective[0].jam_mulai;
  return {
    withinWindow: false,
    nextWindowTime,
    windowLabel: `${effective[0].jam_mulai} – ${effective[0].jam_selesai} WIB`,
  };
}

export function getStockBucketDateStr(modeStok: StockMode, targetDateStr: string): string {
  return modeStok === StockMode.KUMULATIF ? CUMULATIVE_STOCK_SENTINEL_DATE : targetDateStr;
}

export function computeDefaultStockForDay(
  stokDefault: number,
  stokPerHari: unknown,
  dayOfWeek: number
): number {
  if (stokPerHari && typeof stokPerHari === "object" && !Array.isArray(stokPerHari)) {
    const val = (stokPerHari as Record<string, unknown>)[String(dayOfWeek)];
    if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
      return val;
    }
  }
  return stokDefault;
}

export async function ensureDailyStockRow(
  product: {
    id: number;
    mode_stok: StockMode;
    stok_default: number;
    stok_per_hari: unknown;
  },
  targetDateStr: string
) {
  const bucketDateStr = getStockBucketDateStr(product.mode_stok, targetDateStr);
  const tanggal = dateStrToUtcDateOnly(bucketDateStr);
  const dow = getDayOfWeekFromDateStr(targetDateStr);
  const defaultQty =
    product.mode_stok === StockMode.KUMULATIF
      ? product.stok_default
      : computeDefaultStockForDay(product.stok_default, product.stok_per_hari, dow);

  return prisma.dailyStock.upsert({
    where: {
      product_id_tanggal: {
        product_id: product.id,
        tanggal,
      },
    },
    update: {},
    create: {
      product_id: product.id,
      tanggal,
      stok_awal: defaultQty,
      terjual: 0,
      ditahan: 0,
    },
  });
}
