/**
 * Smoke-test Mistral Large 3 via direct API.
 * Run: pnpm --filter service-backend test:mistral
 */
import dotenv from "dotenv";
import path from "path";

const ROOT = path.resolve(__dirname, "../../..");
dotenv.config({ path: path.join(ROOT, "packages/config/.env"), override: true });

const apiKey = process.env.MISTRAL_API_KEY || "";
const baseUrl = (process.env.MISTRAL_BASE_URL || "https://api.mistral.ai/v1").replace(/\/$/, "");
const model = process.env.MISTRAL_MODEL || "mistral-large-latest";

async function main() {
  if (!apiKey) {
    console.error("MISTRAL_API_KEY missing; set it in packages/config/.env");
    process.exit(1);
  }

  const url = `${baseUrl}/chat/completions`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 32,
      messages: [{ role: "user", content: "Reply with exactly: Mistral OK" }],
    }),
  });

  const body = await res.text();
  if (!res.ok) {
    console.error(`FAIL ${res.status} ${res.statusText}`);
    console.error(body.slice(0, 500));
    process.exit(1);
  }

  const data = JSON.parse(body) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  const reply = data.choices?.[0]?.message?.content?.trim() ?? "";
  console.log("OK", { model: data.model ?? model, reply });
  if (reply !== "Mistral OK") {
    console.warn("Unexpected reply (API still responded):", reply);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
