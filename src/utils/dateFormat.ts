import type { HariKey } from '../types/public';

export const HARI_LIST: { key: HariKey; label: string; short: string }[] = [
  { key: 'senin', label: 'SENIN', short: 'Senin' },
  { key: 'selasa', label: 'SELASA', short: 'Selasa' },
  { key: 'rabu', label: 'RABU', short: 'Rabu' },
  { key: 'kamis', label: 'KAMIS', short: 'Kamis' },
  { key: 'jumat', label: 'JUMAT', short: 'Jumat' },
  { key: 'sabtu', label: 'SABTU', short: 'Sabtu' },
  { key: 'minggu', label: 'MINGGU', short: 'Minggu' },
];

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const HARI_TITLE: Record<number, string> = {
  0: 'Minggu',
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
};

export function parseIsoDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toIsoDate(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

export function addDaysIso(dateStr: string, days: number): string {
  const dt = parseIsoDate(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return toIsoDate(dt);
}

export function getMondayOfWeek(dateStr: string): string {
  const dt = parseIsoDate(dateStr);
  const day = dt.getUTCDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diffToMonday);
  return toIsoDate(dt);
}

export function getCurrentMondayIso(): string {
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  return getMondayOfWeek(toIsoDate(today));
}

export function formatWeekRangeLabel(weekStart: string): string {
  const start = parseIsoDate(weekStart);
  const end = parseIsoDate(addDaysIso(weekStart, 6));
  const d1 = start.getUTCDate();
  const m1 = start.getUTCMonth();
  const y1 = start.getUTCFullYear();
  const d2 = end.getUTCDate();
  const m2 = end.getUTCMonth();
  const y2 = end.getUTCFullYear();

  if (y1 === y2 && m1 === m2) {
    return `${d1}–${d2} ${BULAN_ID[m1]} ${y1} · Senin – Minggu`;
  }
  if (y1 === y2) {
    return `${d1} ${BULAN_ID[m1]} – ${d2} ${BULAN_ID[m2]} ${y1} · Senin – Minggu`;
  }
  return `${d1} ${BULAN_ID[m1]} ${y1} – ${d2} ${BULAN_ID[m2]} ${y2}`;
}

export function formatFullDateId(dateStr: string): string {
  const dt = parseIsoDate(dateStr);
  const dayName = HARI_TITLE[dt.getUTCDay()];
  const dayNum = dt.getUTCDate();
  const monthName = BULAN_ID[dt.getUTCMonth()];
  const year = dt.getUTCFullYear();
  return `${dayName}, ${dayNum} ${monthName} ${year}`;
}

export function formatMonthYearId(year: number, monthIndex: number): string {
  return `${BULAN_ID[monthIndex]} ${year}`;
}

export function formatRupiah(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}
