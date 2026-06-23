import logger from "../../utils/src/logger";

/**
 * Maps PayPal API errors to clearer text for the app (and logs).
 * Common sandbox issue: sender country not allowed to send Payouts (e.g. some business accounts).
 */
export function formatPayPalPayoutUserMessage(raw: string): string {
  const t = raw.trim();
  if (
    /country.*not allowed.*payout/i.test(t) ||
    /not allowed to send this payout/i.test(t)
  ) {
    return (
      "PayPal cannot send this payout from your linked business account: the sender country is not allowed to use Payouts (or Payouts is not enabled for that region). " +
      "For sandbox testing, create a U.S. (or other supported) sandbox Business account in the Developer Dashboard, create a new REST app, and put those Client ID/Secret in your server .env. " +
      "See docs/PAYPAL_PAYOUTS_SANDBOX.md in the repo."
    );
  }
  return t.startsWith("PayPal ") ? t : `PayPal payout failed: ${t}`;
}

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
const PAYPAL_MODE = (process.env.PAYPAL_MODE || "sandbox").toLowerCase();

function getBaseUrl(): string {
  return PAYPAL_MODE === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}

let cachedToken: { token: string; expiresAt: number } | null = null;

export function isPayPalConfigured(): boolean {
  return Boolean(PAYPAL_CLIENT_ID && PAYPAL_CLIENT_SECRET);
}

/**
 * OAuth2 client credentials (required for Payouts API).
 */
export async function getPayPalAccessToken(): Promise<string> {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    throw new Error("PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET must be set");
  }
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token;
  }

  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString("base64");
  const res = await fetch(`${getBaseUrl()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  const text = await res.text();
  if (!res.ok) {
    logger.error("[paypal] OAuth token request failed", { status: res.status, body: text.slice(0, 500) });
    throw new Error(`PayPal OAuth failed: ${res.status}`);
  }

  const data = JSON.parse(text) as { access_token: string; expires_in?: number };
  const expiresIn = data.expires_in ?? 32_400;
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + expiresIn * 1000,
  };
  return cachedToken.token;
}

export type CreatePayPalPayoutParams = {
  amount: number;
  currency: string;
  receiverEmail: string;
  /** Usually withdrawal Mongo _id — must be unique per payout item */
  senderItemId: string;
  withdrawalId: string;
};

/**
 * Single-item batch payout (Payouts API). Requires Payouts enabled on the PayPal business account.
 */
export async function createPayPalPayout(
  params: CreatePayPalPayoutParams
): Promise<{ payoutBatchId: string; batchStatus: string }> {
  const token = await getPayPalAccessToken();
  const value = params.amount.toFixed(2);
  const senderBatchId = `wd_${params.withdrawalId}_${Date.now()}`.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 50);

  const body = {
    sender_batch_header: {
      sender_batch_id: senderBatchId,
      email_subject: "You have a payout from Adipelli",
      email_message: "You have received a wallet withdrawal payout.",
    },
    items: [
      {
        recipient_type: "EMAIL",
        amount: { value, currency: params.currency || "USD" },
        receiver: params.receiverEmail,
        note: "Wallet withdrawal",
        sender_item_id: params.senderItemId,
      },
    ],
  };

  const res = await fetch(`${getBaseUrl()}/v1/payments/payouts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    /* ignore */
  }

  if (!res.ok) {
    const details = json.details as Array<{ issue?: string; description?: string }> | undefined;
    const detailLine =
      Array.isArray(details) && details.length > 0
        ? details.map((d) => d.description || d.issue).filter(Boolean).join(" — ")
        : "";
    const msg =
      (json.message as string) ||
      detailLine ||
      text.slice(0, 500) ||
      res.statusText;
    logger.error("[paypal] Payout request failed", { status: res.status, message: msg, body: text.slice(0, 800) });
    throw new Error(formatPayPalPayoutUserMessage(msg));
  }

  const batchHeader = json.batch_header as { payout_batch_id?: string; batch_status?: string } | undefined;
  const payoutBatchId = batchHeader?.payout_batch_id ?? "";
  const batchStatus = batchHeader?.batch_status ?? "UNKNOWN";

  if (!payoutBatchId) {
    logger.error("[paypal] Unexpected payout response", { json });
    throw new Error("PayPal payout response missing batch id");
  }

  return { payoutBatchId, batchStatus };
}

type PayPalWebhookHeaders = {
  authAlgo?: string;
  certUrl?: string;
  transmissionId?: string;
  transmissionSig?: string;
  transmissionTime?: string;
};

/**
 * Verify PayPal webhook signature via REST API. Fail closed when credentials
 * or PAYPAL_WEBHOOK_ID are missing, or when PayPal rejects the signature.
 */
export async function verifyPayPalWebhookSignature(
  headers: PayPalWebhookHeaders,
  webhookEvent: Record<string, unknown>
): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!isPayPalConfigured() || !webhookId) {
    return false;
  }
  const { authAlgo, certUrl, transmissionId, transmissionSig, transmissionTime } = headers;
  if (!authAlgo || !certUrl || !transmissionId || !transmissionSig || !transmissionTime) {
    return false;
  }

  const token = await getPayPalAccessToken();
  const res = await fetch(`${getBaseUrl()}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      auth_algo: authAlgo,
      cert_url: certUrl,
      transmission_id: transmissionId,
      transmission_sig: transmissionSig,
      transmission_time: transmissionTime,
      webhook_id: webhookId,
      webhook_event: webhookEvent,
    }),
  });

  const text = await res.text();
  if (!res.ok) {
    logger.warn("[paypal] Webhook signature verification HTTP error", {
      status: res.status,
      body: text.slice(0, 300),
    });
    return false;
  }

  try {
    const data = JSON.parse(text) as { verification_status?: string };
    return data.verification_status === "SUCCESS";
  } catch {
    return false;
  }
}
