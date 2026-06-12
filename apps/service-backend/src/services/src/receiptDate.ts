/**
 * Receipt date parsing — extracted from `receiptAIService.ts` so it can be
 * unit-tested in isolation. Handles the MM/DD vs DD/MM ambiguity common in
 * vision-model outputs by accepting an optional `today` ISO date to break
 * ties.
 */

function normalizeDateToken(value: string) {
  return value.trim().replace(/\./g, "/").replace(/\s+/g, "");
}

function toIsoDate(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function isValidDateParts(year: number, month: number, day: number) {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

/**
 * Normalize a date string from a vision model into an ISO YYYY-MM-DD date.
 *
 * Rules:
 * 1. ISO format YYYY-MM-DD or YYYY/MM/DD is returned as-is (after validation).
 *    If the ISO date doesn't match `today` and swapping month/day *would*,
 *    the swapped value is returned (handles "01/04/26" misread as
 *    Jan 4 when it should be Apr 1).
 * 2. Short format MM/DD/YY or DD/MM/YY:
 *    - If one part > 12, the format is unambiguous; use the only valid interpretation.
 *    - If both ≤ 12, prefer whichever interpretation matches `today`
 *      (when provided), else fall back to MM/DD/YY (US default).
 * 3. Anything else returns null.
 */
export function normalizeReceiptDate(
  raw: unknown,
  today?: string
): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const value = normalizeDateToken(raw);

  const isoMatch = value.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    const yearNumber = Number(year);
    const monthNumber = Number(month);
    const dayNumber = Number(day);
    if (!isValidDateParts(yearNumber, monthNumber, dayNumber)) return null;

    const isoDate = toIsoDate(yearNumber, monthNumber, dayNumber);

    // If today is known and this ISO date doesn't match today, check if
    // swapping month and day would match today (vision model may have misread
    // an ambiguous date like 01/04/26 as January 4 instead of April 1).
    if (
      today &&
      isoDate !== today &&
      isValidDateParts(yearNumber, dayNumber, monthNumber)
    ) {
      const swapped = toIsoDate(yearNumber, dayNumber, monthNumber);
      if (swapped === today) return swapped;
    }

    return isoDate;
  }

  const shortMatch = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (shortMatch) {
    let [, first, second, year] = shortMatch;
    if (year.length === 2) {
      year = `20${year}`;
    }

    const a = Number(first);
    const b = Number(second);
    const yearNumber = Number(year);
    if (
      !Number.isFinite(a) ||
      !Number.isFinite(b) ||
      !Number.isFinite(yearNumber)
    ) {
      return null;
    }

    if (a > 12 && b <= 12 && isValidDateParts(yearNumber, b, a)) {
      return toIsoDate(yearNumber, b, a); // DD/MM/YY — unambiguous
    }

    if (b > 12 && a <= 12 && isValidDateParts(yearNumber, a, b)) {
      return toIsoDate(yearNumber, a, b); // MM/DD/YY — unambiguous
    }

    // Ambiguous: both a and b are ≤ 12 so either MM/DD or DD/MM is possible.
    if (a <= 12 && b <= 12) {
      const mmdd = isValidDateParts(yearNumber, a, b)
        ? toIsoDate(yearNumber, a, b)
        : null;
      const ddmm = isValidDateParts(yearNumber, b, a)
        ? toIsoDate(yearNumber, b, a)
        : null;

      // When today is known, prefer whichever interpretation matches today.
      if (today) {
        if (mmdd === today) return mmdd;
        if (ddmm === today) return ddmm;
      }

      // Fallback: prefer MM/DD/YY (US format) as the primary market default.
      return mmdd || ddmm || null;
    }
  }

  return null;
}
