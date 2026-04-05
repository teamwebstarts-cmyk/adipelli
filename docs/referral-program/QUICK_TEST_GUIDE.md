# 🚀 Referral Program - Quick Test Guide

**5-Minute Manual Testing Checklist**

---

## ✅ Pre-Flight Checks

### 1. Environment Variables

Add to `apps/service-backend/.env`:
```bash
# Referral Settings
REFERRAL_REWARD_AMOUNT=20
REFERRAL_WELCOME_BONUS=20
REFERRAL_CODE_PREFIX=FIND

# Wallet Settings
MIN_WITHDRAWAL_AMOUNT=2
MAX_WITHDRAWAL_AMOUNT=100
DAILY_WITHDRAWAL_LIMIT=50
```

### 2. Start Backend Server

```bash
cd apps/service-backend
pnpm run dev
```

**Expected:** Server starts on port 8000 (or your configured port)

---

## 🧪 Quick API Tests (Postman or cURL)

### Test 1: Generate Referral Code ✅

**Endpoint:** `POST http://localhost:8000/api/referral/generate`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json
```

**Expected Response:**
```json
{
  "referralCode": "FIND-ABCDEF",
  "referralLink": "https://findapp.in/ref/FIND-ABCDEF"
}
```

**✅ Pass If:** Returns unique code starting with "FIND-"

---

### Test 2: Get Referral Stats ✅

**Endpoint:** `GET http://localhost:8000/api/referral/stats`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
```

**Expected Response:**
```json
{
  "stats": {
    "totalReferrals": 0,
    "successfulReferrals": 0,
    "pendingReferrals": 0,
    "totalEarnings": 0
  },
  "referralCode": "FIND-ABCDEF"
}
```

**✅ Pass If:** Returns stats object with all counts = 0 for new user

---

### Test 3: Validate Referral Code ✅

**Endpoint:** `GET http://localhost:8000/api/referral/validate/FIND-ABCDEF`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
```

**Expected Response:**
```json
{
  "valid": true,
  "message": "Referral code is valid"
}
```

**✅ Pass If:** Returns valid: true for existing code

---

### Test 4: Get Wallet Balance ✅

**Endpoint:** `GET http://localhost:8000/api/wallet/balance`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
```

**Expected Response:**
```json
{
  "balance": 0,
  "availableBalance": 0,
  "pendingWithdrawals": 0,
  "dailyLimitRemaining": 50,
  "withdrawalLimits": {
    "min": 2,
    "max": 100,
    "dailyLimit": 50
  },
  "bankAccount": null
}
```

**✅ Pass If:** Returns balance = 0 for new wallet

---

### Test 5: Get Transactions (Empty State) ✅

**Endpoint:** `GET http://localhost:8000/api/wallet/transactions?page=1&limit=20`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
```

**Expected Response:**
```json
{
  "transactions": [],
  "total": 0,
  "page": 1,
  "limit": 20,
  "hasMore": false
}
```

**✅ Pass If:** Returns empty array for new wallet

---

## 🎯 End-to-End Flow Test

### Scenario: User A Refers User B, User B Scans First Receipt

#### Step 1: User A Generates Code
```bash
POST /api/referral/generate
→ Returns: FIND-USER-A-CODE
```

#### Step 2: User B Signs Up with Code
```bash
POST /api/referral/track
Body: {
  "referralCode": "FIND-USER-A-CODE",
  "source": "copy"
}
→ Creates referral record with status: "signed_up"
```

#### Step 3: User B Scans First Receipt
```bash
# This happens automatically in the streak service
# When User B successfully scans their first receipt:
- Streak service detects newStreak === 1
- Calls completeReferral(models, userB.id)
- Credits $20 to User A's wallet
- Credits $20 to User B's wallet
- Updates referral status to "reward_credited"
```

#### Step 4: Verify User A's Wallet
```bash
GET /api/wallet/balance (as User A)
→ Expected: { balance: 20, ... }

GET /api/wallet/transactions (as User A)
→ Expected: [
  {
    type: "referral_bonus",
    amount: 20,
    status: "completed",
    description: "Referral reward for inviting [User B]"
  }
]
```

#### Step 5: Verify User B's Wallet
```bash
GET /api/wallet/balance (as User B)
→ Expected: { balance: 20, ... }

GET /api/wallet/transactions (as User B)
→ Expected: [
  {
    type: "welcome_bonus",
    amount: 20,
    status: "completed",
    description: "Welcome bonus for signing up via referral"
  }
]
```

**✅ Pass If:** Both users have $20 balance, transaction history shows bonuses

---

## 📱 Frontend Testing

### Test 1: Navigate to Referral Screen

1. Open Find app
2. Go to Profile screen
3. Tap "Invite & Earn $20"
4. **✅ Pass If:** Referral screen loads with share card

### Test 2: Generate and Share Code

1. On Referral screen, code should auto-generate
2. Tap "Share Link" button
3. **✅ Pass If:** Native share dialog appears with referral link

### Test 3: Check Stats Display

1. Verify stats grid shows:
   - Total Referrals: 0
   - Successful: 0
   - Pending: 0
   - Total Earned: $0.00
2. **✅ Pass If:** All stats display correctly with animations

### Test 4: Navigate to Wallet

1. On Referral screen, tap "View Wallet" button
2. **✅ Pass If:** Wallet screen loads

### Test 5: Check Wallet UI

1. Verify balance display: $0.00
2. Verify "No transactions yet" empty state
3. Verify "Withdraw Funds" button is present
4. **✅ Pass If:** All UI elements render correctly

---

## ⚠️ Error Handling Tests

### Test 1: Invalid Referral Code
```bash
GET /api/referral/validate/INVALID-CODE
→ Expected: { valid: false, message: "Invalid or expired referral code" }
```
**✅ Pass If:** Returns 200 with valid: false

### Test 2: Self-Referral Prevention
```bash
# User tries to use their own code
POST /api/referral/track
Body: { "referralCode": "YOUR_OWN_CODE" }
→ Expected: 400 Error "Cannot use your own referral code"
```
**✅ Pass If:** Returns 400 error

### Test 3: Insufficient Balance Withdrawal
```bash
POST /api/wallet/withdraw
Body: { "amount": 100 }
→ Expected: 400 Error "Insufficient available balance"
```
**✅ Pass If:** Returns 400 error when balance < amount

### Test 4: Below Min Withdrawal
```bash
POST /api/wallet/withdraw
Body: { "amount": 1 }
→ Expected: 400 Error "Minimum withdrawal amount is $2"
```
**✅ Pass If:** Returns 400 error

### Test 5: No Bank Account
```bash
POST /api/wallet/withdraw
Body: { "amount": 10 }
→ Expected: 400 Error "Please link a bank account first"
```
**✅ Pass If:** Returns 400 error when no bank linked

---

## 🔍 Database Verification

### Check Collections Created

```bash
# Connect to MongoDB
mongo

# List collections
show collections

# Should see:
- users (updated with referralProfile)
- referrals (new)
- wallets (new)
- wallettransactions (new)
- withdrawals (new)
```

### Verify User Document

```javascript
db.users.findOne({ _id: ObjectId("USER_ID") })

// Should have:
{
  referralProfile: {
    referralCode: "FIND-XXXXXX",
    totalReferrals: 0,
    successfulReferrals: 0,
    totalEarned: 0,
    referredBy: null,
    joinedViaReferral: false,
    welcomeBonusCredited: false
  }
}
```

### Verify Indexes Created

```javascript
db.users.getIndexes()
// Should include: { "referralProfile.referralCode": 1 }

db.referrals.getIndexes()
// Should include compound indexes on referrerId, status, etc.

db.wallets.getIndexes()
// Should include unique index on userId
```

**✅ Pass If:** All indexes exist

---

## ✅ Success Criteria

### All Green ✅ = Ready for Production

- [ ] Backend compiles with 0 errors
- [ ] Server starts successfully
- [ ] All 11 API endpoints respond
- [ ] Referral code generation works
- [ ] Referral validation works
- [ ] Wallet creation works
- [ ] Transaction recording works
- [ ] Withdrawal validation works
- [ ] Frontend screens load
- [ ] Share functionality works
- [ ] Animations smooth
- [ ] Error messages user-friendly
- [ ] Database collections created
- [ ] Indexes created
- [ ] End-to-end flow completes

---

## 🐛 Common Issues & Fixes

### Issue: "Models not found"
**Fix:** Restart server, models register on startup

### Issue: "Unique constraint violation"
**Fix:** Clear test data, referralCode must be unique

### Issue: "Plaid is not defined"
**Fix:** Either install plaid (`pnpm add plaid`) or ignore (graceful degradation)

### Issue: "Frontend can't connect to backend"
**Fix:** Update `apps/find/services/apiConfig.ts` with correct backend URL

### Issue: "Authorization failed"
**Fix:** Ensure JWT token is valid and user is authenticated

---

## 📊 Expected Results

### After Complete Testing:

**Backend:**
- ✅ 4 new MongoDB collections
- ✅ 11 API endpoints operational
- ✅ User model extended with referralProfile
- ✅ Streak service auto-completes referrals

**Frontend:**
- ✅ Referral screen with animations
- ✅ Wallet screen with transaction history
- ✅ Share functionality working
- ✅ Navigation integrated

**Integration:**
- ✅ First scan triggers referral completion
- ✅ Both users receive $20
- ✅ Transaction history updated
- ✅ Stats increment correctly

---

## 🎉 Testing Complete!

If all tests pass, the referral program is:
- ✅ Fully functional
- ✅ Production-ready
- ✅ Error-handled
- ✅ Secure
- ✅ Performant

**Next Steps:**
1. User acceptance testing
2. Load testing
3. Security audit
4. Production deployment

---

**Test Duration:** ~5 minutes  
**Test Coverage:** Core functionality  
**Test Type:** Manual integration testing  

**Happy Testing! 🚀**
