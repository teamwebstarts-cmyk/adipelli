import axios, { isAxiosError } from "axios";
import { PaymentType } from "@adipeli/shared-types/src/purchase";

export type ReceiptOcrLine = {
  name: string;
  qty: number;
  unitPrice: number;
  /** Full line amount from receipt when visible (else derived from qty × unitPrice). */
  lineTotal?: number;
};

export type ReceiptOcrResult = {
  isValidReceipt?: boolean;
  warehouseName: string | null;
  lines: ReceiptOcrLine[];
  subTotal?: number;
  tax?: number;
  grandTotal?: number;
  /**
   * How the receipt says the bill was settled (footer / tender line), when visible.
   * Used to set {@link PaymentType} on imported purchases (e.g. CASH vs card / digital).
   */
  paymentMethod?: string;
};

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

function stripCodeFences(raw: string): string {
  let t = raw.trim();
  const m = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (m) t = m[1].trim();
  return t;
}

function num(v: unknown): number | undefined {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function normalizeLine(row: any): ReceiptOcrLine | null {
  if (!row || typeof row !== "object") return null;
  const name = String(row.name ?? "").trim();
  if (!name) return null;
  let qty = Number(row.qty);
  if (!Number.isFinite(qty) || qty <= 0) qty = 1;
  let unitPrice = Number(row.unitPrice ?? row.price ?? 0);
  if (!Number.isFinite(unitPrice) || unitPrice < 0) unitPrice = 0;
  let lineTotal = num(row.lineTotal ?? row.total);
  if (lineTotal !== undefined && lineTotal < 0) lineTotal = undefined;
  return { name, qty, unitPrice, lineTotal };
}

function linesFromRows(rows: any[]): ReceiptOcrLine[] {
  const out: ReceiptOcrLine[] = [];
  for (const row of rows) {
    const line = normalizeLine(row);
    if (line) out.push(line);
  }
  return out;
}

/** Maps OpenRouter / network failures to a single clear Error for API responses. */
function throwOpenRouterFriendlyError(e: unknown): never {
  if (isAxiosError(e)) {
    const status = e.response?.status;
    const raw = e.response?.data;
    let providerHint = "";
    if (raw && typeof raw === "object") {
      const err = (raw as { error?: { message?: string } }).error?.message;
      if (typeof err === "string" && err.trim()) providerHint = ` (${err.trim()})`;
    }

    if (!e.response) {
      const code = e.code || "";
      if (code === "ECONNABORTED" || e.message?.includes("timeout")) {
        throw new Error("Receipt scan timed out. Try a smaller image or try again.");
      }
      throw new Error(
        "Could not reach the receipt scanning service. Check the server network or try again."
      );
    }

    if (status === 401 || status === 403) {
      throw new Error(
        "Receipt scanning is not configured (invalid or missing OPENROUTER_API_KEY on the server)."
      );
    }
    if (status === 429) {
      throw new Error("Receipt scanning is rate-limited. Please wait a minute and try again.");
    }
    if (status === 502 || status === 503 || status === 504) {
      throw new Error(
        "The receipt scanning service is temporarily unavailable (OpenRouter returned an error). Please try again in a few minutes."
      );
    }
    if (status !== undefined && status >= 500) {
      throw new Error(
        `Receipt scanning service error (${status})${providerHint}. Please try again later.`
      );
    }
    throw new Error(
      `Receipt scan failed${status != null ? ` (${status})` : ""}${providerHint || `: ${e.message}`}`
    );
  }
  if (e instanceof Error) throw e;
  throw new Error(String(e));
}

function parsePayload(content: string): ReceiptOcrResult {
  const text = stripCodeFences(content);
  const parsed = JSON.parse(text);

  if (Array.isArray(parsed)) {
    return { warehouseName: null, lines: linesFromRows(parsed) };
  }

  if (parsed && typeof parsed === "object") {
    const po = parsed as Record<string, unknown>;
    const rawLines = Array.isArray(parsed.lines) ? parsed.lines : Array.isArray(parsed.items) ? parsed.items : [];
    const pm = paymentMethodFromParsed(po);
    return {
      isValidReceipt: parsed.isValidReceipt !== false,
      warehouseName:
        typeof parsed.warehouseName === "string" && parsed.warehouseName.trim()
          ? parsed.warehouseName.trim()
          : typeof parsed.vendorName === "string" && parsed.vendorName.trim()
            ? parsed.vendorName.trim()
            : typeof parsed.storeName === "string" && parsed.storeName.trim()
              ? parsed.storeName.trim()
              : null,
      lines: linesFromRows(rawLines),
      subTotal: num(parsed.subTotal),
      tax: num(parsed.tax),
      grandTotal: num(parsed.grandTotal ?? parsed.total),
      ...(pm !== undefined ? { paymentMethod: pm } : {}),
    };
  }

  throw new Error("OCR model did not return a JSON object or array");
}

function paymentMethodFromParsed(parsed: Record<string, unknown>): string | undefined {
  const tryStr = (v: unknown): string | undefined => {
    if (typeof v !== "string") return undefined;
    const t = v.trim().slice(0, 160);
    return t || undefined;
  };
  const fromMethod = tryStr(parsed.paymentMethod);
  if (fromMethod) return fromMethod;
  const fromPayment = tryStr(parsed.payment);
  if (fromPayment) return fromPayment;
  const fromPayType = tryStr(parsed.payType ?? parsed.pay_type ?? parsed.paymentType ?? parsed.payment_type);
  return fromPayType;
}

/** Map receipt OCR payment text onto persisted {@link PaymentType} values. */
export function inferPaymentTypeFromReceiptOcr(ocr: Pick<ReceiptOcrResult, "paymentMethod">): PaymentType {
  const raw = (ocr.paymentMethod || "").trim().toLowerCase();
  if (!raw) {
    return PaymentType.COD;
  }

  const storeCredit =
    /\b(store credit|house account|house charge|acct credit|on account\b|billing account\b|staff meal\b|meal comp\b|company account\b|ar charge\b)/i.test(
      raw
    );
  if (storeCredit) {
    return PaymentType.CREDIT;
  }

  const digital =
    /\b(visa\b|mastercard|master\s*card\b|\bmc\b\b|maestro|amex|american express|\bdiscover\b|diners|cirrus\b|\bdebit\b|\bdc\b\b|credit card|paid with card|\bcredit\b|\bcf\b|eftpos\b|interac\b|tap\b|contactless|\bchip\b|\bpin\b|apple\s*pay|google\s*pay|samsung\s*pay|paypal|venmo|zelle|digital wallet|\bnfc\b|paid online|online payment|internet payment|\bgateway\b|qr\b|qr\s*pay|\bupi\b|phonepe|\bgpay\b|paytm\b|wechat\b|alipay\b|paynow\b|ideal\b|fpx\b)/i.test(
      raw
    );
  if (digital) {
    return PaymentType.PREPAID;
  }

  const cashLike =
    /\b(cash\b|\$?\s*cash\b|usd cash\b|exact cash|cash tender\b|coins?\b|change given|cheque|check\b|money order\b|banknote)/i.test(
      raw
    );
  if (cashLike) {
    return PaymentType.COD;
  }

  return PaymentType.COD;
}

/**
 * Calls OpenRouter vision model to extract warehouse/vendor name, line items, and optional totals.
 * Requires OPENROUTER_API_KEY in the environment (server-side only).
 */
export async function extractReceiptFromImageBase64(
  imageBase64: string,
  mimeType: string
): Promise<ReceiptOcrResult> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured on the server");
  }

  const model = process.env.OPENROUTER_OCR_MODEL || "nvidia/nemotron-nano-12b-v2-vl";
  const dataUrl = `data:${mimeType};base64,${imageBase64}`;

  const instructions =
    "You are a receipt OCR assistant. Read this receipt image. " +
    "First, validate if the image is a valid purchase receipt, invoice, or store bill (e.g. not a random object, landscape, portrait, screenshot of a text message/chat, or unreadable document). " +
    "Return ONLY valid JSON (no markdown, no commentary) with this shape:\n" +
    "{\n" +
    '  "isValidReceipt": boolean,\n' +
    '  "warehouseName": string | null,\n' +
    '  "lines": [ { "name": string, "qty": number, "unitPrice": number, "lineTotal"?: number } ],\n' +
    '  "subTotal"?: number,\n' +
    '  "tax"?: number,\n' +
    '  "grandTotal"?: number,\n' +
    '  "paymentMethod": string | null\n' +
    "}\n" +
    "isValidReceipt: true if the image is a valid receipt, invoice, or purchase bill. Set to false if it is a random object, landscape, portrait, animal, chat screenshot, or other non-receipt image.\n" +
    "warehouseName: the store or supplier name printed on the receipt header (e.g. chain name, wholesaler), or null if unreadable.\n" +
    "lines: product line items only. unitPrice = price per unit. lineTotal = full line amount if printed; omit if only unit price exists.\n" +
    "If only line total and qty are visible, set unitPrice = lineTotal/qty.\n" +
    "subTotal/tax/grandTotal: include if printed on receipt; omit if not visible.\n" +
    "paymentMethod: if the receipt shows how payment was tendered (cash, debit, Visa, Mastercard, tap, Apple Pay, ONLINE, UPI, etc.), copy a SHORT label consistent with what is printed; otherwise null.\n" +
    "Exclude payment-method rows from lines; use paymentMethod for tender type only.\n" +
    "If isValidReceipt is false or you cannot read the receipt, return {\"isValidReceipt\":false,\"warehouseName\":null,\"lines\":[]}.";

  const postOnce = async () =>
    axios.post(
      OPENROUTER_URL,
      {
        model,
        temperature: 0.1,
        max_tokens: 4096,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: instructions },
              {
                type: "image_url",
                image_url: { url: dataUrl },
              },
            ],
          },
        ],
      },
      {
        timeout: 120000,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer": process.env.OPENROUTER_HTTP_REFERER || "https://adipelli.local",
          "X-Title": "Adipelli Receipt OCR",
          "Content-Type": "application/json",
        },
      }
    );

  let data: any;
  try {
    const res = await postOnce();
    data = res.data;
  } catch (e1) {
    const retryable =
      isAxiosError(e1) && (e1.response?.status === 502 || e1.response?.status === 503);
    if (retryable) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const res = await postOnce();
        data = res.data;
      } catch (e2) {
        throwOpenRouterFriendlyError(e2);
      }
    } else {
      throwOpenRouterFriendlyError(e1);
    }
  }

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Empty response from OCR model");
  }

  try {
    return parsePayload(content);
  } catch (e: any) {
    throw new Error(`Failed to parse OCR JSON: ${e?.message || e}`);
  }
}

/** @deprecated Prefer extractReceiptFromImageBase64 for warehouse and totals. */
export async function extractReceiptLinesFromImageBase64(
  imageBase64: string,
  mimeType: string
): Promise<ReceiptOcrLine[]> {
  const r = await extractReceiptFromImageBase64(imageBase64, mimeType);
  return r.lines;
}
