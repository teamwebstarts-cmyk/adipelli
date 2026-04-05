# Receipt Scanning — AI Vision Approach

**Feature:** Coffee Streak Reward
**Decision:** AI Vision Model via OpenRouter (NOT OCR)
**Tested Model:** `nvidia/nemotron-nano-12b-v2-vl`
**Provider:** OpenRouter (`https://openrouter.ai/api/v1`)
**Last Updated:** 2026-03-27

---

## 1. Why AI Vision Instead of OCR

Traditional OCR converts an image to raw text, then requires a custom parser to find fields like
transaction ID, store name, and items. This creates two failure points: the OCR read itself, and
the parser logic.

An AI Vision Model (VLM — Vision Language Model) replaces both steps with one call. You send the
receipt image and a structured prompt. The model reads the image, reasons about the content, and
returns a complete JSON object directly. No regex. No custom parser. No brittle field-detection logic.

**What the test proved** (run against a real Mobil gas station receipt):
- Correctly identified store name: `"MOBIL"`
- Correctly extracted transaction ID: `"PREPAY CR #05"` with label `"PREPAY CR"`
- Correctly parsed date: `"2026-03-20"`, time: `"12:27:40 AM"`
- Correctly detected no coffee items: `coffeeDetected: null`
- Returned alternate candidates (`Invoice #: 923234`) so backend can use as fallback
- Confidence: `0.95`
- All in a single API call

---

## 2. Architecture

```
FIND App (Customer)
  │
  │  1. Customer photographs receipt
  │  2. expo-image-manipulator: compress + auto-rotate
  │  3. Convert to base64 data URL
  │  4. POST multipart to backend
  │
  ▼
Service Backend — ReceiptAIService
  │
  │  5. Upload raw image to GCS (audit trail)
  │  6. Build base64 data URL from image buffer
  │  7. POST to OpenRouter API with system prompt + image
  │  8. Receive structured JSON response
  │  9. Parse + validate JSON fields
  │ 10. Run business validation:
  │       - txnId + storeId + receiptDate unique? → duplicate check
  │       - Store is a streak partner?
  │       - Receipt date is today?
  │       - coffeeDetected is not null?
  │ 11. Award or reject streak day
  │ 12. Return result to FIND app
  ▼
MongoDB — ReceiptScan record saved
```

---

## 3. OpenRouter Integration

### 3.1 What Is OpenRouter

OpenRouter is an API gateway that routes requests to hundreds of AI models through a single
`/chat/completions` endpoint — the same interface as OpenAI. This means:

- One API key, one endpoint, many models
- Swap models without changing code (just change the `model` field)
- Cost comparison across models in one place
- Fallback to a different model if the primary is unavailable

**Endpoint:** `https://openrouter.ai/api/v1/chat/completions`
**Auth:** `Authorization: Bearer <OPENROUTER_API_KEY>`

### 3.2 How the Image Is Sent

The receipt image is sent as a **base64 data URL** inside the message content:

```typescript
{
  role: "user",
  content: [
    { type: "text", text: "Read this receipt and return JSON..." },
    {
      type: "image_url",
      image_url: {
        url: "data:image/jpeg;base64,<base64string>",
        detail: "original"   // full resolution — important for small receipt text
      }
    }
  ]
}
```

### 3.3 System Prompt (Production Version)

The system prompt is the most critical part — it defines what fields are extracted, how the model
prioritizes them, and what format to return. Based on the tested implementation:

```
You are a receipt analysis engine for Coffee Streak validation.
Read the receipt image carefully and return ONLY valid JSON.

Required keys:
  storeName, merchantAddress, transactionId, transactionIdLabel,
  receiptDate, receiptTime, subtotal, tax, totalAmount, paymentMethod,
  items, loyaltyProgram, coffeeDetected, confidence, evidence,
  missingFields, alternateCandidates, notes

Rules:
- items: array of { name, quantity, price }
- alternateCandidates: array of at most 3 { label, value, reason }
- evidence: array of at most 5 short strings citing visible text
- If a field is uncertain, set to null and explain in notes/missingFields
- Do NOT invent values

Transaction ID priority:
  1. Clearly labeled receipt/bill/transaction number near top header
  2. Clearly labeled transaction/bill/receipt number before item list
  3. Strongest receipt identifier that is NOT a card, loyalty, auth,
     trace, store, or tax number
  Do not use invoice, trace, auth, card, loyalty, or store reference
  numbers as transactionId unless they are the only identifier.
  Put other candidates in alternateCandidates.

coffeeDetected: string name of the coffee item found, or null if none.
confidence: float 0.0–1.0 for overall extraction reliability.
Do not wrap the JSON in markdown.
```

### 3.4 Request Parameters

```typescript
{
  model: "nvidia/nemotron-nano-12b-v2-vl",  // or configured model
  temperature: 0,                             // deterministic output — critical
  max_tokens: 2048,
  messages: [systemMessage, userMessage]
}
```

**Why temperature: 0** — Receipt parsing must be deterministic. Temperature > 0 introduces
randomness that can cause the same receipt to return different transaction IDs on different calls.

---

## 4. AI Response Schema

The model returns this JSON structure (validated against actual test output):

```typescript
interface AIReceiptResponse {
  storeName: string | null;            // "MOBIL", "Blue Tokai Coffee"
  merchantAddress: string | null;      // Full address from receipt header
  transactionId: string | null;        // Primary deduplication key
  transactionIdLabel: string | null;   // Label used: "Bill No", "TXN#", "PREPAY CR"
  receiptDate: string | null;          // "YYYY-MM-DD" format
  receiptTime: string | null;          // "HH:MM:SS AM/PM"
  subtotal: number | null;
  tax: number | null;
  totalAmount: number | null;
  paymentMethod: string | null;        // "PREPAID CARD", "CASH", "UPI"
  items: Array<{
    name: string;
    quantity: number | null;
    price: number | null;
  }>;
  loyaltyProgram: string | null;       // "EM Rewards" — do NOT use as txnId
  coffeeDetected: string | null;       // Item name if coffee found, null if not
  confidence: number;                  // 0.0–1.0
  evidence: string[];                  // What the model saw to support each field
  missingFields: string[];             // Fields it could not extract
  alternateCandidates: Array<{
    label: string;
    value: string;
    reason: string;
  }>;
  notes: string | null;                // Free-text explanation of uncertainties
}
```

---

## 5. Model Options on OpenRouter

OpenRouter gives access to many vision models. These are the most relevant for receipt scanning:

| Model | ID on OpenRouter | Quality | Cost per 1K tokens | Notes |
|-------|-----------------|---------|-------------------|-------|
| **nvidia/nemotron-nano-12b-v2-vl** | `nvidia/nemotron-nano-12b-v2-vl` | ⭐⭐⭐⭐ | Very low | **Tested — works well** |
| **Google Gemini 2.0 Flash** | `google/gemini-2.0-flash-001` | ⭐⭐⭐⭐⭐ | Low | Excellent vision, fast |
| **Google Gemini 2.5 Flash** | `google/gemini-2.5-flash-preview` | ⭐⭐⭐⭐⭐ | Low-Medium | Best for dense text like receipts |
| **GPT-4o mini** | `openai/gpt-4o-mini` | ⭐⭐⭐⭐ | Low | Reliable, good JSON compliance |
| **GPT-4o** | `openai/gpt-4o` | ⭐⭐⭐⭐⭐ | Medium-High | Highest accuracy, higher cost |
| **Claude 3.5 Haiku** | `anthropic/claude-3.5-haiku` | ⭐⭐⭐⭐⭐ | Low | Strong instruction following |
| **Llama 3.2 Vision** | `meta-llama/llama-3.2-11b-vision-instruct` | ⭐⭐⭐ | Free tier | Open source, lower accuracy |

### Recommended Production Setup

**Primary model:** `google/gemini-2.0-flash-001`
- Fast, low cost, excellent at reading dense printed text
- Strong multilingual support (Hindi, Arabic, Latin scripts)
- Reliable JSON output compliance

**Fallback model:** `nvidia/nemotron-nano-12b-v2-vl`
- Already tested and proven
- Very low cost
- Use if primary fails or quota exceeded

**Env variable approach:**
```
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_PRIMARY_MODEL=google/gemini-2.0-flash-001
OPENROUTER_FALLBACK_MODEL=nvidia/nemotron-nano-12b-v2-vl
```

---

## 6. Backend Service Design

### 6.1 ReceiptAIService (`service-backend/src/services/receiptAIService.ts`)

Responsibilities:
1. Accept image buffer from upload
2. Build base64 data URL
3. POST to OpenRouter with system prompt
4. Parse + normalize response JSON
5. Return `AIReceiptResponse` or throw on failure

```typescript
// Sketch (not production code — for planning reference only)
class ReceiptAIService {
  async extract(imageBuffer: Buffer, mimeType: string): Promise<AIReceiptResponse>
  private buildDataUrl(buffer: Buffer, mimeType: string): string
  private parseResponse(content: string): AIReceiptResponse
  private normalizeJson(raw: string): string   // dedup keys (from test implementation)
}
```

### 6.2 StreakService (`service-backend/src/services/streakService.ts`)

After AI extraction, runs all business validation:

```
VALIDATION CHAIN (order matters):
  1. User already scanned today?          → ALREADY_SCANNED_TODAY
  2. receiptDate is today?                → DATE_MISMATCH
  3. storeName matches a partner store?  → STORE_NOT_PARTNER
  4. (txnId + storeId + date) in DB?      → DUPLICATE_RECEIPT
  5. coffeeDetected is not null?          → COFFEE_NOT_FOUND
  6. confidence >= threshold (0.6)?       → LOW_CONFIDENCE → flag for review
  All pass → award streak day
```

### 6.3 Fallback When AI Fails

```
AI Call Attempt 1 (primary model)
  │
  ├── Success → validate → proceed
  │
  └── Failure (API error / timeout / malformed JSON)
        │
        ▼
AI Call Attempt 2 (fallback model)
  │
  ├── Success → validate → proceed
  │
  └── Failure again
        │
        ▼
  Return error to user:
  "Receipt processing is temporarily unavailable. Try again in a few minutes."
  Queue scan for retry (store imageUrl in DB, retry in 5 min via cron)
```

### 6.4 Hallucination Guard

The AI might occasionally invent a transaction ID that does not exist. This is mitigated by:

1. **Multiple field cross-check** — even if txnId is hallucinated, the store name, date, and coffee
   item must ALL also match. It is extremely unlikely all four are hallucinated consistently
2. **Confidence threshold** — if confidence < 0.6, flag for manual review regardless
3. **`alternateCandidates` cross-check** — if the primary txnId looks like a loyalty/card number
   (numeric, 10–16 digits, matches `loyaltyProgram` field), prefer the first alternate candidate
4. **Receipt number format validation** — very short txnIds (1–3 chars) are suspicious — flag them
5. **Duplicate index catches reuse** — even if someone submits the same receipt twice, the DB
   index blocks the second attempt regardless of what the AI extracted

---

## 7. Privacy & Data Handling

| Concern | Solution |
|---------|---------|
| Receipt image stored permanently | GCS auto-delete lifecycle policy — 30 days |
| Receipt contains card number (last 4) | AI does not return card fields; backend never exposes raw image to frontend |
| Raw AI response logged | Only save extracted fields in DB — not the full AI response text |
| User requests account deletion | Delete all ReceiptScan records + GCS image URLs |
| OpenRouter data privacy | Check OpenRouter's data retention policy — consider `X-OpenRouter-No-Training: true` header |

---

## 8. Cost Estimate

At 500 daily active streak users, each scanning once per day:

| Model | Tokens per scan (est.) | Cost per scan | Monthly (15K scans) |
|-------|----------------------|---------------|---------------------|
| nvidia/nemotron-nano-12b-v2-vl | ~1,500 | ~$0.0003 | ~$4.50 |
| google/gemini-2.0-flash-001 | ~1,500 | ~$0.001 | ~$15 |
| openai/gpt-4o-mini | ~1,500 | ~$0.002 | ~$30 |
| openai/gpt-4o | ~1,500 | ~$0.015 | ~$225 |

**Recommendation:** Start with `nvidia/nemotron-nano-12b-v2-vl` (proven, near-zero cost).
Upgrade to `gemini-2.0-flash` if accuracy issues arise on real partner store receipts.

---

## 9. In-App UX (FIND App)

**Before photo:**
```
"Scan your coffee receipt"
─────────────────────────────────
 Tips for a clean scan:
 ✓ Flat surface, dark background
 ✓ Full receipt visible (no folds)
 ✓ Good lighting, no harsh shadows
 ✓ Hold steady — avoid blur
─────────────────────────────────
[ Open Camera ]   [ Upload Photo ]
```

**After photo — processing:**
```
[ Receipt Preview ]
  Analysing receipt...   ← spinner
  This takes a few seconds
```

**Success confirmation:**
```
✓ Receipt validated
  Store:   Blue Tokai Coffee
  Item:    Cappuccino
  Date:    Today
  Ref:     TXN-00042

  Day 4 of 7 — keep going!
[ Continue ]
```

**Failure — specific message per reason:**
```
ALREADY_SCANNED_TODAY:
  "You already scanned a receipt today.
   Come back tomorrow to continue your streak!"

DUPLICATE_RECEIPT:
  "This receipt has already been used.
   Each receipt can only be scanned once."

STORE_NOT_PARTNER:
  "This store isn't part of the Coffee Streak program yet.
   [Find partner stores near me →]"

DATE_MISMATCH:
  "This receipt is from a different day.
   Only today's receipts count toward your streak."

COFFEE_NOT_FOUND:
  "We couldn't find a coffee item on this receipt.
   Make sure the receipt shows your coffee purchase."

LOW_CONFIDENCE / pending_review:
  "Your receipt is under review.
   We'll notify you within a few hours.  ☕"
```

---

## 10. Image Pre-Processing (Client Side — FIND App)

Applied before sending to backend using `expo-image-manipulator`:

```
Raw photo from camera
  │
  ├── Auto-rotate using EXIF orientation  (expo-image-manipulator)
  ├── Resize: max 1600px longest side      (reduces payload size)
  ├── Compress: JPEG quality 80%           (reduces cost / upload time)
  └── Convert to base64                    (for multipart POST)
```

This runs on-device — no server round-trip for pre-processing. Keeps backend simple.

---

## 11. New Environment Variables

```bash
# Add to apps/service-backend .env
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_PRIMARY_MODEL=nvidia/nemotron-nano-12b-v2-vl
OPENROUTER_FALLBACK_MODEL=nvidia/nemotron-nano-12b-v2-vl
OPENROUTER_SITE_URL=https://your-domain.com
OPENROUTER_APP_NAME=adipelli-coffee-streak

# Streak validation thresholds
STREAK_AI_CONFIDENCE_THRESHOLD=0.60
STREAK_MAX_DAYS=7
STREAK_REWARD_EXPIRY_DAYS=7
```

No Google Cloud Vision API key needed. No Mindee key. No Tesseract.

---

*Document: Receipt Scanning — AI Vision Approach*
*Project: Adipelli — Coffee Streak Reward*
*Replaces: All previous OCR-based documentation*
*Last Updated: 2026-03-27*
