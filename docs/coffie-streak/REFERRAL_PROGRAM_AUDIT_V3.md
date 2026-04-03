# Referral Program Implementation Audit - FIND App (V3 - USA Market)
## With Withdrawal & Multi-Claim Support

**Project:** Adipelli - FIND App (USA Market)  
**Date:** April 2026  
**Document Type:** Implementation Audit

---

## 🔑 KEY CHANGES

1. ✅ **Withdrawal Feature** - Users can withdraw to US bank account
2. ✅ **Payment Gateway** - Stripe Connect (USA best)
3. ✅ **Plaid** - Bank account linking (USA)
4. ✅ **Multi-Claim** - One referral link can be claimed by multiple users
5. ✅ **Claim Tracking** - Show how many claimed the link

---

## 1. Complete Process Flow

### Rewards in USD ($20 per referral)

```
┌────────────────────────────────────────────────────────────────────────────┐
│                           USER A (REFERRER)                                │
└────────────────────────────────────────────────────────────────────────────┘

1. Opens FIND App → Profile → Referral Section
2. Sees unique referral code: FINDjohn123
3. Clicks "Share Invite" 
4. Native share sheet opens (WhatsApp, SMS, etc.)
5. Shares link: https://findapp.in/ref/FINDjohn123

     ↓ Link shared to Multiple Friends (User B1, B2, B3...)

User B1: Clicks link → Signs up → Scans receipt → Gets $20 + User A gets $20
User B2: Clicks link → Signs up → Scans receipt → Gets $20 + User A gets $20  
User B3: Clicks link → Signs up → Scans receipt → Gets $20 + User A gets $20
   ↓
User A gets $20 × (number of successful referrals)

┌────────────────────────────────────────────────────────────────────────────┐
│                     USER A WALLET (After 4 referrals)                     │
└────────────────────────────────────────────────────────────────────────────┘

Balance: $80 (earned from 4 friends)
   │
   ├── Can withdraw to US bank account (via Stripe)!
   └── Can use for future purchases
```

---

## 2. Withdrawal Feature - USA Payment Gateway

### 2.1 Why Payment Gateway?

To allow users to withdraw earnings to their US bank account:

| Component | Purpose |
|-----------|---------|
| **Stripe Connect** | Process bank transfers (ACH, Instant) |
| **Plaid** | Connect & verify US bank accounts |
| **KYC** | Verify user identity for compliance |

### 2.2 Payment Gateway Options (USA)

| Gateway | Pros | Cons | Cost |
|---------|------|------|------|
| **Stripe Connect** | Best for marketplaces, excellent API, bank transfers | Slightly complex setup | 1.5% + $0.25 per payout |
| **PayPal Payouts** | Widely recognized, easy integration | Limited to PayPal users | 2% + $0.25 per payout |
| **Plaid** | Bank account linking (not payouts) | Needs separate payout solution | Free for linking |
| **Dwolla** | Good for ACH transfers | Less popular | $0.25 per transfer |
| **Tipalti** | Built for mass payouts | Enterprise focused | Custom pricing |

### 2.3 Recommended: Stripe Connect + Plaid

**Best combination for USA:**

1. **Plaid** - For bank account linking/verification
2. **Stripe Connect** - For actual money transfers

**Why:**
- Plaid: Free to connect bank accounts
- Stripe: Best payout rates (ACH = $0.25-0.50, Instant = 1.5%)
- Combined: Complete solution

### 2.4 Stripe Connect Setup

```
1. Create Stripe Account (stripe.com)
2. Enable "Connect" feature in dashboard
3. Create API keys
4. Set up webhook for payout status
5. Integrate Plaid for bank linking
```

### 2.5 Withdrawal Flow

```
User Requests Withdrawal
        │
        ▼
┌─────────────────────────────┐
│ 1. Validate Request         │
│    - Balance >= $2         │
│    - Daily limit <= $100   │
│    - Bank account linked   │
└─────────────────────────────┘
        │
        ▼
┌─────────────────────────────┐
│ 2. Process via Stripe       │
│    Connect                  │
│    - Initiate payout (ACH) │
│    - Transfer to bank      │
└─────────────────────────────┘
        │
        ▼
┌─────────────────────────────┐
│ 3. Update Wallet            │
│    - Deduct amount          │
│    - Create transaction     │
│    - Update balance         │
└─────────────────────────────┘
        │
        ▼
┌─────────────────────────────┐
│ 4. Send Notification        │
│    "$10 withdrawn to        │
│     your bank account"     │
└─────────────────────────────┘
        │
        ▼
┌─────────────────────────────┐
│ 5. Stripe Webhook           │
│    - Update status          │
│    - Handle failures        │
└─────────────────────────────┘
```

### 2.6 Bank Account Linking (Plaid)

```
User clicks "Link Bank Account"
        │
        ▼
┌─────────────────────────────┐
│ 1. Open Plaid Link          │
│    - Modal appears          │
│    - User selects bank      │
│    - User logs in           │
└─────────────────────────────┘
        │
        ▼
┌─────────────────────────────┐
│ 2. Plaid Returns            │
│    - Access token           │
│    - Account info           │
│    - Account number (masked)│
└─────────────────────────────┘
        │
        ▼
┌─────────────────────────────┐
│ 3. Verify Account           │
│    - Verify account exists │
│    - Get routing number     │
└─────────────────────────────┘
        │
        ▼
┌─────────────────────────────┐
│ 4. Save for Payouts        │
│    - Store access token    │
│    - Ready for Stripe      │
└─────────────────────────────┘
```

---

## 3. Multi-Claim Referral System

### 3.1 How It Works

**One referral link = ANY number of users can claim it!**

```
User A shares: https://findapp.in/ref/FINDjohn123

     │
     ├──→ Friend B1 claims → Signs up + Scans → Both get $20
     │
     ├──→ Friend B2 claims → Signs up + Scans → Both get $20
     │
     ├──→ Friend B3 claims → Signs up + Scans → Both get $20
     │
     └──→ Friend B4 claims → Signs up + Scans → Both get $20

Result: User A gets $80 (4 successful referrals)
```

### 3.2 Claim Tracking

| Metric | Description |
|--------|-------------|
| **Total Claims** | How many people clicked the link |
| **Sign Ups** | How many created accounts |
| **Successful Referrals** | How many completed first scan |
| **Conversion Rate** | Sign ups / Total clicks |
| **Successful Rate** | Scans / Sign ups |

### 3.3 Analytics Display (USD)

```
┌─────────────────────────────────────────┐
│         Referral Stats (User A)         │
├─────────────────────────────────────────┤
│                                         │
│  Total Earned: $80                      │
│                                         │
│  ┌─────────┬─────────┬─────────────┐    │
│  │ Claims  │ Signups │ Successful  │    │
│  ├─────────┼─────────┼─────────────┤    │
│  │   15   │   12    │     4       │    │
│  └─────────┴─────────┴─────────────┘    │
│   (clicked)  (registered) (scanned)       │
│                                         │
│  Conversion: 80%                         │
│  Success Rate: 33%                       │
│                                         │
└─────────────────────────────────────────┘
```

---

## 4. Database Schema

### 4.1 Referral Collection

```javascript
{
  _id: ObjectId,
  referrerId: ObjectId,
  referredUserId: ObjectId,
  referralCode: String,
  
  // Multi-claim tracking
  linkClicks: Number,
  uniqueSignUps: Number,
  
  status: Enum ['PENDING', 'SIGNED_UP', 'SCAN_COMPLETED', 'REWARD_CREDITED', 'FAILED'],
  
  rewardAmount: Number,  // $20
  rewardCreditedAt: Date,
  
  source: String,
  deviceFingerprint: String,
  triggeringScanId: ObjectId,
  createdAt: Date,
  updatedAt: Date
}
```

### 4.2 User Model Updates

```javascript
{
  // Referral
  referralCode: String,
  referralCount: Number,
  totalReferralEarnings: Number,
  
  // Withdrawal (USA)
  bankAccount: {
    plaidAccessToken: String,  // Encrypted
    mask: String,              // ****1234
    name: String,             // Bank name
    accountHolderName: String,
    isVerified: Boolean
  },
  kycStatus: Enum ['none', 'pending', 'verified', 'rejected'],
  walletId: ObjectId
}
```

### 4.3 Wallet Collection

```javascript
{
  userId: ObjectId,
  
  // USD Balance
  balance: Number,
  totalEarned: Number,
  totalSpent: Number,
  totalWithdrawn: Number,
  
  // Limits (USD)
  minWithdrawalAmount: Number,   // $2
  maxWithdrawalAmount: Number,  // $100
  dailyWithdrawalLimit: Number, // $50
  
  // Withdrawal queue
  pendingWithdrawals: [{
    amount: Number,
    status: Enum ['pending', 'processing', 'completed', 'failed'],
    stripePayoutId: String,
    createdAt: Date,
    processedAt: Date
  }],
  
  createdAt: Date,
  updatedAt: Date
}
```

---

## 5. API Endpoints

### 5.1 Referral APIs

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/referral/generate` | POST | Get/create referral code |
| `/api/referral/stats` | GET | Get stats + claim tracking |
| `/api/referral/track` | POST | Track new signup |
| `/api/referral/my-referrals` | GET | List of referrals |

### 5.2 Wallet APIs

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/wallet/balance` | GET | Get balance |
| `/api/wallet/transactions` | GET | Transaction history |
| `/api/wallet/link-bank` | POST | Link bank (Plaid) |
| `/api/wallet/verify-bank` | POST | Verify bank |
| `/api/wallet/withdraw` | POST | Request withdrawal |
| `/api/wallet/withdraw/history` | GET | Withdrawal history |

---

## 6. Withdrawal Implementation

### 6.1 Stripe Payout Code

```javascript
// Backend - Initiate Payout via Stripe Connect
const initiateWithdrawal = async (userId, amount) => {
  const user = await getUserWithBank(userId);
  
  // Create Stripe payout
  const payout = await stripe.payouts.create({
    amount: Math.round(amount * 100),  // Convert to cents
    currency: 'usd',
    destination: user.stripeAccountId,  // Connected account
    description: 'Wallet withdrawal',
    source_type: 'bank_account',
  });
  
  return payout;
};
```

### 6.2 Plaid Link Integration

```javascript
// Frontend - Link Bank Account
const linkBankAccount = async () => {
  // 1. Get link token from backend
  const response = await fetch('/api/wallet/create-link-token');
  const { link_token } = await response.json();
  
  // 2. Open Plaid Link
  const handler = Plaid.create({
    token: link_token,
    onSuccess: async (public_token, metadata) => {
      // 3. Exchange public token for access token
      await fetch('/api/wallet/exchange-token', {
        method: 'POST',
        body: JSON.stringify({ public_token })
      });
    }
  });
  
  handler.open();
};
```

---

## 7. Implementation Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Database models
- [ ] API endpoints for referral
- [ ] Basic wallet display

### Phase 2: Core Referral (Week 3)
- [ ] Share referral link
- [ ] Track signups
- [ ] Process rewards after scan

### Phase 3: Wallet (Week 4)
- [ ] Display balance
- [ ] Transaction history

### Phase 4: Withdrawal (Week 5-6)
- [ ] Plaid integration (bank linking)
- [ ] Stripe Connect (payouts)
- [ ] Withdrawal flow

### Phase 5: Analytics (Week 7)
- [ ] Claim tracking
- [ ] Admin dashboard

---

## 8. Environment Variables

```env
# Stripe
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx

# Plaid
PLAID_CLIENT_ID=xxxxx
PLAID_SECRET=xxxxx
PLAID_ENV=sandbox

# Withdrawal Limits (USD)
MIN_WITHDRAWAL=2
MAX_WITHDRAWAL=100
DAILY_WITHDRAWAL_LIMIT=50

# Rewards (USD)
REFERRAL_REWARD_AMOUNT=20
WELCOME_BONUS_AMOUNT=20
```

---

## 9. Summary

| Feature | Status |
|---------|--------|
| Share referral link | ✅ |
| Multi-claim (one link, many users) | ✅ |
| Claim tracking | ✅ |
| Reward after scan ($20) | ✅ |
| Wallet balance (USD) | ✅ |
| Bank account linking (Plaid) | ✅ |
| Withdrawal to bank (Stripe) | ✅ |
| Payment Gateway (USA) | ✅ |

**Money Flow:**

```
User A refers 4 friends
         │
         ▼
Each friend scans receipt
         │
         ▼
User A: +$80 to wallet
User B: +$20 (welcome bonus)
         │
         ▼
User A can:
- Use $80 for purchases
- Withdraw $80 to US bank account ✓
```

---

**Document Version:** V3 (USA Market)  
**Date:** April 2026  
**For:** Adipelli - FIND App (USA)