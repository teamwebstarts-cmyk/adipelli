# PayPal Payouts — sandbox testing

## What the app does

The backend uses the **PayPal REST Payouts API** (`POST /v1/payments/payouts`) with **OAuth client credentials** (`PAYPAL_CLIENT_ID` + `PAYPAL_CLIENT_SECRET`). Money is sent **from** your **business** PayPal account **to** the email the user saves in the app (must be a PayPal account).

## Error: “You live in a country that is not allowed to send this payout”

This comes **from PayPal** (HTTP 403), not from a bug in the app.

- It applies to the **sender**: the **sandbox Business account** tied to your REST app credentials.
- PayPal **does not allow Payouts from every country** for every account. Many **India (IN)** sandbox business profiles hit this when sending Payouts, even though OAuth works.

### What to do for sandbox

1. In [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/) → **Sandbox** → **Accounts**.
2. **Create** a new **Business** sandbox account in a **supported** country (commonly **United States**).
3. Under **Apps & Credentials**, create a **REST API app** while logged into that developer context (or ensure the app’s credentials belong to that business profile per PayPal’s UI).
4. Copy the **Client ID** and **Secret** into your server `.env`:
   - `PAYPAL_CLIENT_ID=...`
   - `PAYPAL_CLIENT_SECRET=...`
   - `PAYPAL_MODE=sandbox`
5. Restart the API and try a withdrawal again.

Keep a **Personal** sandbox account email as the **recipient** in the app wallet (the user’s “PayPal email” field).

### Live / production

Payouts for live accounts often require **PayPal approval** and depend on your **business country** and product. Plan compliance and PayPal onboarding separately from sandbox.

## UI expectations

- One **saved email per user** (single payout destination).
- **Disconnect** clears that email so the user can enter a different one.

## References

- [PayPal Payouts API](https://developer.paypal.com/docs/api/payments.payouts-batch/v1/)
- [Sandbox accounts](https://developer.paypal.com/tools/sandbox/)
