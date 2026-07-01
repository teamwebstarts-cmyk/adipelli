/**
 * Maps API / network errors from receipt scan to short user-facing copy.
 * Strips model names and HTTP codes from what the user sees.
 */
export function mapReceiptScanUserMessage(raw?: string | null): string {
  if (!raw || !String(raw).trim()) {
    return "We couldn't read this receipt. Try a clearer, well-lit photo.";
  }

  let msg = String(raw).trim();

  // Axios / wrapper noise
  msg = msg.replace(/^InternalError:\s*/i, "").replace(/^Error:\s*/i, "");

  const lower = msg.toLowerCase();

  if (lower.includes("no endpoints found") || /\(\s*404\s*\)/.test(msg)) {
    return "Receipt scanning is temporarily unavailable. Please try again in a minute.";
  }
  if (lower.includes("rate-limited") || lower.includes("429")) {
    return "Too many scans right now. Please wait a minute and try again.";
  }
  if (lower.includes("timed out") || lower.includes("timeout")) {
    return "This scan took too long. Try again with a smaller or clearer photo.";
  }
  if (lower.includes("openrouter_api_key") || lower.includes("not configured")) {
    return "Receipt scanning isn't set up on the server yet. Please try again later.";
  }
  if (lower.includes("duplicate receipt")) {
    return msg;
  }
  if (lower.includes("not a valid receipt")) {
    return msg;
  }
  if (lower.includes("no product lines")) {
    return "We couldn't read any items on this receipt. Make sure the full receipt is in the photo.";
  }
  if (lower.includes("empty response")) {
    return "The receipt scanner didn't get a response. Please try again in a moment.";
  }
  if (
    lower.includes("unexpected token") ||
    lower.includes("not valid json") ||
    lower.includes("failed to parse ocr json")
  ) {
    return "We couldn't read this receipt. Try a clearer, well-lit photo with the full receipt in frame.";
  }
  if (lower.includes("couldn't read this receipt")) {
    return msg;
  }

  // Hide provider / model ids from users
  if (/nvidia\/|openrouter|ocr model/i.test(msg)) {
    return "We couldn't process this receipt. Try again with better lighting and the full receipt in frame.";
  }

  if (msg.length > 140) {
    return "We couldn't read this receipt. Please try again.";
  }

  return msg;
}
