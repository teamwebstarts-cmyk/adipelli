/**
 * Probes OpenRouter free multimodal models with the repo receipt image.
 * Run from repo root: pnpm --filter service-backend exec ts-node scripts/test-openrouter-receipt-models.ts
 */
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

const ROOT = path.resolve(__dirname, "../../..");
const ENV_PATH = path.join(ROOT, "packages/config/.env");
const IMAGE_PATH = path.join(ROOT, "testing/receipt-comparison/image.png");

dotenv.config({ path: ENV_PATH, override: true });

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const apiKey = process.env.OPENROUTER_API_KEY || "";

async function fetchFreeImageModels(): Promise<string[]> {
  const res = await fetch("https://openrouter.ai/api/v1/models");
  const data = (await res.json()) as { data?: Array<{ id?: string; architecture?: { input_modalities?: string[] } }> };
  const list = data.data || [];
  return list
    .filter(
      (m) =>
        m.id?.includes(":free") &&
        m.architecture?.input_modalities?.includes("image")
    )
    .map((m) => m.id as string);
}

async function tryModel(model: string, dataUrl: string): Promise<{ ok: boolean; status: number; snippet: string }> {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": process.env.OPENROUTER_HTTP_REFERER || "https://adipelli.local",
      "X-Title": "Adipelli receipt model probe",
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 512,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: 'Reply with one line: JSON {"storeName":"string or null","confidence":0.5} only, describing this receipt image briefly.',
            },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
  });
  const text = await res.text();
  const snippet = text.slice(0, 500);
  return { ok: res.ok, status: res.status, snippet };
}

async function main() {
  if (!apiKey) {
    console.error("OPENROUTER_API_KEY missing; load packages/config/.env");
    process.exit(1);
  }
  if (!fs.existsSync(IMAGE_PATH)) {
    console.error("Missing image:", IMAGE_PATH);
    process.exit(1);
  }

  const buf = fs.readFileSync(IMAGE_PATH);
  const dataUrl = `data:image/png;base64,${buf.toString("base64")}`;

  const models = await fetchFreeImageModels();
  console.log("OpenRouter free + image modality:", models.length, "models\n");

  for (const model of models) {
    process.stdout.write(`${model} ... `);
    try {
      const r = await tryModel(model, dataUrl);
      const label = r.ok ? "OK" : `FAIL ${r.status}`;
      console.log(label);
      if (!r.ok) console.log("   ", r.snippet.replace(/\s+/g, " ").slice(0, 280));
      else console.log("   ", r.snippet.replace(/\s+/g, " ").slice(0, 200));
    } catch (e) {
      console.log("ERROR", e instanceof Error ? e.message : e);
    }
    await new Promise((r) => setTimeout(r, 400));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
