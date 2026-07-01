import { resolveOpenRouterReceiptModels } from "./openRouterReceiptModels";

const models = resolveOpenRouterReceiptModels();
const primary = models[0] || "";
const ok =
  models.length >= 1 &&
  !primary.toLowerCase().includes("reasoning") &&
  (primary.includes("gemma-4") || primary.includes("12b-v2-vl"));

if (!ok) {
  console.error("openRouterReceiptModels self-check FAILED", { models });
  process.exit(1);
}
console.log("openRouterReceiptModels self-check OK", { models });
