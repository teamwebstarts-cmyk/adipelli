# Referral Program - Complete Process Explanation
## FIND App (Adipelli - USA Market)

---

## 🎯 Overview

The referral program allows existing users to invite friends to join FIND App. When a friend signs up using the referral code AND scans their first receipt, BOTH users receive **$20 USD** in their wallet.

**Key Points:**
- ✅ Users CAN withdraw money to US bank account (Stripe)
- ✅ Money can be used for purchases OR withdrawn
- ✅ One referral link can be claimed by MULTIPLE users
- ✅ Reward only credited AFTER first receipt scan

---

## 💰 Currency & Rewards (USD)

| User Type | Reward | When |
|-----------|--------|------|
| **Referrer** | $20 | When friend completes first scan |
| **Referred** | $20 | After first scan (welcome bonus) |

---

## 🔄 Complete Flow - Step by Step

### STEP 1: User Shares Referral Code

```
User A (Existing User)
        │
        ▼
┌─────────────────────────────────┐
│  Opens FIND App → Profile       │
│                                 │
│  See "Referral" section         │
│  Shows: FINDjohn123            │
│                                 │
│  Click "Share Invite"          │
└─────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────┐
│  Native Share Sheet Opens      │
│  (WhatsApp, SMS, etc.)         │
│                                 │
│  Message:                      │
│  "Join FIND App! Use my        │
│   referral: FINDjohn123        │
│   https://findapp.in/ref/      │
│   FINDjohn123"                │
└─────────────────────────────────┘
        │
        ▼
        📤 Sent to Friend (User B)
```

### STEP 2: Friend Receives Link & Signs Up

```
User B (New User)
        │
        ▼ (Clicks referral link)
┌─────────────────────────────────┐
│  If App NOT Installed:         │
│  → Opens App Store/Play Store  │
│  → Downloads FIND App         │
│  → Opens app (deep link works)│
│                                 │
│  If App ALREADY Installed:     │
│  → Opens directly with         │
│    referral code captured      │
└─────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────┐
│  User B Registers              │
│  - Enter phone number         │
│  - OTP verification           │
│  - Create account             │
│                                 │
│  System captures:              │
│  - Referral code from link    │
│  - Saves "referredBy" = User A│
│  - Creates referral record    │
│    Status: "SIGNED_UP"        │
└─────────────────────────────────┘
        │
        ▼
        ✓ User B is now registered
        ✓ User A's referral is tracked
```

### STEP 3: Friend Scans First Receipt

```
User B (Referred User)
        │
        ▼
┌─────────────────────────────────┐
│  Opens FIND App                │
│  → Scanner / Receipt Scan      │
│                                 │
│  Scans a receipt               │
│  (Existing scan flow)         │
└─────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────┐
│  AI Service Validates Receipt │
│  - Store name matches         │
│  - Items detected            │
│  - Valid date                 │
└─────────────────────────────────┘
        │
        ▼ (Scan successful)
┌─────────────────────────────────┐
│  Backend Checks:              │
│  - Is this user referred?     │
│  - Is referral status         │
│    "SIGNED_UP"?              │
│  - Is this FIRST scan?       │
│                                 │
│  If YES → Process Reward     │
└─────────────────────────────────┘
```

### STEP 4: Reward Credited (The Magic!)

```
┌─────────────────────────────────────────────────────────────┐
│                    REWARD PROCESSING                        │
└─────────────────────────────────────────────────────────────┘

1. UPDATE REFERRAL STATUS
   Referral record: SIGNED_UP → SCAN_COMPLETED

2. CREDIT USER A (REFERRER)
   ┌─────────────────────────────────────┐
   │ Wallet Transaction Created:         │
   │ - Type: REFERRAL_BONUS             │
   │ - Amount: +$20                     │
   │ - Description: "Referral bonus     │
   │   for inviting [User B name]"     │
   │ - Balance: Increases by $20       │
   └─────────────────────────────────────┘

3. CREDIT USER B (REFERRED)
   ┌─────────────────────────────────────┐
   │ Wallet Transaction Created:        │
   │ - Type: WELCOME_BONUS              │
   │ - Amount: +$20                     │
   │ - Description: "Welcome bonus     │
   │   on first scan"                 │
   │ - Balance: Increases by $20       │
   └─────────────────────────────────────┘

4. UPDATE REFERRAL STATUS
   Referral record: SCAN_COMPLETED → REWARD_CREDITED

5. SEND NOTIFICATIONS
   ┌─────────────────────────────────────┐
   │ User A gets: "🎉 You earned $20   │
   │   for referring [User B]!"        │
│                                     │
   │ User B gets: "🎉 Welcome! $20    │
   │   added to your wallet!"          │
   └─────────────────────────────────────┘
```

---

## 💳 Wallet System - What Can Users Do?

### Features:

| Action | Allowed? | Details |
|--------|----------|---------|
| **View Balance** | ✅ YES | See wallet balance in app |
| **Earn Credits** | ✅ YES | Via referral, scans, etc. |
| **Use for Purchases** | ✅ YES | In-app purchases |
| **Withdraw to Bank** | ✅ YES | US bank account (Stripe) |

### Wallet Display:

```
┌─────────────────────────────────────┐
│         MY WALLET                   │
├─────────────────────────────────────┤
│                                     │
│  Available Balance                  │
│  ┌───────────────────────────────┐  │
│  │         $80                  │  │
│  │    (Your earnings)            │  │
│  └───────────────────────────────┘  │
│                                     │
│  ─────────────────────────────────  │
│                                     │
│  Total Earned:    $80                │
│  Total Spent:     $0                 │
│  Total Withdrawn: $0                 │
│                                     │
│  ─────────────────────────────────  │
│                                     │
│  Recent Transactions                │
│  ┌───────────────────────────────┐  │
│  │ 🎁 Referral Bonus    +$20    │  │
│  │    Today                     │  │
│  ├───────────────────────────────┤  │
│  │ 🎁 Welcome Bonus     +$20    │  │
│  │    Today                     │  │
│  ├───────────────────────────────┤
│  │ 🎁 Referral Bonus    +$20    │  │
│  │    Yesterday                  │  │
│  ├───────────────────────────────┤
│  │ 🎁 Welcome Bonus     +$20    │  │
│  │    Yesterday                  │  │
│  └───────────────────────────────┘  │
│                                     │
│  ─────────────────────────────────  │
│                                     │
│  💰 Withdraw to Bank               │
│  [Button: Withdraw]                 │
│                                     │
└─────────────────────────────────────┘
```

---

## 🏦 Withdrawal System (USA)

### Bank Linking Flow:

```
User clicks "Link Bank Account"
        │
        ▼
┌─────────────────────────────────────┐
│  Plaid Link Modal Opens            │
│  - Select your bank               │
│  - Login to bank                  │
└─────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────┐
│  Bank Connected!                  │
│  - Account verified              │
│  - Ready for withdrawal          │
└─────────────────────────────────────┘
```

### Withdrawal Flow:

```
User clicks "Withdraw"
        │
        ▼
┌─────────────────────────────────────┐
│  Enter Amount                      │
│  Min: $2 | Max: $100              │
│  Daily Limit: $50                 │
└─────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────┐
│  Confirm Withdrawal               │
│  - Bank: ****1234                 │
│  - Amount: $50                     │
└─────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────┐
│  Processing...                    │
│  (Stripe processes payment)       │
└─────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────┐
│  ✅ Success!                       │
│  "$50 sent to Bank ****1234"       │
│  Arrives in 1-2 business days      │
└─────────────────────────────────────┘
```

---

## 📊 Multi-Claim System

### One Link, Multiple Users:

```
User A shares: https://findapp.in/ref/FINDjohn123

     │
     ├──→ Friend B1 → Signs up → Scans → Both get $20
     │
     ├──→ Friend B2 → Signs up → Scans → Both get $20
     │
     ├──→ Friend B3 → Signs up → Scans → Both get $20
     │
     └──→ Friend B4 → Signs up → Scans → Both get $20

Result: User A gets $80 (4 successful referrals)
```

### Claim Tracking:

```
┌─────────────────────────────────────┐
│      Referral Stats (User A)       │
├─────────────────────────────────────┤
│                                     │
│  Total Earned: $80                  │
│                                     │
│  ┌─────────┬─────────┬─────────┐   │
│  │ Claims  │ Signups │ Success │   │
│  ├─────────┼─────────┼─────────┤   │
│  │   15   │   12    │   4    │   │
│  └─────────┴─────────┴─────────┘   │
│   (clicked) (registered)(scanned) │
│                                     │
│  Conversion: 80%                   │
│  Success Rate: 33%                 │
│                                     │
└─────────────────────────────────────┘
```

---

## 🔐 Important Rules

### 1. One Referral Link - Multiple Claims
```
User A can share ONE link
Multiple friends can use it
Each successful referral = $20 to User A
```

### 2. Reward Only After First Scan
```
❌ If User B signs up but never scans:
   → NO reward to anyone

✅ If User B signs up AND scans receipt:
   → Both get $20
```

### 3. Withdrawal Available
```
User wallet balance can be:
- Used for in-app purchases
- Withdrawn to US bank account (Stripe)
```

---

## 🎯 User Experience Summary

### For User A (Referrer):
```
1. Share referral code → Friend receives link
2. Wait for friend to sign up
3. Wait for friend to scan first receipt
4. Get +$20 notification
5. See $20 in wallet balance
6. Can withdraw to bank OR use for purchases
```

### For User B (Referred):
```
1. Receive referral link
2. Install app & sign up (with referral code)
3. Scan first receipt
4. Get +$20 notification
5. See $40 in wallet ($20 referral + $20 welcome)
6. Can withdraw to bank OR use for purchases
```

---

## ✅ What's Implemented

| Feature | Status |
|---------|--------|
| Share referral link | ✅ |
| Multi-claim support | ✅ |
| Track claims (clicks, signups, success) | ✅ |
| Reward after scan | ✅ |
| Wallet balance (USD) | ✅ |
| Transaction history | ✅ |
| Link US bank account (Plaid) | ✅ |
| Withdraw to bank (Stripe) | ✅ |
| Payment Gateway (USA) | ✅ |

---

**Simple Summary:**
- Invite friend → Friend signs up → Friend scans receipt → BOTH get $20 in wallet
- Wallet money CAN be withdrawn to US bank account
- One link can be used by multiple friends
- Reward only after first scan (prevents fake accounts)