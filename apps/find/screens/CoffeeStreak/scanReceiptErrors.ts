/**
 * Maps a backend rejection reason (or fallback message) to a friendly
 * user-facing error state for the Coffee Streak scanner.
 *
 * Extracted from `ScanReceipt.tsx` so it can be unit-tested in isolation
 * and reused by other entry points (e.g. owner dashboard's manual scan).
 */

export type ScanErrorType =
  | "store"
  | "date"
  | "coffee"
  | "image"
  | "duplicate"
  | "generic";

export type FriendlyScanError = {
  errorType: ScanErrorType;
  title: string;
  message: string;
  helperText: string;
};

/**
 * Coloured accents shared between the scanner error popup and the dev panel.
 * Kept in one place so all scanner UIs match.
 */
export const SCAN_ERROR_ACCENTS: Record<
  ScanErrorType,
  { bg: string; border: string; icon: string; label: string }
> = {
  store: { bg: "#FFF1F2", border: "#FECDD3", icon: "#E11D48", label: "#BE123C" },
  date: { bg: "#FFFBEB", border: "#FDE68A", icon: "#D97706", label: "#B45309" },
  coffee: { bg: "#FFF7ED", border: "#FED7AA", icon: "#EA580C", label: "#C2410C" },
  image: { bg: "#F5F3FF", border: "#DDD6FE", icon: "#7C3AED", label: "#6D28D9" },
  duplicate: { bg: "#EFF6FF", border: "#BFDBFE", icon: "#2563EB", label: "#1D4ED8" },
  generic: { bg: "#F8FAFC", border: "#E2E8F0", icon: "#64748B", label: "#475569" },
};

export function getScanErrorAccent(type: ScanErrorType | undefined) {
  return SCAN_ERROR_ACCENTS[type || "generic"] || SCAN_ERROR_ACCENTS.generic;
}

const FALLBACKS: Record<string, FriendlyScanError> = {
  STORE_MISMATCH: {
    errorType: "store",
    title: "Wrong Store",
    message: "This receipt is from a different store.",
    helperText:
      "Make sure you're scanning a receipt from the store you selected.",
  },
  DATE_MISMATCH: {
    errorType: "date",
    title: "Wrong Date",
    message: "This receipt is from a different day.",
    helperText: "Only today's receipts count toward your streak.",
  },
  DATE_NOT_FOUND: {
    errorType: "date",
    title: "Date Not Found",
    message: "We couldn't read the date on this receipt.",
    helperText:
      "Ensure the full receipt — including the printed date — is visible.",
  },
  COFFEE_NOT_FOUND: {
    errorType: "coffee",
    title: "No Coffee Found",
    message: "We couldn't find a coffee or tea item on this receipt.",
    helperText: "Make sure your coffee purchase is clearly visible.",
  },
  ALREADY_SCANNED_TODAY: {
    errorType: "duplicate",
    title: "Already Scanned",
    message: "You've already scanned a receipt for this store today.",
    helperText: "Come back tomorrow to continue your streak.",
  },
  PENDING_REDEMPTION: {
    errorType: "duplicate",
    title: "Reward Pending",
    message:
      "Your free coffee is waiting for store confirmation. Ask the store to scan your barcode before scanning again.",
    helperText: "Once the store redeems your reward, you can start a new streak.",
  },
  DUPLICATE_RECEIPT: {
    errorType: "duplicate",
    title: "Receipt Already Used",
    message: "This receipt has already been used for Coffee Streak.",
    helperText: "Each receipt can only be used once.",
  },
  STORE_NOT_PARTNER: {
    errorType: "store",
    title: "Not a Partner Store",
    message: "This store isn't part of the Coffee Streak program.",
    helperText: "Look for stores with the Coffee Streak badge in the app.",
  },
  LOW_IMAGE_QUALITY: {
    errorType: "image",
    title: "Image Too Blurry",
    message: "We couldn't read the receipt clearly.",
    helperText: "Try in better lighting and hold your phone steady.",
  },
  AI_FAILED: {
    errorType: "image",
    title: "Receipt Unreadable",
    message: "We couldn't process this receipt image.",
    helperText:
      "Make sure the full receipt is flat, well-lit, and in frame.",
  },
};

const GENERIC_ERROR: FriendlyScanError = {
  errorType: "generic",
  title: "Scan Failed",
  message: "Something went wrong. Please try again.",
  helperText: "A clearer photo usually does the trick.",
};

/**
 * Get the friendly error for a backend rejection reason. When the
 * `fallbackMessage` is provided it overrides the default message
 * (the server's message is usually more specific — e.g. "from Acme
 * Cafe, not Brew & Beans").
 */
export function getFriendlyScanError(
  rejectionReason?: string,
  fallbackMessage?: string
): FriendlyScanError {
  if (rejectionReason && FALLBACKS[rejectionReason]) {
    const base = FALLBACKS[rejectionReason];
    return { ...base, message: fallbackMessage || base.message };
  }
  return { ...GENERIC_ERROR, message: fallbackMessage || GENERIC_ERROR.message };
}

/**
 * Decision rule: given the friendly error type, should the primary CTA
 * launch the camera (re-take) or go back to the streak screen?
 */
export function shouldPrimaryCTARetry(errorType: ScanErrorType): boolean {
  // Image-quality issues benefit from a re-take. Date / store / duplicate
  // errors won't change with another photo, so go back to the streak.
  return errorType === "coffee" || errorType === "image" || errorType === "generic";
}
