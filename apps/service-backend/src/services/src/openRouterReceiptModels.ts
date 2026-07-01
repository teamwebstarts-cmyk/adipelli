/**
 * Shared OpenRouter vision model chain for receipt OCR (Rewards + Coffee Streak).
 *
 * ponytail: reasoning-only models return prose, not JSON — demoted to last.
 * Text-only models (Ultra, GPT-OSS) cannot accept image_url → OpenRouter 404.
 */

import logger from "../../utils/src/logger";

const DEFAULT_PRIMARY = "google/gemma-4-31b-it:free";
const DEFAULT_FALLBACK = "nvidia/nemotron-nano-12b-v2-vl:free";

/** Max models to try per scan (primary → fallbacks). */
const MAX_RECEIPT_MODELS = 4;

/** OpenRouter free models that do not accept image input (receipt OCR will 404). */
const TEXT_ONLY_MODEL_IDS = new Set([
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "openai/gpt-oss-120b:free",
  "openai/gpt-oss-20b:free",
]);

let loggedSkippedTextOnly = false;

function isTextOnlyReceiptModel(modelId: string): boolean {
  return TEXT_ONLY_MODEL_IDS.has(modelId.trim());
}

/** Models that cannot reliably return receipt JSON (reasoning / chain-of-thought). */
function isReasoningOnlyModel(modelId: string): boolean {
  const id = modelId.toLowerCase();
  return id.includes("reasoning") || id.includes("-reason-");
}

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

/** Vision-capable models first; reasoning models demoted to last resort. */
function prioritizeVisionModels(models: string[]): string[] {
  const deduped = dedupeModelOrder(models);
  const vision = deduped.filter((m) => !isReasoningOnlyModel(m));
  const reasoning = deduped.filter((m) => isReasoningOnlyModel(m));
  return [...vision, ...reasoning];
}

/** Drop text-only models; receipt scan sends image_url and those endpoints return 404. */
function filterImageCapableModels(models: string[]): string[] {
  const skipped: string[] = [];
  const out: string[] = [];
  for (const m of models) {
    const id = m.trim();
    if (!id) continue;
    if (isTextOnlyReceiptModel(id)) {
      skipped.push(id);
      continue;
    }
    out.push(id);
  }
  if (skipped.length && !loggedSkippedTextOnly) {
    loggedSkippedTextOnly = true;
    logger.warn("[ReceiptOCR] Skipping text-only models (cannot read receipt images)", {
      skipped,
      hint: "Use image-capable models e.g. nemotron-nano-12b-v2-vl, gemma-4-31b-it",
    });
  }
  return out;
}

function normalizeReceiptModelChain(models: string[]): string[] {
  const capable = filterImageCapableModels(prioritizeVisionModels(models));
  if (!capable.length) {
    return [DEFAULT_PRIMARY, DEFAULT_FALLBACK].slice(0, MAX_RECEIPT_MODELS);
  }
  return capable.slice(0, MAX_RECEIPT_MODELS);
}

/** Models to try for receipt vision (primary, then fallbacks in order). */
export function resolveOpenRouterReceiptModels(): string[] {
  const chain = process.env.OPENROUTER_RECEIPT_AI_MODELS?.trim();
  if (chain) {
    return normalizeReceiptModelChain(chain.split(","));
  }

  const primary = process.env.OPENROUTER_RECEIPT_AI_MODEL?.trim() || "";
  const fallbackSingle = process.env.OPENROUTER_RECEIPT_AI_FALLBACK_MODEL?.trim() || "";
  const ocrOnly = process.env.OPENROUTER_OCR_MODEL?.trim() || "";

  if (ocrOnly && fallbackSingle) {
    return normalizeReceiptModelChain([ocrOnly, fallbackSingle, DEFAULT_PRIMARY]);
  }
  if (ocrOnly) {
    return normalizeReceiptModelChain([ocrOnly, DEFAULT_FALLBACK]);
  }
  if (primary && fallbackSingle) {
    return normalizeReceiptModelChain([primary, fallbackSingle]);
  }
  if (primary) {
    return normalizeReceiptModelChain([primary, DEFAULT_FALLBACK]);
  }

  return normalizeReceiptModelChain([DEFAULT_PRIMARY, DEFAULT_FALLBACK]);
}
