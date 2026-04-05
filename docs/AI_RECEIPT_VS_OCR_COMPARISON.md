# AI Receipt Reading vs OCR for Coffee Streak

**Feature:** Coffee Streak Reward
**Purpose:** Decide whether the receipt-reading layer should use AI-first image understanding or classic OCR-first extraction
**Status:** Recommendation document for MVP planning
**Last Updated:** 2026-03-27

## Executive Summary

For this app, the best short-term choice is **AI-first for extraction, with OCR kept as a benchmark and fallback path**.

That means:

1. The user takes a photo of the receipt.
2. An AI model reads the image and returns structured JSON.
3. The backend still validates the important business rules: store match, transaction ID, receipt date, coffee item, duplicate detection, and streak state.
4. OCR stays available as a comparison baseline so we can measure accuracy and decide later whether to switch.

This is the best tradeoff for the current stage because the app is still early, the user volume is not huge, and the main pain point is implementation complexity rather than infrastructure cost. The risk is that AI can hallucinate or vary between receipts, so the AI output must never be accepted blindly.

## Decision

**Recommended MVP path:** AI-first receipt extraction + deterministic backend validation.

**Do not do this:** Treat the AI response as final truth without server-side checks.

**Keep this in the architecture:** OCR benchmark scripts and a future migration path to OCR/Document AI when scale or audit requirements increase.

## Why AI Can Be Better Right Now

AI is a better fit when the goal is to reduce glue code and ship faster.

### Strengths

- One model can detect the store name, transaction number, date, total, and coffee line item in one pass.
- You get a natural path to a single JSON response instead of multiple parsing stages.
- Prompting is easier to iterate on than maintaining a large set of OCR regexes and text cleanup rules.
- AI can handle noisy, angled, partially cropped, or visually inconsistent receipts better than basic OCR in many real-world cases.
- The same AI layer can later be reused for other image-based tasks in the app.

### Weaknesses

- AI can invent fields when the image is unclear.
- Output can drift across models and model versions.
- For transaction validation, a small parsing mistake can cause a false reward or false rejection.
- AI is weaker than specialized OCR on tiny text, long dense receipts, and repeated edge cases.

## Why OCR Still Matters

OCR is still the safest extraction path when you care about repeatability and auditability.

### Strengths

- OCR is deterministic and easier to reason about.
- It is more stable for text-heavy receipts and transaction IDs.
- It is easier to explain in a fraud review or support case.
- It is easier to benchmark because the output is text, not model interpretation.

### Weaknesses

- OCR often needs extra parsing logic after raw text extraction.
- Receipt formatting varies a lot across stores and countries.
- It usually takes more code to convert raw text into a reliable business object.
- OCR by itself does not understand the image context as well as a multimodal model.

## Best Fit for This App

The Coffee Streak feature does not need perfect semantic understanding of receipts. It needs a reliable answer to a narrower set of questions:

- What store was this from?
- Is there a valid transaction ID?
- Is the receipt date today?
- Does the receipt include coffee?
- Has this receipt already been used?

Because the problem is narrow, AI works well as long as we force it into a strict schema and validate the result in the backend.

That makes the best current design:

**Photo -> AI extraction -> backend validation -> streak decision**

and not:

**Photo -> AI extraction -> accept blindly**

## Recommended Architecture

### 1. AI extraction layer

Use OpenRouter with a multimodal model to return JSON like:

- storeName
- transactionId
- receiptDate
- totalAmount
- items
- coffeeDetected
- confidence
- notes

### 2. Deterministic validation layer

Validate on the server:

- transaction ID normalization
- store partner match
- receipt date equals today in the user/store timezone
- coffee keyword or category match
- duplicate scan prevention
- streak progression rules

### 3. Comparison and logging layer

Store the AI result and the OCR result for the same receipt during testing so you can compare:

- field accuracy
- false positives
- false negatives
- parsing time
- confidence quality

## Risk Analysis

### AI risks

- Hallucinated transaction IDs.
- Wrong store name when the logo is more visible than the text.
- Misread dates on low-quality images.
- Inconsistent outputs across models.
- Prompt injection from receipt text is possible if you allow raw text to influence later tool calls.

### OCR risks

- More parsing code.
- Higher engineering overhead.
- Harder to support many receipt layouts.
- More brittle if the receipt is blurry or stylized.

### Shared risks

- Bad photos from users.
- Cropped receipts.
- Multiple languages.
- Fraud attempts.
- Need for human review on ambiguous scans.

## Do’s

- Do force the AI to emit a strict JSON schema.
- Do keep backend validation authoritative.
- Do store confidence and raw model output for debugging.
- Do test the same receipt through both AI and OCR.
- Do add a manual review path for low-confidence or conflicting results.
- Do keep OCR code as a benchmark so you can switch later.

## Don’ts

- Don’t trust the AI response without validation.
- Don’t let the AI decide streak completion alone.
- Don’t delete the OCR path entirely before comparing real receipts.
- Don’t mix UI logic and receipt verification logic.
- Don’t assume one model will stay stable forever.

## Priority Order

1. Build the AI extractor.
2. Keep deterministic backend validation.
3. Run AI and OCR against the same receipts.
4. Measure accuracy on your real store receipts.
5. Decide whether to keep AI-only, hybrid, or OCR-first for production.

## Recommendation For Your Current Stage

If the app is still early and the user base is not large, I recommend **AI-first + validation**.

Why:

- It lowers implementation complexity.
- It reduces the amount of parsing code you need now.
- It is easier to iterate while the product is still changing.
- It gives you a cleaner developer experience.

What to keep in mind:

- The backend must stay strict.
- You should still keep OCR as a comparison and fallback tool.
- If scan volume grows or the receipts become too diverse, migrate to OCR or Document AI later.

## Future Migration Path

The cleanest long-term path is:

1. MVP: AI-first extraction.
2. Benchmark: compare AI vs OCR on real receipts.
3. Hybrid: AI primary, OCR fallback for low-confidence scans.
4. Scale: move the most reliable route into the production pipeline.

That lets you optimize for speed now without losing the option to harden the system later.

## Testing Plan

Use the same receipt image with both scripts in the testing folder:

- AI script: OpenRouter multimodal model -> JSON output
- OCR script: OCR.space -> raw text plus parsed fields

Then compare:

- extracted transaction ID
- store name
- receipt date
- coffee item detection
- total amount
- confidence / failure mode

## Bottom Line

For this app, **AI is a practical MVP choice**, but **OCR is still the safer long-term extraction baseline**.

The best plan is not to replace OCR forever right now. The best plan is to use AI first, validate it strictly, and keep OCR as your benchmark so you can make a data-based switch later.