/**
 * Unit tests for the Coffee Streak scanner's friendly-error mapper.
 * Covers the 8 documented backend rejection reasons plus the generic
 * fallback, server-message override behaviour, and the retry-vs-back
 * CTA decision.
 */
import {
  getFriendlyScanError,
  getScanErrorAccent,
  shouldPrimaryCTARetry,
  SCAN_ERROR_ACCENTS,
  type ScanErrorType,
} from "../screens/CoffeeStreak/scanReceiptErrors";

describe("getFriendlyScanError", () => {
  it("maps STORE_MISMATCH to the 'Wrong Store' error", () => {
    const e = getFriendlyScanError("STORE_MISMATCH");
    expect(e.title).toBe("Wrong Store");
    expect(e.errorType).toBe("store");
    expect(e.message).toMatch(/different store/i);
  });

  it("maps DATE_MISMATCH to the 'Wrong Date' error", () => {
    const e = getFriendlyScanError("DATE_MISMATCH");
    expect(e.title).toBe("Wrong Date");
    expect(e.errorType).toBe("date");
    expect(e.message).toMatch(/different day/i);
  });

  it("maps DATE_NOT_FOUND with a date-specific helper", () => {
    const e = getFriendlyScanError("DATE_NOT_FOUND");
    expect(e.title).toBe("Date Not Found");
    expect(e.errorType).toBe("date");
    expect(e.helperText.toLowerCase()).toContain("date");
  });

  it("maps COFFEE_NOT_FOUND to the coffee accent", () => {
    const e = getFriendlyScanError("COFFEE_NOT_FOUND");
    expect(e.errorType).toBe("coffee");
    expect(e.title).toBe("No Coffee Found");
  });

  it("maps both duplicate-same-day and duplicate-receipt to the duplicate accent", () => {
    const a = getFriendlyScanError("ALREADY_SCANNED_TODAY");
    const b = getFriendlyScanError("DUPLICATE_RECEIPT");
    expect(a.errorType).toBe("duplicate");
    expect(b.errorType).toBe("duplicate");
    // They should still be distinguishable via title so the UI doesn't lie
    expect(a.title).not.toBe(b.title);
  });

  it("maps PENDING_REDEMPTION to reward-pending copy", () => {
    const e = getFriendlyScanError("PENDING_REDEMPTION");
    expect(e.title).toBe("Reward Pending");
    expect(e.helperText).toMatch(/redeems your reward/i);
  });

  it("maps STORE_NOT_PARTNER to the partner-program error", () => {
    const e = getFriendlyScanError("STORE_NOT_PARTNER");
    expect(e.title).toBe("Not a Partner Store");
    expect(e.errorType).toBe("store");
    expect(e.helperText.toLowerCase()).toContain("badge");
  });

  it("maps LOW_IMAGE_QUALITY and AI_FAILED both to the image accent", () => {
    const a = getFriendlyScanError("LOW_IMAGE_QUALITY");
    const b = getFriendlyScanError("AI_FAILED");
    expect(a.errorType).toBe("image");
    expect(b.errorType).toBe("image");
  });

  it("uses the server's message override when provided", () => {
    const e = getFriendlyScanError(
      "STORE_MISMATCH",
      `This receipt is from "Cafe X", not Brew & Beans.`
    );
    expect(e.message).toBe(
      `This receipt is from "Cafe X", not Brew & Beans.`
    );
    // Title and helper stay consistent regardless of override
    expect(e.title).toBe("Wrong Store");
  });

  it("falls back to the generic error for unknown reasons", () => {
    const e = getFriendlyScanError("SOMETHING_NEW_FROM_BACKEND");
    expect(e.errorType).toBe("generic");
    expect(e.title).toBe("Scan Failed");
  });

  it("falls back to generic when no reason is given, but uses server's message if any", () => {
    const noReason = getFriendlyScanError(undefined);
    expect(noReason.errorType).toBe("generic");
    expect(noReason.title).toBe("Scan Failed");

    const withMessage = getFriendlyScanError(
      undefined,
      "Network is offline. Please try again later."
    );
    expect(withMessage.message).toBe(
      "Network is offline. Please try again later."
    );
  });
});

describe("getScanErrorAccent", () => {
  it("returns a valid accent for every known error type", () => {
    const types: ScanErrorType[] = [
      "store",
      "date",
      "coffee",
      "image",
      "duplicate",
      "generic",
    ];
    for (const t of types) {
      const accent = getScanErrorAccent(t);
      expect(accent.bg).toMatch(/^#/);
      expect(accent.border).toMatch(/^#/);
      expect(accent.icon).toMatch(/^#/);
      expect(accent.label).toMatch(/^#/);
    }
  });

  it("falls back to the generic accent for unknown / undefined types", () => {
    const a = getScanErrorAccent(undefined);
    const b = getScanErrorAccent("not-a-real-type" as ScanErrorType);
    expect(a).toEqual(SCAN_ERROR_ACCENTS.generic);
    expect(b).toEqual(SCAN_ERROR_ACCENTS.generic);
  });
});

describe("shouldPrimaryCTARetry", () => {
  it("retries for image-quality and generic failures", () => {
    expect(shouldPrimaryCTARetry("image")).toBe(true);
    expect(shouldPrimaryCTARetry("coffee")).toBe(true);
    expect(shouldPrimaryCTARetry("generic")).toBe(true);
  });

  it("goes back to streak for non-recoverable errors", () => {
    expect(shouldPrimaryCTARetry("store")).toBe(false);
    expect(shouldPrimaryCTARetry("date")).toBe(false);
    expect(shouldPrimaryCTARetry("duplicate")).toBe(false);
  });
});
