# Stripe Withdrawal Testing Guide

## 🎯 Quick Summary

Your Stripe integration is **fully implemented**. Here's what you need to test it:

### What's Implemented:
| Component | Status | Location |
|-----------|--------|----------|
| Stripe SDK | ✅ Done | `apps/service-backend/package.json` |
| Connect Account Creation | ✅ Done | `walletService.ts` → `createStripeConnectAccount()` |
| Account Status Check | ✅ Done | `walletService.ts` → `getStripeAccountStatus()` |
| Withdrawal Processing | ✅ Done | `walletService.ts` → `processStripeWithdrawal()` |
| Webhook Handler | ✅ Done | `walletService.ts` → `handleStripeWebhook()` |
| API Endpoints | ✅ Done | `/wallet/stripe/create-account`, `/wallet/stripe/account-status`, `/wallet/stripe/webhook` |
| Frontend UI | ✅ Done | `apps/find/screens/Wallet/index.tsx` - Payout Account section |

---

## 🔑 Step 1: Get Your Stripe Keys

### API keys

Copy **Test mode** keys from **Developers → API keys** (`sk_test_...`, `pk_test_...`). Do not commit real keys into git.

### Get Webhook Secret (Follow These Steps):

1. **Go to Stripe Dashboard**: https://dashboard.stripe.com/test/webhooks
2. **Click "Add endpoint"**
3. **For local testing**, you have two options:

#### Option A: Use Stripe CLI (Recommended for Local Testing)

**Install (Windows — winget):**
```powershell
winget install Stripe.StripeCli
```

After install, **`stripe` may be “not recognized”** in the **same** PowerShell window until PATH reloads. Do **one** of:

- **Close and reopen** the terminal (or Cursor), then run `stripe version`, or  
- Run once: `.\scripts\stripe-refresh-path.ps1` (from repo root), or  
- Paste:  
  `$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")`

**Login & listen:**
```powershell
stripe login
stripe listen --forward-to http://localhost:8000/api/v1/wallet/stripe/webhook
```

**Or use the helper** (refreshes PATH + same forward URL):
```powershell
cd c:\path\to\adipelli
.\scripts\stripe-listen.ps1
```
This will output something like:
```
Your webhook signing secret is whsec_xxxxxxxxxxxxxxxxxxxxx
```
**Copy this `whsec_...` value** - that's your STRIPE_WEBHOOK_SECRET!

#### Option B: Use ngrok for public URL
```bash
# Install ngrok
npm install -g ngrok

# Start your backend server first
cd apps/service-backend
pnpm dev

# In another terminal, create tunnel
ngrok http 8000

# You'll get a URL like: https://abc123.ngrok-free.app (ngrok v3 domains vary)
# Use this in Stripe: https://YOUR-SUBDOMAIN.ngrok-free.app/api/v1/wallet/stripe/webhook
```

#### Option B2: Stripe Dashboard (Workbench) + ngrok — **signing secret for `STRIPE_WEBHOOK_SECRET`**

Use this when you want a **persistent endpoint** in the Dashboard (not only Stripe CLI).

1. **Start backend** on port `8000` (`pnpm dev` in `apps/service-backend`).
2. **Start ngrok** (same port): `ngrok http 8000` → copy the **HTTPS** URL (e.g. `https://abcd-12-34-56-78.ngrok-free.app`).
3. In Stripe Dashboard: stay in **Test mode / Sandbox** → **Workbench** → **Webhooks** tab → **+ Add destination** (or **Add endpoint** in older UI).
4. **Endpoint URL** (exact path your app exposes):

   `https://<YOUR-NGROK-HOST>/api/v1/wallet/stripe/webhook`

   Example: `https://abcd-12-34-56-78.ngrok-free.app/api/v1/wallet/stripe/webhook`

5. **Select events** — the backend handles only these (add them explicitly or use “Select events”):

   | Event | Purpose |
   |-------|--------|
   | `account.updated` | Connect onboarding / KYC status |
   | `transfer.created` | Withdrawal transfer tracking |
   | `transfer.updated` | Transfer status changes |
   | `transfer.reversed` | Transfer failed / reversed |
   | `payout.paid` | Payout completed |
   | `payout.failed` | Payout failed |

   (You can also subscribe to a wider set; unhandled types are ignored with a log.)

6. **Save** the endpoint.
7. Open the **endpoint details** → **Signing secret** → **Reveal** → copy the value starting with `whsec_`.
8. Set **`STRIPE_WEBHOOK_SECRET=whsec_...`** in `packages/config/.env` and **restart** the backend.

**Notes:**

- **ngrok URL changes** each free session unless you use a **reserved domain** — when it changes, update the endpoint URL in Stripe or you will get delivery failures.
- **Localhost** cannot be used as the Dashboard webhook URL; the tunnel **is** your public URL.
- Alternative: **“Test with a local listener”** in the Dashboard uses **Stripe CLI** (`stripe listen`) — the `whsec_` from the CLI output goes in `.env` instead (no ngrok).

---

## 📝 Step 2: Configure Environment Variables

Update your `.env` file (or `fake.env` for development):

```env
# Stripe Configuration (use Test mode keys from Dashboard → Developers → API keys)
STRIPE_SECRET_KEY=sk_test_xxxxxxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxx

# Client URL (where user returns after Stripe onboarding)
CLIENT_URL=http://localhost:3000
# Or for mobile app deep linking: yourapp://
```

### What is CLIENT_URL?
- This is where Stripe redirects users AFTER they complete onboarding
- For web: `http://localhost:3000` or your website URL
- For mobile app: You can use a deep link like `adipelli://wallet`
- For testing: `http://localhost:3000` works fine

---

## 🧪 Step 3: Test the Complete Flow

### Start Your Servers:
```bash
# Terminal 1: Backend
cd apps/service-backend
pnpm dev

# Terminal 2: Stripe CLI (for webhooks)
stripe listen --forward-to localhost:8000/api/v1/wallet/stripe/webhook

# Terminal 3: Find App
cd apps/find
pnpm start
```

### Test Flow in App:

#### 1. Go to Wallet Screen
- Open the Find app
- Navigate to Wallet (from Referral → View Earnings, or directly)

#### 2. Set Up Payout Account
- You should see a "Payout Account" section
- Tap "Set Up Payouts"
- This opens Stripe's onboarding page in browser

#### 3. Complete Stripe Onboarding
- Fill in test data (Stripe provides test values)
- For test mode, use these values:
  - **Name**: Any name
  - **Email**: Any email
  - **Phone**: 000-000-0000
  - **SSN (last 4)**: 0000
  - **Bank Account**: 
    - Routing: 110000000
    - Account: 000123456789
  - **Address**: Any US address

#### 4. Return to App
- After completing onboarding, return to the app
- Pull to refresh the Wallet screen
- Payout Account should now show "Active" ✅

#### 5. Test Withdrawal
- Ensure you have wallet balance (from referral rewards)
- Tap "Withdraw"
- Enter amount
- Confirm withdrawal
- Check Stripe Dashboard for the transfer

---

## 🔍 Step 4: Verify in Stripe Dashboard

### Check Connect Accounts:
1. Go to: https://dashboard.stripe.com/test/connect/accounts
2. You should see the created Express account

### Check Transfers:
1. Go to: https://dashboard.stripe.com/test/balance/overview
2. See outgoing transfers to connected accounts

### Check Webhook Events:
1. Go to: https://dashboard.stripe.com/test/webhooks
2. Click on your endpoint
3. See all events received

---

## 🐛 Troubleshooting

### "Webhook not configured" Error
- Make sure `STRIPE_WEBHOOK_SECRET` is set in your .env
- Make sure it starts with `whsec_`

### "Stripe client not initialized" Error
- Make sure `STRIPE_SECRET_KEY` is set in your .env
- Restart the backend server after changing .env

### Onboarding URL doesn't open
- Check if `expo-linking` is installed in the Find app
- Try opening the URL manually from logs

### Withdrawal fails
- User must complete Stripe onboarding first
- Check if `payoutsEnabled` is true in account status
- Check backend logs for detailed error

### Money not appearing
- In test mode, transfers are simulated
- Check Stripe Dashboard for transfer status
- Webhooks update withdrawal status automatically

---

## 📊 API Endpoints Reference

### Create Stripe Connect Account
```bash
POST /api/v1/wallet/stripe/create-account
Authorization: Bearer <token>

Response:
{
  "success": true,
  "accountId": "acct_xxxxx",
  "onboardingUrl": "https://connect.stripe.com/..."
}
```

### Get Account Status
```bash
GET /api/v1/wallet/stripe/account-status
Authorization: Bearer <token>

Response:
{
  "hasAccount": true,
  "accountId": "acct_xxxxx",
  "isVerified": true,
  "payoutsEnabled": true,
  "requiresAction": false
}
```

### Request Withdrawal (existing endpoint, now uses Stripe)
```bash
POST /api/v1/wallet/withdraw
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 20.00
}

Response:
{
  "success": true,
  "message": "Withdrawal initiated successfully",
  "withdrawalId": "wd_xxxxx",
  "amount": 20.00,
  "estimatedArrival": "1-2 business days"
}
```

---

## ✅ Checklist Before Testing

- [ ] Backend server running (`pnpm dev` in service-backend)
- [ ] Stripe CLI forwarding webhooks (or ngrok tunnel)
- [ ] `.env` has all 3 Stripe variables set
- [ ] Find app running and connected to backend
- [ ] User has wallet balance to withdraw

---

## 🎉 You're Ready!

The Stripe integration is complete. Follow the testing steps above to verify the withdrawal flow works end-to-end.

**Test Mode Note**: In Stripe test mode, real money is never transferred. All transactions are simulated for testing purposes.
