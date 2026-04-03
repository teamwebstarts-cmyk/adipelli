import axios from "axios";

export type ReceiptOcrLine = { name: string; qty: number; unitPrice: number };

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

function stripCodeFences(raw: string): string {
  let t = raw.trim();
  const m = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (m) t = m[1].trim();
  return t;
}

function parseLinesFromModelText(content: string): ReceiptOcrLine[] {
  const text = stripCodeFences(content);
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) {
    throw new Error("OCR model did not return a JSON array");
  }
  const out: ReceiptOcrLine[] = [];
  for (const row of parsed) {
    if (!row || typeof row !== "object") continue;
    const name = String(row.name ?? "").trim();
    if (!name) continue;
    let qty = Number(row.qty);
    if (!Number.isFinite(qty) || qty <= 0) qty = 1;
    let unitPrice = Number(row.unitPrice ?? row.price ?? 0);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) unitPrice = 0;
    out.push({ name, qty, unitPrice });
  }
  return out;
}

/**
 * Calls OpenRouter vision model to extract receipt line items.
 * Requires OPENROUTER_API_KEY in the environment (server-side only).
 */
export async function extractReceiptLinesFromImageBase64(
  imageBase64: string,
  mimeType: string
): Promise<ReceiptOcrLine[]> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured on the server");
  }

  const model = process.env.OPENROUTER_OCR_MODEL || "nvidia/nemotron-nano-12b-v2-vl";
  const dataUrl = `data:${mimeType};base64,${imageBase64}`;

  const instructions =
    "You are a receipt OCR assistant. Read this receipt image and extract product line items only. " +
    "Return ONLY a JSON array (no markdown, no commentary). " +
    'Each element must be: {"name": string, "qty": number, "unitPrice": number}. ' +
    "unitPrice is the price per single unit (not line total). Use plain numbers only. " +
    "If quantity is missing on the receipt, use 1. " +
    "If only a line total is visible, set unitPrice to lineTotal/qty. " +
    "Exclude non-product rows such as tax totals, subtotal, balance due, tips, and payment method unless they are clearly a purchased product. " +
    "If you cannot read the receipt, return [].";

  const { data } = await axios.post(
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

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Empty response from OCR model");
  }

  try {
    return parseLinesFromModelText(content);
  } catch (e: any) {
    throw new Error(`Failed to parse OCR JSON: ${e?.message || e}`);
  }
}
