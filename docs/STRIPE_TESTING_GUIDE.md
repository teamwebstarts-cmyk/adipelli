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

### Your API Keys (Already provided):
```
Secret Key: sk_test_51TI4sLHkaNRtjI3NaHlhwe0XP5rVyibXdtLsqj6sSCrj7cf3g8qDabXBpDXULQhcddVhNVypOhPua2gdOm5Rs4Wv00QfGFYhgY
Publishable Key: pk_test_51TI4sLHkaNRtjI3N9U4a0062Nwa3t1JqPFqSSNs9dMfaCKBu27yAJqisZAwq6foBUspbh1lRq1wFlzV6ZNapbvyL004066uXgx
```

### Get Webhook Secret (Follow These Steps):

1. **Go to Stripe Dashboard**: https://dashboard.stripe.com/test/webhooks
2. **Click "Add endpoint"**
3. **For local testing**, you have two options:

#### Option A: Use Stripe CLI (Recommended for Local Testing)
```bash
# Install Stripe CLI (Windows)
scoop install stripe

# Or download from: https://stripe.com/docs/stripe-cli

# Login to Stripe
stripe login

# Forward webhooks to your local server
stripe listen --forward-to localhost:8000/api/v1/wallet/stripe/webhook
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

# You'll get a URL like: https://abc123.ngrok.io
# Use this in Stripe: https://abc123.ngrok.io/api/v1/wallet/stripe/webhook
```

---

## 📝 Step 2: Configure Environment Variables

Update your `.env` file (or `fake.env` for development):

```env
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_51TI4sLHkaNRtjI3NaHlhwe0XP5rVyibXdtLsqj6sSCrj7cf3g8qDabXBpDXULQhcddVhNVypOhPua2gdOm5Rs4Wv00QfGFYhgY
STRIPE_PUBLISHABLE_KEY=pk_test_51TI4sLHkaNRtjI3N9U4a0062Nwa3t1JqPFqSSNs9dMfaCKBu27yAJqisZAwq6foBUspbh1lRq1wFlzV6ZNapbvyL004066uXgx
STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET_HERE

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
