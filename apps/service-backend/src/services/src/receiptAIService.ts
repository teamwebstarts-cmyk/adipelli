import logger from "../../utils/src/logger";

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";
const PRIMARY_MODEL =
  process.env.OPENROUTER_PRIMARY_MODEL || "nvidia/nemotron-nano-12b-v2-vl";
const FALLBACK_MODEL = process.env.OPENROUTER_FALLBACK_MODEL || "";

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
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  const payload = fenced ? fenced[1] : text;
  const start = payload.indexOf("{");
  const end = payload.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(payload.slice(start, end + 1));
  } catch {
    return null;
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

function normalizeItems(items: unknown) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const entry = item as Record<string, unknown>;
      const name =
        typeof entry.name === "string" && entry.name.trim() ? entry.name.trim() : null;
      if (!name) return null;
      const price = toNumber(entry.price) ?? undefined;
      const quantity = toNumber(entry.quantity) ?? undefined;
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
  const pattern =
    /\b(coffee|cappuccino|latte|espresso|americano|mocha|macchiato|flat white|cold brew|tea|chai)\b/i;
  return items.some((item) => pattern.test(item.name));
}

function buildPrompt() {
  return [
    "You are a receipt analysis engine for Coffee Streak validation.",
    "Return ONLY valid JSON and do not wrap it in markdown.",
    "Required keys: storeName, merchantAddress, transactionId, transactionIdLabel, receiptDate, receiptTime, totalAmount, items, coffeeDetected, confidence.",
    "items must be an array of objects with name, quantity, and price when possible.",
    "Use YYYY-MM-DD for receiptDate and HH:mm for receiptTime when visible.",
    "If a field is uncertain, set it to null instead of inventing it.",
    "For coffeeDetected: true if any item contains coffee, cappuccino, latte, espresso, americano, mocha, macchiato, flat white, cold brew, tea, or chai.",
    "For transactionId, prefer a clearly labeled receipt, bill, transaction, or order number and do not use card, auth, trace, loyalty, or store reference numbers unless no better receipt identifier exists.",
  ].join(" ");
}

async function requestModel(model: string, imageBase64DataUrl: string) {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost",
      "X-Title": process.env.OPENROUTER_APP_NAME || "adipelli-coffee-streak",
      "X-OpenRouter-Title":
        process.env.OPENROUTER_APP_NAME || "adipelli-coffee-streak",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content: buildPrompt(),
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Read this receipt image carefully and return the JSON payload only.",
            },
            {
              type: "image_url",
              image_url: {
                url: imageBase64DataUrl,
                detail: "original",
              },
            },
          ],
        },
      ],
      temperature: 0,
      max_tokens: 1500,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenRouter request failed (${response.status}): ${body}`);
  }

  const payload = (await response.json()) as any;
  const content = payload?.choices?.[0]?.message?.content ?? "";
  const normalizedContent = normalizeRawJsonOutput(content);
  const parsed = extractJson(normalizedContent);

  if (!parsed) {
    throw new Error("Failed to parse JSON from OpenRouter response");
  }

  return parsed;
}

function mapResult(parsed: any): AIReceiptResult {
  const items = normalizeItems(parsed?.items);
  return {
    storeName:
      typeof parsed?.storeName === "string" && parsed.storeName.trim()
        ? parsed.storeName.trim()
        : null,
    merchantAddress:
      typeof parsed?.merchantAddress === "string" && parsed.merchantAddress.trim()
        ? parsed.merchantAddress.trim()
        : null,
    transactionId:
      typeof parsed?.transactionId === "string" && parsed.transactionId.trim()
        ? parsed.transactionId.trim()
        : null,
    transactionIdLabel:
      typeof parsed?.transactionIdLabel === "string" && parsed.transactionIdLabel.trim()
        ? parsed.transactionIdLabel.trim()
        : null,
    receiptDate:
      typeof parsed?.receiptDate === "string" && parsed.receiptDate.trim()
        ? parsed.receiptDate.trim()
        : null,
    receiptTime:
      typeof parsed?.receiptTime === "string" && parsed.receiptTime.trim()
        ? parsed.receiptTime.trim()
        : null,
    items,
    totalAmount: toNumber(parsed?.totalAmount),
    coffeeDetected: inferCoffeeDetected(parsed?.coffeeDetected, items),
    confidence:
      typeof parsed?.confidence === "number" && Number.isFinite(parsed.confidence)
        ? parsed.confidence
        : 0,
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
  if (!OPENROUTER_API_KEY) {
    logger.error("[ReceiptAI] OPENROUTER_API_KEY not configured");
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
