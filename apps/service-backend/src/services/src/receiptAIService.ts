import logger from '../../utils/src/logger';

// ---- Types ----
export interface AIReceiptResponse {
  storeName: string | null;
  merchantAddress: string | null;
  transactionId: string | null;
  transactionIdLabel: string | null;
  receiptDate: string | null;
  receiptTime: string | null;
  subtotal: number | null;
  tax: number | null;
  totalAmount: number | null;
  paymentMethod: string | null;
  items: Array<{ name: string; quantity: number | null; price: number | null }>;
  loyaltyProgram: string | null;
  coffeeDetected: string | null;
  confidence: number;
  evidence: string[];
  missingFields: string[];
  alternateCandidates: Array<{ label: string; value: string; reason: string }>;
  notes: string | null;
}

export interface ReceiptAIResult {
  success: boolean;
  parsed: AIReceiptResponse | null;
  raw: string;
  model: string;
  error?: string;
}

// ---- System prompt (same as tested in testing/receipt-comparison/) ----
const SYSTEM_PROMPT = `You are a receipt analysis engine for Coffee Streak validation. Read the receipt image carefully and return ONLY valid JSON. Try hard to extract every visible field and do not miss details, but keep the JSON concise enough to complete in one response. Required keys: storeName, merchantAddress, transactionId, transactionIdLabel, receiptDate, receiptTime, subtotal, tax, totalAmount, paymentMethod, items, loyaltyProgram, coffeeDetected, confidence, evidence, missingFields, alternateCandidates, notes. items must be an array of objects with name, quantity, and price when possible. alternateCandidates must be an array of at most 3 objects with label, value, and reason. evidence must be an array of at most 5 short strings explaining which visible text supported each key field. If a field is uncertain, set it to null and explain why in notes or missingFields. Do not invent values. For transactionId selection, use this priority: 1) a clearly labeled receipt/bill/transaction number near the top header, 2) a clearly labeled transaction/bill/receipt number anywhere before the item list, 3) the strongest receipt identifier that is not a card, loyalty, auth, trace, store, or tax number. Do not use invoice, trace, auth, card, loyalty, or store reference numbers as transactionId unless they are the only clearly labeled receipt identifier. If multiple possible IDs exist, pick the best candidate for transactionId and put the others in alternateCandidates. Do not wrap the JSON in markdown.`;

const USER_PROMPT = `Read this receipt image and return a detailed, strict JSON object for receipt validation. Check the top header first, then the body, then the footer. Prioritize the top receipt number over invoice or loyalty numbers. Verify the transactionId before answering.`;

// ---- Known non-transaction ID labels to filter ----
const NON_TXN_LABELS = ['loyalty', 'card', 'auth', 'trace', 'table', 'order', 'token', 'ref'];

// ---- Helpers ----
function extractJson(text: string): any | null {
  if (!text) return null;
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  const payload = fenced ? fenced[1] : text;
  const start = payload.indexOf('{');
  const end = payload.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  const jsonText = payload.slice(start, end + 1);
  try {
    return JSON.parse(jsonText);
  } catch {
    return null;
  }
}

function normalizeRawJsonOutput(content: string): string {
  if (!content) return content;
  const dedupedKeys = new Set<string>();
  const lines = content.split('\n').map((line) => line.trimEnd());
  const rewritten: string[] = [];
  for (const line of lines) {
    const match = line.match(/^"([^"]+)":\s*/);
    if (match) {
      const key = match[1];
      if (dedupedKeys.has(key)) continue;
      dedupedKeys.add(key);
    }
    rewritten.push(line);
  }
  return rewritten.join('\n');
}

export function normalizeTransactionId(raw: string | null): string | null {
  if (!raw) return null;
  return raw.toUpperCase().replace(/[\s\-\/\.]/g, '').trim() || null;
}

function isNonTxnLabel(label: string | null): boolean {
  if (!label) return false;
  const lower = label.toLowerCase();
  return NON_TXN_LABELS.some(bad => lower.includes(bad));
}

// ---- Core Service ----
export async function analyzeReceipt(imageBuffer: Buffer, mimeType: string): Promise<ReceiptAIResult> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const primaryModel = process.env.OPENROUTER_PRIMARY_MODEL || 'nvidia/nemotron-nano-12b-v2-vl';
  const fallbackModel = process.env.OPENROUTER_FALLBACK_MODEL || primaryModel;
  const siteUrl = process.env.OPENROUTER_SITE_URL || 'http://localhost';
  const appName = process.env.OPENROUTER_APP_NAME || 'adipelli-coffee-streak';

  if (!apiKey) {
    logger.error('[ReceiptAI] Missing OPENROUTER_API_KEY');
    return { success: false, parsed: null, raw: '', model: primaryModel, error: 'Missing API key' };
  }

  const dataUrl = `data:${mimeType};base64,${imageBuffer.toString('base64')}`;
  const imageSizeKB = Math.round(imageBuffer.length / 1024);
  logger.info(`[ReceiptAI] Starting analysis — image ${imageSizeKB}KB, type=${mimeType}`);

  // Try primary model, then fallback
  for (const model of [primaryModel, fallbackModel]) {
    try {
      const startMs = Date.now();
      const result = await callOpenRouter(model, dataUrl, apiKey, siteUrl, appName);
      const elapsed = Date.now() - startMs;
      if (result.success) {
        logger.info(`[ReceiptAI] Success — model=${model}, store="${result.parsed?.storeName}", txnId="${result.parsed?.transactionId}", confidence=${result.parsed?.confidence}, elapsed=${elapsed}ms`);
        return result;
      }
      logger.warn(`[ReceiptAI] Model ${model} returned non-success after ${elapsed}ms, trying next...`);
    } catch (err: any) {
      logger.error(`[ReceiptAI] Model ${model} threw: ${err.message}`);
    }
  }

  logger.error('[ReceiptAI] All models failed for receipt analysis');
  return { success: false, parsed: null, raw: '', model: fallbackModel, error: 'All models failed' };
}

async function callOpenRouter(
  model: string,
  dataUrl: string,
  apiKey: string,
  siteUrl: string,
  appName: string
): Promise<ReceiptAIResult> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': siteUrl,
      'X-OpenRouter-Title': appName,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: USER_PROMPT },
            { type: 'image_url', image_url: { url: dataUrl, detail: 'original' } },
          ],
        },
      ],
      temperature: 0,
      max_tokens: 2048,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter ${model} failed (${response.status}): ${errorText}`);
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content ?? '';
  const normalized = normalizeRawJsonOutput(content);
  const parsed = extractJson(normalized) as AIReceiptResponse | null;

  if (!parsed) {
    return { success: false, parsed: null, raw: normalized, model, error: 'Failed to parse JSON from AI response' };
  }

  // Hallucination guard: if transactionIdLabel is a known non-txn label, swap with first alternate
  if (isNonTxnLabel(parsed.transactionIdLabel) && parsed.alternateCandidates?.length > 0) {
    const alt = parsed.alternateCandidates[0];
    logger.info(`[ReceiptAI] Swapping hallucinated txnId (label="${parsed.transactionIdLabel}") with alternate: ${alt.value}`);
    parsed.alternateCandidates.unshift({
      label: parsed.transactionIdLabel || 'original',
      value: parsed.transactionId || '',
      reason: 'Discarded: non-transaction label',
    });
    parsed.transactionId = alt.value;
    parsed.transactionIdLabel = alt.label;
    parsed.alternateCandidates.splice(1, 1); // Remove promoted candidate
  }

  return { success: true, parsed, raw: normalized, model };
}
