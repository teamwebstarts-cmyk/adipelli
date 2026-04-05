import axios, { isAxiosError } from "axios";

export type ReceiptOcrLine = {
  name: string;
  qty: number;
  unitPrice: number;
  /** Full line amount from receipt when visible (else derived from qty × unitPrice). */
  lineTotal?: number;
};

export type ReceiptOcrResult = {
  warehouseName: string | null;
  lines: ReceiptOcrLine[];
  subTotal?: number;
  tax?: number;
  grandTotal?: number;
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
    const rawLines = Array.isArray(parsed.lines) ? parsed.lines : Array.isArray(parsed.items) ? parsed.items : [];
    return {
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
    };
  }

  throw new Error("OCR model did not return a JSON object or array");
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
    "Return ONLY valid JSON (no markdown, no commentary) with this shape:\n" +
    "{\n" +
    '  "warehouseName": string | null,\n' +
    '  "lines": [ { "name": string, "qty": number, "unitPrice": number, "lineTotal"?: number } ],\n' +
    '  "subTotal"?: number,\n' +
    '  "tax"?: number,\n' +
    '  "grandTotal"?: number\n' +
    "}\n" +
    "warehouseName: the store or supplier name printed on the receipt header (e.g. chain name, wholesaler), or null if unreadable.\n" +
    "lines: product line items only. unitPrice = price per unit. lineTotal = full line amount if printed; omit if only unit price exists.\n" +
    "If only line total and qty are visible, set unitPrice = lineTotal/qty.\n" +
    "subTotal/tax/grandTotal: include if printed on receipt; omit if not visible.\n" +
    "Exclude payment method rows and pure tax summary lines as line items.\n" +
    "If you cannot read the receipt, return {\"warehouseName\":null,\"lines\":[]}.";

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
