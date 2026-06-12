/**
 * Unit tests for `normalizeReceiptDate` — the function that turns
 * whatever a vision model returns as a receipt date into a stable
 * ISO YYYY-MM-DD string, and crucially disambiguates MM/DD vs DD/MM
 * for ambiguous short formats.
 */
import { normalizeReceiptDate } from "../src/services/src/receiptDate";

describe("normalizeReceiptDate", () => {
  describe("ISO format (YYYY-MM-DD or YYYY/MM/DD)", () => {
    it("returns the date as-is for a valid ISO input", () => {
      expect(normalizeReceiptDate("2026-06-12")).toBe("2026-06-12");
      expect(normalizeReceiptDate("2026/06/12")).toBe("2026-06-12");
    });

    it("returns null for an impossible ISO date (e.g. month 13)", () => {
      expect(normalizeReceiptDate("2026-13-40")).toBeNull();
    });

    it("swaps month/day to match today when vision model misreads", () => {
      // The receipt shows 2026-04-01 (April 1) but the model returned
      // 2026-01-04 (Jan 4). With today=2026-04-01, we should return April 1.
      expect(normalizeReceiptDate("2026-01-04", "2026-04-01")).toBe("2026-04-01");
    });
  });

  describe("Short format (MM/DD/YY or DD/MM/YY)", () => {
    it("unambiguously prefers DD/MM when first number > 12", () => {
      // 25/06/26 — only valid as 25 June
      expect(normalizeReceiptDate("25/06/26")).toBe("2026-06-25");
    });

    it("unambiguously prefers MM/DD when second number > 12", () => {
      // 06/25/26 — only valid as June 25 (US format)
      expect(normalizeReceiptDate("06/25/26")).toBe("2026-06-25");
    });

    it("uses 2-digit year as 20YY", () => {
      expect(normalizeReceiptDate("06/12/26")).toBe("2026-06-12");
    });

    it("uses 4-digit year verbatim", () => {
      expect(normalizeReceiptDate("06/12/2026")).toBe("2026-06-12");
    });

    it("prefers the interpretation that matches today when ambiguous", () => {
      // 01/04/26 — both 1 and 4 are ≤ 12, so either Jan 4 or Apr 1.
      // With today = 2026-04-01 (April 1) we should return April 1.
      expect(normalizeReceiptDate("01/04/26", "2026-04-01")).toBe("2026-04-01");
    });

    it("falls back to MM/DD/YY (US default) when no `today` hint is given", () => {
      expect(normalizeReceiptDate("01/04/26")).toBe("2026-01-04");
    });
  });

  describe("garbage / invalid input", () => {
    it("returns null for empty / whitespace strings", () => {
      expect(normalizeReceiptDate("")).toBeNull();
      expect(normalizeReceiptDate("   ")).toBeNull();
    });

    it("returns null for non-strings", () => {
      expect(normalizeReceiptDate(null)).toBeNull();
      expect(normalizeReceiptDate(undefined)).toBeNull();
      expect(normalizeReceiptDate(123456)).toBeNull();
    });

    it("returns null for nonsense strings", () => {
      expect(normalizeReceiptDate("not a date")).toBeNull();
      expect(normalizeReceiptDate("Mar 30, 2026")).toBeNull(); // Not supported in this fn — model is told to use YYYY-MM-DD
    });

    it("normalizes dots and whitespace", () => {
      expect(normalizeReceiptDate("2026.06.12")).toBe("2026-06-12");
      expect(normalizeReceiptDate("  2026-06-12  ")).toBe("2026-06-12");
    });
  });
});
