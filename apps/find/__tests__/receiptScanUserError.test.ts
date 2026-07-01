import { mapReceiptScanUserMessage } from "../utils/receiptScanUserError";

describe("mapReceiptScanUserMessage", () => {
  it("hides model names and 404 provider errors", () => {
    const raw =
      "Receipt scan failed (404) (No endpoints found for nvidia/nemotron-nano-12b-v2-vl.)";
    expect(mapReceiptScanUserMessage(raw)).toBe(
      "Receipt scanning is temporarily unavailable. Please try again in a minute."
    );
  });

  it("passes through duplicate receipt copy", () => {
    const msg = "Duplicate receipt detected. This receipt was already scanned.";
    expect(mapReceiptScanUserMessage(msg)).toBe(msg);
  });

  it("hides JSON parse errors from OCR models", () => {
    expect(
      mapReceiptScanUserMessage(`Unexpected token 'T', "The user w"... is not valid JSON`)
    ).toBe("We couldn't read this receipt. Try a clearer, well-lit photo with the full receipt in frame.");
  });

  it("maps empty OCR response", () => {
    expect(mapReceiptScanUserMessage("Empty response from OCR model")).toBe(
      "The receipt scanner didn't get a response. Please try again in a moment."
    );
  });
});
