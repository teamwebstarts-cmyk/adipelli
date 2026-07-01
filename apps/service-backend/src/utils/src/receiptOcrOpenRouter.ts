import axios, { isAxiosError } from "axios";
import { PaymentType } from "@adipeli/shared-types/src/purchase";
import logger from "./logger";
import { resolveOpenRouterReceiptModels } from "../../services/src/openRouterReceiptModels";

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

/** Pull JSON object/array out of prose (reasoning models often reply with text + JSON). */
function extractJsonFromModelOutput(text: string): string {
  let payload = stripCodeFences(text);
  if (!payload.includes("{") && !payload.includes("[")) {
    return payload;
  }

  const fencePatterns = [/```json\s*([\s\S]*?)```/i, /```\s*([\s\S]*?)```/];
  for (const pattern of fencePatterns) {
    const match = text.match(pattern);
    if (match?.[1]?.includes("{")) {
      payload = match[1].trim();
      break;
    }
  }

  const startObj = payload.indexOf("{");
  const startArr = payload.indexOf("[");
  let start = -1;
  if (startObj >= 0 && (startArr < 0 || startObj < startArr)) start = startObj;
  else if (startArr >= 0) start = startArr;

  if (start < 0) return payload.trim();

  const open = payload[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < payload.length; i++) {
    const c = payload[i];
    if (inString) {
      if (escape) escape = false;
      else if (c === "\\") escape = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') {
      inString = true;
      continue;
    }
    if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) return payload.slice(start, i + 1);
    }
  }

  const end = payload.lastIndexOf(close);
  if (end > start) return payload.slice(start, end + 1);
  return payload.trim();
}

const OCR_PARSE_USER_MSG =
  "We couldn't read this receipt. Try a clearer, well-lit photo with the full receipt in frame.";

function isOcrParseFailureMessage(msg: string): boolean {
  return /empty response from ocr model|failed to parse ocr json|unexpected token|not valid json|did not return a json/i.test(
    msg
  );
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

/** Maps OpenRouter / network failures to a user-safe Error (no model ids in message). */
function throwOpenRouterFriendlyError(e: unknown, model?: string): never {
  if (isAxiosError(e)) {
    const status = e.response?.status;
    const raw = e.response?.data;
    let providerHint = "";
    if (raw && typeof raw === "object") {
      const err = (raw as { error?: { message?: string } }).error?.message;
      if (typeof err === "string" && err.trim()) providerHint = err.trim();
    }

    logger.warn("[ReceiptOCR] OpenRouter request failed", {
      model,
      status,
      providerHint: providerHint || undefined,
      code: e.code,
    });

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
    if (status === 404 || (providerHint && providerHint.toLowerCase().includes("no endpoints found"))) {
      throw new Error(
        "Receipt scanning is temporarily unavailable. Please try again in a minute."
      );
    }
    if (status === 502 || status === 503 || status === 504) {
      throw new Error(
        "The receipt scanning service is temporarily unavailable. Please try again in a few minutes."
      );
    }
    if (status !== undefined && status >= 500) {
      throw new Error("Receipt scanning service error. Please try again later.");
    }
    throw new Error("Receipt scan failed. Please try again with a clearer photo.");
  }
  if (e instanceof Error) {
    if (isOcrParseFailureMessage(e.message)) {
      throw new Error(OCR_PARSE_USER_MSG);
    }
    throw e;
  }
  throw new Error(String(e));
}

function parsePayload(content: string): ReceiptOcrResult {
  let text = extractJsonFromModelOutput(content);
  text = text.replace(/,\s*([}\]])/g, "$1");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Failed to parse OCR JSON");
  }

  if (Array.isArray(parsed)) {
    return { warehouseName: null, lines: linesFromRows(parsed) };
  }

  if (parsed && typeof parsed === "object") {
    const po = parsed as Record<string, unknown>;
    const rawLines = Array.isArray(po.lines) ? po.lines : Array.isArray(po.items) ? po.items : [];
    const pm = paymentMethodFromParsed(po);
    return {
      isValidReceipt: po.isValidReceipt !== false,
      warehouseName:
        typeof po.warehouseName === "string" && po.warehouseName.trim()
          ? po.warehouseName.trim()
          : typeof po.vendorName === "string" && po.vendorName.trim()
            ? po.vendorName.trim()
            : typeof po.storeName === "string" && po.storeName.trim()
              ? po.storeName.trim()
              : null,
      lines: linesFromRows(rawLines),
      subTotal: num(po.subTotal),
      tax: num(po.tax),
      grandTotal: num(po.grandTotal ?? po.total),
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

  const models = resolveOpenRouterReceiptModels();
  logger.info("[ReceiptOCR] Starting rewards receipt OCR", { models });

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

  const postOnce = async (model: string) =>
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

  let lastError: unknown;
  const scanStarted = Date.now();
  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const attemptStarted = Date.now();
    try {
      logger.info("[ReceiptOCR] Trying model", { model, attempt: i + 1, of: models.length });
      let data: any;
      try {
        const res = await postOnce(model);
        data = res.data;
      } catch (e1) {
        const retryable =
          isAxiosError(e1) && (e1.response?.status === 502 || e1.response?.status === 503);
        if (retryable) {
          await new Promise((r) => setTimeout(r, 2000));
          const res = await postOnce(model);
          data = res.data;
        } else {
          throw e1;
        }
      }

      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        throw new Error("Empty response from OCR model");
      }

      const parsed = parsePayload(content);
      const attemptMs = Date.now() - attemptStarted;
      const totalMs = Date.now() - scanStarted;
      logger.info("[ReceiptOCR] Success", {
        model,
        lineCount: parsed.lines.length,
        isValidReceipt: parsed.isValidReceipt,
        attemptMs,
        totalMs,
      });
      return parsed;
    } catch (e) {
      lastError = e;
      const hasFallback = i < models.length - 1;
      const httpStatus = isAxiosError(e) ? e.response?.status : undefined;
      logger.warn("[ReceiptOCR] Model failed", {
        model,
        attempt: i + 1,
        of: models.length,
        willRetry: hasFallback,
        attemptMs: Date.now() - attemptStarted,
        totalMs: Date.now() - scanStarted,
        httpStatus,
        error: e instanceof Error ? e.message : String(e),
        ...(httpStatus === 404
          ? { hint: "Model may be text-only or unavailable for image input on OpenRouter" }
          : {}),
      });
      if (!hasFallback) {
        throwOpenRouterFriendlyError(e, model);
      }
    }
  }

  throwOpenRouterFriendlyError(lastError, models[models.length - 1]);
}

/** @deprecated Prefer extractReceiptFromImageBase64 for warehouse and totals. */
export async function extractReceiptLinesFromImageBase64(
  imageBase64: string,
  mimeType: string
): Promise<ReceiptOcrLine[]> {
  const r = await extractReceiptFromImageBase64(imageBase64, mimeType);
  return r.lines;
}
