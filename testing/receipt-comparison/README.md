# Receipt Comparison Testing

This folder is for side-by-side testing of the same receipt image through two different extraction paths:

1. AI-first extraction using OpenRouter (vision chat)
2. OCR extraction using OCR.space

The goal is to compare:

- store name accuracy
- transaction ID accuracy
- receipt date accuracy
- total amount accuracy
- coffee item detection
- output stability

## Files

- `ai-receipt-extract.js` - sends the image to OpenRouter and expects structured JSON back
- `ocr-receipt-extract.js` - sends the image to OCR.space and derives a structured summary from the raw text

## What To Prepare

Put one receipt image anywhere on disk. Use the same file for both scripts.

## Environment Variables

For AI:

- `OPENROUTER_API_KEY` - required
- `OPENROUTER_RECEIPT_AI_MODELS` or `OPENROUTER_RECEIPT_AI_MODEL` - required for backend scans (this script uses `--model` or `OPENROUTER_RECEIPT_AI_MODEL` only for the single call)
- `--model` CLI flag overrides the env model for one-off tests

For OCR:

- `OCRSPACE_API_KEY` - optional for the free tier or your own key
- `OCRSPACE_LANGUAGE` - optional, defaults to `eng`

## Run Commands

From the repo root:

```bash
OPENROUTER_API_KEY=your_key_here node testing/receipt-comparison/ai-receipt-extract.js --image path/to/receipt.jpg > ai-output.json
node testing/receipt-comparison/ocr-receipt-extract.js --image path/to/receipt.jpg > ocr-output.json
```

## How To Compare

Open both JSON files and check:

- Did both extract the same transaction ID?
- Did both identify the same store?
- Did both read the same date?
- Did both detect coffee correctly?
- Which output was cleaner and required fewer corrections?

## Interpretation Guide

- If AI is correct more often but occasionally hallucinates, keep AI plus strict backend validation.
- If OCR is more stable on transaction IDs but weaker on messy photos, use OCR as fallback and benchmark.
- If both are weak on your real receipts, the problem is likely image quality or receipt variety, not model choice alone.

## Notes

- The AI script does not trust its own response. It only extracts JSON for comparison.
- The OCR script is deliberately lightweight and uses the raw text as a baseline.
- For production Coffee Streak logic, the backend must still validate duplicates, partner store match, and date rules.