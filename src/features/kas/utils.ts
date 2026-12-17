export const NATIONAL_MONTHS = [
  { value: 1, label: 'Januari' },
  { value: 2, label: 'Februari' },
  { value: 3, label: 'Maret' },
  { value: 4, label: 'April' },
  { value: 5, label: 'Mei' },
  { value: 6, label: 'Juni' },
  { value: 7, label: 'Juli' },
  { value: 8, label: 'Agustus' },
  { value: 9, label: 'September' },
  { value: 10, label: 'Oktober' },
  { value: 11, label: 'November' },
  { value: 12, label: 'Desember' },
] as const;

export function getNationalMonthLabel(month: number): string {
  return NATIONAL_MONTHS.find((m) => m.value === month)?.label ?? String(month);
}

/**
 * Returns the current Gregorian year & month (1-12) in Asia/Jakarta (WIB, UTC+7).
 */
export function getCurrentNationalYearMonth(now: Date = new Date()): {
  year: number;
  month: number;
} {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === 'year')?.value) || now.getFullYear();
  const month = Number(parts.find((p) => p.type === 'month')?.value) || now.getMonth() + 1;

  return { year, month };
}

/**
 * Computes exact WIB (UTC+7) start and end Date boundaries for a Gregorian month.
 */
export function getNationalMonthRange(year: number, month: number): {
  startDate: Date;
  endDate: Date;
} {
  const safeYear = Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : new Date().getFullYear();
  const safeMonth = Number.isInteger(month) && month >= 1 && month <= 12 ? month : new Date().getMonth() + 1;

  const monthPadded = String(safeMonth).padStart(2, '0');
  const lastDay = new Date(Date.UTC(safeYear, safeMonth, 0)).getUTCDate();
  const lastDayPadded = String(lastDay).padStart(2, '0');

  const startDate = new Date(`${safeYear}-${monthPadded}-01T00:00:00.000+07:00`);
  const endDate = new Date(`${safeYear}-${monthPadded}-${lastDayPadded}T23:59:59.999+07:00`);

  return { startDate, endDate };
}

/**
 * Formats a Date to dd-MM-yyyy in Asia/Jakarta (WIB).
 */
export function formatNationalDate(date: Date | string): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '-';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(d);

  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const year = parts.find((p) => p.type === 'year')?.value ?? '2000';

  return `${day}-${month}-${year}`;
}
