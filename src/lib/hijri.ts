/**
 * Lightweight zero-dependency Hijri date helper for Client Components.
 * Uses browser-native Intl.DateTimeFormat with the Umm al-Qura calendar
 * so moment / moment-hijri (~300KB) is never shipped to the client bundle.
 */
export function getCurrentHijriYearMonth(date: Date = new Date()): {
  hijriYear: number;
  hijriMonth: number;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      year: 'numeric',
      month: 'numeric',
    }).formatToParts(date);

    const yearPart = parts.find((p) => p.type === 'year')?.value;
    const monthPart = parts.find((p) => p.type === 'month')?.value;
    const hijriYear = Number(yearPart);
    const hijriMonth = Number(monthPart);

    if (
      Number.isFinite(hijriYear) &&
      hijriYear > 1300 &&
      Number.isFinite(hijriMonth) &&
      hijriMonth >= 1 &&
      hijriMonth <= 12
    ) {
      return { hijriYear, hijriMonth };
    }
  } catch {
    // Fallback below if browser/ICU lacks islamic-umalqura
  }

  // Approximate Hijri fallback
  const approxHijriYear = Math.floor((date.getFullYear() - 622) * (33 / 32));
  return { hijriYear: approxHijriYear, hijriMonth: date.getMonth() + 1 };
}
