// All business dates and canteen schedule checks use Asia/Jakarta (WIB) per PRD 8.2 & SCH-04.

export const WIB_TIMEZONE = "Asia/Jakarta";
export const CUMULATIVE_STOCK_SENTINEL_DATE = "1970-01-01";

export interface WibNow {
  dateStr: string; // YYYY-MM-DD
  yymmdd: string; // YYMMDD
  dayOfWeek: number; // 0 (Minggu) .. 6 (Sabtu)
  timeStr: string; // HH:MM
  minutesOfDay: number;
  utcNow: Date;
}

export function getWibNow(referenceDate: Date = new Date()): WibNow {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  }).formatToParts(referenceDate);

  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }

  const year = map.year;
  const month = map.month;
  const day = map.day;
  const hourNum = Number(map.hour === "24" ? "0" : map.hour);
  const minNum = Number(map.minute);

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const dateStr = `${year}-${month}-${day}`;
  const yymmdd = `${year.slice(2)}${month}${day}`;
  const timeStr = `${String(hourNum).padStart(2, "0")}:${String(minNum).padStart(2, "0")}`;

  return {
    dateStr,
    yymmdd,
    dayOfWeek: weekdayMap[map.weekday] ?? 0,
    timeStr,
    minutesOfDay: hourNum * 60 + minNum,
    utcNow: referenceDate,
  };
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function dateStrToUtcDateOnly(dateStr: string): Date {
  // Stores YYYY-MM-DD cleanly into MySQL DATE column without timezone drift
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function utcDateOnlyToStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function getDayOfWeekFromDateStr(dateStr: string): number {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  return d.getUTCDay();
}

export function formatTanggalIndonesia(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function formatWibDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d) + " WIB";
}
