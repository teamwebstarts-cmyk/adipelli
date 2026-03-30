import logger from "../../utils/src/logger";

function normalizeModelName(model: string) {
  return model.trim().replace(/^models\//, "");
}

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

const GEMINI_API_KEY =
  process.env.GEMINI_API_KEY ||
  process.env.GOOGLE_AI_STUDIO_API_KEY ||
  process.env.GOOGLE_GEMINI_API_KEY ||
  "";
const PRIMARY_MODEL = normalizeModelName(
  process.env.GEMINI_MODEL || process.env.GEMINI_PRIMARY_MODEL || "gemini-2.5-flash"
);
const FALLBACK_MODEL = normalizeModelName(
  process.env.GEMINI_FALLBACK_MODEL || "gemini-2.0-flash"
);
const GEMINI_API_VERSION = process.env.GEMINI_API_VERSION || "v1beta";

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

function normalizeReceiptDate(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const value = normalizeDateToken(raw);

  const isoMatch = value.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    const yearNumber = Number(year);
    const monthNumber = Number(month);
    const dayNumber = Number(day);
    return isValidDateParts(yearNumber, monthNumber, dayNumber)
      ? toIsoDate(yearNumber, monthNumber, dayNumber)
      : null;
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
      return toIsoDate(yearNumber, b, a);
    }

    if (b > 12 && a <= 12 && isValidDateParts(yearNumber, a, b)) {
      return toIsoDate(yearNumber, a, b);
    }

    // When the model ignores the prompt and returns an ambiguous short date,
    // prefer month/day/year to match the primary market for this app.
    if (a <= 12 && b <= 12 && isValidDateParts(yearNumber, a, b)) {
      return toIsoDate(yearNumber, a, b);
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

function buildPrompt() {
  return [
    "Extract receipt data as JSON with keys: storeName, merchantAddress, transactionId, transactionIdLabel, receiptDate, receiptTime, subtotal, tax, totalAmount, paymentMethod, items, coffeeDetected, confidence, evidence, missingFields, alternateCandidates, notes.",
    "CRITICAL: Look carefully for the receipt date - it may appear near the top, bottom, or next to the time. Common formats include MM/DD/YYYY, MM-DD-YY, YYYY-MM-DD, or written out like 'Mar 30, 2026'. If you see any date-like text on the receipt, extract it.",
    "Use YYYY-MM-DD for receiptDate and HH:mm for receiptTime when visible.",
    "If the date is partially visible or unclear, make your best guess and note it in the 'notes' field.",
    "items must be an array of objects with name, quantity, and price when possible.",
    "coffeeDetected should be true only when the receipt clearly shows coffee, espresso, latte, cappuccino, mocha, macchiato, flat white, cold brew, tea, or chai.",
    "confidence should be a number between 0 and 1 when possible.",
    "Return JSON only, with no markdown or commentary.",
  ].join(" ");
}

async function requestModel(model: string, imageBase64DataUrl: string) {
  const { mimeType, data } = parseDataUrl(imageBase64DataUrl);
  const endpoint = `https://generativelanguage.googleapis.com/${GEMINI_API_VERSION}/models/${encodeURIComponent(normalizeModelName(model))}:generateContent?key=${GEMINI_API_KEY}`;
  
  // Create timeout controller to prevent infinite hangs
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
  
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildPrompt() }],
        },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: "Read this receipt image carefully and return the JSON payload only.",
              },
              {
                inline_data: {
                  mime_type: mimeType,
                  data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: 3000,
          responseMimeType: "application/json",
        },
      }),
    });
    
    clearTimeout(timeoutId);
    clearTimeout(timeoutId);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Gemini request failed (${response.status}): ${body}`);
  }

  const payload = (await response.json()) as any;
  const content =
    payload?.candidates?.[0]?.content?.parts
      ?.map((part: any) => (typeof part?.text === "string" ? part.text : ""))
      .join("") ||
    payload?.text ||
    "";
  
  // Debug: Log raw AI response for troubleshooting
  logger.debug("[ReceiptAI] Raw response from model", {
    model,
    contentLength: content.length,
    contentPreview: content.substring(0, 500),
    finishReason: payload?.candidates?.[0]?.finishReason,
  });

  const normalizedContent = normalizeRawJsonOutput(content);
  const parsed = extractJson(normalizedContent);

  if (!parsed) {
    logger.warn("[ReceiptAI] Failed to parse JSON", {
      model,
      rawContent: content.substring(0, 1000),
    });
    throw new Error("Failed to parse JSON from Gemini response");
  }

  return parsed;
  } catch (error: any) {
    clearTimeout(timeoutId);
    
    // Handle timeout specifically
    if (error.name === 'AbortError') {
      logger.error("[ReceiptAI] Request timeout", { model, timeout: '30s' });
      throw new Error(`Gemini API request timed out after 30 seconds (model: ${model})`);
    }
    
    throw error;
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

function mapResult(parsed: any): AIReceiptResult {
  const items = normalizeItems(parsed?.items);
  return {
    storeName: firstString(parsed?.storeName, parsed?.merchantName, parsed?.store),
    merchantAddress: firstString(parsed?.merchantAddress, parsed?.address),
    transactionId: firstString(parsed?.transactionId, parsed?.transactionNumber, parsed?.receiptNumber),
    transactionIdLabel: firstString(parsed?.transactionIdLabel, parsed?.transactionLabel),
    receiptDate: normalizeReceiptDate(firstString(parsed?.receiptDate, parsed?.date)),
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

export async function analyzeReceipt(
  imageBase64DataUrl: string
): Promise<AIReceiptResult> {
  if (!GEMINI_API_KEY) {
    logger.error("[ReceiptAI] GEMINI_API_KEY not configured");
    return {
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
    };
  }

  const modelsToTry = [PRIMARY_MODEL, FALLBACK_MODEL].filter(Boolean);

  for (const model of modelsToTry) {
    try {
      const parsed = await requestModel(model, imageBase64DataUrl);
      const mapped = mapResult(parsed);
      logger.info("[ReceiptAI] Receipt analyzed successfully", {
        model,
        storeName: mapped.storeName,
        confidence: mapped.confidence,
      });
      return mapped;
    } catch (error) {
      logger.warn("[ReceiptAI] Model failed", { model, error });
    }
  }

  return {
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
  };
}
