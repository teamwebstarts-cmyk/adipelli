import logger from "../../utils/src/logger";

function parseDataUrl(dataUrl: string) {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/s);
  if (!match) {
    return {
      mimeType: "image/jpeg",
      data: dataUrl,
    };
  }

  return {
    mimeType: match[1] || "image/jpeg",
    data: match[2] || "",
  };
}

function firstString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

function dedupeModelOrder(models: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of models) {
    const id = m.trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/**
 * OpenRouter model chain — **no hardcoded model IDs** in code.
 *
 * Configure one of:
 * 1. `OPENROUTER_RECEIPT_AI_MODELS` — comma-separated list; only first two are used.
 * 2. `OPENROUTER_RECEIPT_AI_MODEL` — primary only.
 * 3. `OPENROUTER_RECEIPT_AI_MODEL` + `OPENROUTER_RECEIPT_AI_FALLBACK_MODEL`
 * 4. `OPENROUTER_RECEIPT_AI_MODEL` + `OPENROUTER_RECEIPT_AI_FALLBACK_MODELS` (legacy list; first item only)
 *
 * If nothing is set, we still try a **development default** (see below) when `OPENROUTER_API_KEY` is present, so local dev works without forgetting env. Production should set `OPENROUTER_RECEIPT_AI_MODELS` explicitly.
 *
 * Future: a different HTTP provider (non–OpenRouter) would be a separate code path behind e.g. `RECEIPT_AI_PROVIDER` — not implemented here.
 */
/** Multimodal (vision); must match OpenRouter free image-capable endpoints — see scripts/test-openrouter-receipt-models.ts */
const OPENROUTER_DEFAULT_MODEL_WHEN_UNCONFIGURED =
  "nvidia/nemotron-nano-12b-v2-vl:free";

let warnedMissingModelEnv = false;
let loggedResolvedModelChain = false;
let warnedModelTruncation = false;

function trimToPrimaryAndFallback(models: string[]): string[] {
  const deduped = dedupeModelOrder(models);
  const limited = deduped.slice(0, 2);
  if (!warnedModelTruncation && deduped.length > 2) {
    warnedModelTruncation = true;
    logger.warn("[ReceiptAI] More than two models configured; using primary + one fallback only", {
      configured: deduped,
      selected: limited,
    });
  }
  return limited;
}

function openRouterModelsToTry(): string[] {
  const chain = process.env.OPENROUTER_RECEIPT_AI_MODELS?.trim();
  if (chain) {
    return trimToPrimaryAndFallback(chain.split(","));
  }

  const primary = process.env.OPENROUTER_RECEIPT_AI_MODEL?.trim() || "";
  const fallbackSingle = process.env.OPENROUTER_RECEIPT_AI_FALLBACK_MODEL?.trim() || "";
  const fallbacksRaw = process.env.OPENROUTER_RECEIPT_AI_FALLBACK_MODELS?.trim();

  if (primary && fallbackSingle) {
    return trimToPrimaryAndFallback([primary, fallbackSingle]);
  }
  if (primary && fallbacksRaw) {
    return trimToPrimaryAndFallback([primary, ...fallbacksRaw.split(",")]);
  }
  if (primary) {
    return trimToPrimaryAndFallback([primary]);
  }
  if (fallbackSingle) {
    return trimToPrimaryAndFallback([fallbackSingle]);
  }
  if (fallbacksRaw) {
    return trimToPrimaryAndFallback(fallbacksRaw.split(","));
  }

  if (!warnedMissingModelEnv) {
    warnedMissingModelEnv = true;
    logger.warn(
      "[ReceiptAI] No OPENROUTER_RECEIPT_AI_MODELS / OPENROUTER_RECEIPT_AI_MODEL set; using default model until you configure .env — see packages/config/.env.sample"
    );
  }
  return trimToPrimaryAndFallback([OPENROUTER_DEFAULT_MODEL_WHEN_UNCONFIGURED]);
}

export interface AIReceiptResult {
  storeName: string | null;
  merchantAddress: string | null;
  transactionId: string | null;
  transactionIdLabel: string | null;
  receiptDate: string | null;
  receiptTime: string | null;
  items: Array<{ name: string; price?: number; quantity?: number }>;
  totalAmount: number | null;
  coffeeDetected: boolean;
  confidence: number;
}

function mimeFromMimeType(mimeType?: string) {
  if (!mimeType) return "image/jpeg";
  if (mimeType.startsWith("image/")) return mimeType;
  return "image/jpeg";
}

export function fileBufferToDataUrl(buffer: Buffer, mimeType?: string) {
  return `data:${mimeFromMimeType(mimeType)};base64,${buffer.toString("base64")}`;
}

function extractJson(text: string): any | null {
  if (!text) return null;

  // Try multiple markdown code fence patterns
  const fencePatterns = [
    /```json\s*([\s\S]*?)```/i,
    /```\s*([\s\S]*?)```/,
    /`([\s\S]*?)`/,
  ];

  let payload = text;
  for (const pattern of fencePatterns) {
    const match = text.match(pattern);
    if (match && match[1]?.includes("{")) {
      payload = match[1];
      break;
    }
  }

  const start = payload.indexOf("{");
  const end = payload.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;

  let jsonStr = payload.slice(start, end + 1);

  // Attempt to fix common JSON issues from LLMs
  // Remove trailing commas before } or ]
  jsonStr = jsonStr.replace(/,\s*([}\]])/g, "$1");
  // Fix unquoted keys (simple cases)
  jsonStr = jsonStr.replace(/(\{|,)\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');

  try {
    return JSON.parse(jsonStr);
  } catch {
    // Second attempt: try to be more aggressive with cleanup
    try {
      // Remove any control characters
      const cleaned = jsonStr.replace(/[\x00-\x1F\x7F]/g, " ");
      return JSON.parse(cleaned);
    } catch {
      return null;
    }
  }
}

/**
 * Vision models sometimes stop mid-JSON (max tokens) leaving e.g. `"subtotal": 290.`
 * with no closing brace. Repair enough to parse and map downstream.
 */
function repairTruncatedReceiptJson(raw: string): string {
  let s = raw.trim();
  // Trim trailing cut-off decimal number (no digits after dot)
  s = s.replace(/:\s*(-?\d+)\.\s*$/m, ": $1");
  // Remove a trailing incomplete property line after the last complete one
  for (let attempt = 0; attempt < 6; attempt++) {
    const start = s.indexOf("{");
    if (start === -1) return raw;
    let frag = s.slice(start);
    const open = (frag.match(/\{/g) || []).length;
    const close = (frag.match(/\}/g) || []).length;
    for (let i = 0; i < open - close; i++) frag += "}";
    try {
      JSON.parse(frag);
      return frag;
    } catch {
      const lastComma = frag.lastIndexOf(",");
      if (lastComma <= frag.indexOf("{")) break;
      frag = frag.slice(0, lastComma).trimEnd() + "\n}";
      s = frag;
    }
  }
  const start = s.indexOf("{");
  if (start === -1) return raw;
  let frag = s.slice(start);
  const open = (frag.match(/\{/g) || []).length;
  const close = (frag.match(/\}/g) || []).length;
  for (let i = 0; i < open - close; i++) frag += "}";
  return frag;
}

function parseReceiptJsonWithRepair(content: string, normalizedContent: string): any | null {
  let parsed = extractJson(normalizedContent);
  if (parsed) return parsed;
  const repaired = repairTruncatedReceiptJson(content);
  if (repaired !== content) {
    const n2 = normalizeRawJsonOutput(repaired);
    parsed = extractJson(n2);
    if (parsed) return parsed;
  }
  return extractJson(repairTruncatedReceiptJson(normalizedContent));
}

function normalizeRawJsonOutput(content: string) {
  if (!content) return content;
  const dedupedKeys = new Set<string>();
  const lines = content.split("\n").map((line) => line.trimEnd());
  const rewritten: string[] = [];

  for (const line of lines) {
    const match = line.match(/^"([^"]+)":\s*/);
    if (match) {
      const key = match[1];
      if (dedupedKeys.has(key)) {
        continue;
      }
      dedupedKeys.add(key);
    }
    rewritten.push(line);
  }

  return rewritten.join("\n");
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.replace(/[^0-9.]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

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

function normalizeReceiptDate(raw: unknown, today?: string): string | null {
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
    if (today && isoDate !== today && isValidDateParts(yearNumber, dayNumber, monthNumber)) {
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
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(yearNumber)) {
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
      const mmdd = isValidDateParts(yearNumber, a, b) ? toIsoDate(yearNumber, a, b) : null;
      const ddmm = isValidDateParts(yearNumber, b, a) ? toIsoDate(yearNumber, b, a) : null;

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

function normalizeItems(items: unknown) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const entry = item as Record<string, unknown>;
      const name =
        firstString(entry.name, entry.description, entry.item, entry.label) || null;
      if (!name) return null;
      const price = toNumber(entry.price ?? entry.amount ?? entry.total ?? entry.lineTotal) ?? undefined;
      const quantity = toNumber(entry.quantity ?? entry.qty ?? entry.count) ?? undefined;
      return {
        name,
        ...(price != null ? { price } : {}),
        ...(quantity != null ? { quantity } : {}),
      };
    })
    .filter(Boolean) as Array<{ name: string; price?: number; quantity?: number }>;
}

function inferCoffeeDetected(
  explicit: unknown,
  items: Array<{ name: string; price?: number; quantity?: number }>
) {
  if (typeof explicit === "boolean") return explicit;
  if (typeof explicit === "string") {
    const normalized = explicit.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  const pattern =
    /\b(coffee|cappuccino|latte|espresso|americano|mocha|macchiato|flat white|cold brew|tea|chai)\b/i;
  return items.some((item) => pattern.test(item.name));
}

function buildPrompt(today?: string) {
  const dateContext = today
    ? `Today's date is ${today}. Receipts use many date formats (MM/DD/YY, DD/MM/YY, YYYY-MM-DD, etc.). When the date is ambiguous (e.g., both numbers ≤ 12, like 01/04/26), prefer the interpretation that matches today's date (${today}). For example, if today is 2026-04-01 and the receipt shows 01/04/26, interpret it as April 1st (2026-04-01), not January 4th.`
    : "Receipts use many date formats (MM/DD/YY, DD/MM/YY, YYYY-MM-DD, etc.). When the date is ambiguous, prefer MM/DD/YY (US format).";

  return [
    "Extract receipt data as JSON with keys: storeName, merchantAddress, transactionId, transactionIdLabel, receiptDate, receiptTime, subtotal, tax, totalAmount, paymentMethod, items, coffeeDetected, confidence, evidence, missingFields, alternateCandidates, notes.",
    `CRITICAL: Look carefully for the receipt date - it may appear near the top, bottom, or next to the time. Common formats include MM/DD/YYYY, DD/MM/YYYY, MM-DD-YY, YYYY-MM-DD, or written out like 'Mar 30, 2026'. If you see any date-like text on the receipt, extract it. ${dateContext}`,
    "Use YYYY-MM-DD for receiptDate and HH:mm for receiptTime when visible.",
    "If the date is partially visible or unclear, make your best guess and note it in the 'notes' field.",
    "items must be an array of objects with name, quantity, and price when possible.",
    "coffeeDetected should be true only when the receipt clearly shows coffee, espresso, latte, cappuccino, mocha, macchiato, flat white, cold brew, tea, or chai.",
    "confidence should be a number between 0 and 1 when possible.",
    "Return JSON only, with no markdown or commentary.",
  ].join(" ");
}

function openRouterMaxTokens(): number {
  // Receipts are tiny structured documents — most vision models comfortably
  // produce a complete JSON response in well under 1024 tokens. Default to
  // 1024 for speed; allow env override up to 16384 for heavier prompts.
  const n = Number(process.env.OPENROUTER_MAX_TOKENS);
  if (Number.isFinite(n) && n > 0) return Math.min(16384, Math.max(512, Math.floor(n)));
  return 1024;
}

/**
 * Vision + JSON via OpenRouter (primary path for Coffee Streak receipt analysis).
 */
async function requestOpenRouterReceipt(model: string, imageBase64DataUrl: string, today?: string) {
  if (!OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY not configured");
  }
  const { mimeType, data } = parseDataUrl(imageBase64DataUrl);
  const dataUrl = `data:${mimeType};base64,${data}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120000);

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        "HTTP-Referer": process.env.OPENROUTER_HTTP_REFERER || "https://adipelli.local",
        "X-Title": "Adipelli Coffee Streak Receipt",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: openRouterMaxTokens(),
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `${buildPrompt(
                  today
                )}\n\nRead this receipt image and return the JSON payload only (no markdown, no code fences).`,
              },
              {
                type: "image_url",
                image_url: { url: dataUrl },
              },
            ],
          },
        ],
      }),
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`OpenRouter request failed (${response.status}): ${body.slice(0, 800)}`);
    }

    const payload = (await response.json()) as any;
    const content =
      typeof payload?.choices?.[0]?.message?.content === "string"
        ? payload.choices[0].message.content
        : "";

    logger.debug("[ReceiptAI] OpenRouter raw response", {
      model,
      contentLength: content.length,
      contentPreview: content.substring(0, 400),
    });

    const normalizedContent = normalizeRawJsonOutput(content);
    const parsed = parseReceiptJsonWithRepair(content, normalizedContent);
    if (!parsed) {
      logger.warn("[ReceiptAI] OpenRouter JSON parse failed", {
        model,
        rawContent: content.substring(0, 1500),
      });
      throw new Error("Failed to parse JSON from OpenRouter response");
    }
    return parsed;
  } catch (e: any) {
    clearTimeout(timeoutId);
    if (e?.name === "AbortError") {
      throw new Error(`OpenRouter request timed out (model: ${model})`);
    }
    throw e;
  }
}

function normalizeConfidence(raw: unknown) {
  const numeric = toNumber(raw);
  if (numeric != null) {
    if (numeric > 1 && numeric <= 100) {
      return Math.max(0, Math.min(1, numeric / 100));
    }

    return Math.max(0, Math.min(1, numeric));
  }

  if (typeof raw === "string") {
    const normalized = raw.trim().toLowerCase();
    if (normalized === "high" || normalized === "very high") return 0.9;
    if (normalized === "medium" || normalized === "moderate") return 0.6;
    if (normalized === "low" || normalized === "uncertain") return 0.3;
  }

  return 0;
}

function mapResult(parsed: any, today?: string): AIReceiptResult {
  const items = normalizeItems(parsed?.items);
  return {
    storeName: firstString(parsed?.storeName, parsed?.merchantName, parsed?.store),
    merchantAddress: firstString(parsed?.merchantAddress, parsed?.address),
    transactionId: firstString(parsed?.transactionId, parsed?.transactionNumber, parsed?.receiptNumber),
    transactionIdLabel: firstString(parsed?.transactionIdLabel, parsed?.transactionLabel),
    receiptDate: normalizeReceiptDate(firstString(parsed?.receiptDate, parsed?.date), today),
    receiptTime: firstString(parsed?.receiptTime, parsed?.time),
    items,
    totalAmount: toNumber(parsed?.totalAmount ?? parsed?.total),
    coffeeDetected: inferCoffeeDetected(parsed?.coffeeDetected, items),
    confidence: normalizeConfidence(parsed?.confidence),
  };
}

export function normalizeTransactionId(raw: string | null | undefined) {
  if (!raw) return null;
  const normalized = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return normalized || null;
}

const emptyReceiptResult = (): AIReceiptResult => ({
  storeName: null,
  merchantAddress: null,
  transactionId: null,
  transactionIdLabel: null,
  receiptDate: null,
  receiptTime: null,
  items: [],
  totalAmount: null,
  coffeeDetected: false,
  confidence: 0,
});

export async function analyzeReceipt(
  imageBase64DataUrl: string,
  today?: string
): Promise<AIReceiptResult> {
  if (!OPENROUTER_API_KEY) {
    logger.error("[ReceiptAI] OPENROUTER_API_KEY not configured; receipt analysis disabled");
    return emptyReceiptResult();
  }

  const models = openRouterModelsToTry();
  if (!loggedResolvedModelChain) {
    loggedResolvedModelChain = true;
    logger.info("[ReceiptAI] Resolved OpenRouter model chain", { models });
  }

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    try {
      const parsed = await requestOpenRouterReceipt(model, imageBase64DataUrl, today);
      const mapped = mapResult(parsed, today);
      logger.info("[ReceiptAI] Receipt analyzed via OpenRouter", {
        model,
        attempt: i + 1,
        of: models.length,
        storeName: mapped.storeName,
        confidence: mapped.confidence,
      });
      return mapped;
    } catch (error) {
      logger.warn("[ReceiptAI] OpenRouter model failed", { model, attempt: i + 1, error });
    }
  }

  logger.error("[ReceiptAI] All OpenRouter models failed", { modelsTried: models });
  return emptyReceiptResult();
}
