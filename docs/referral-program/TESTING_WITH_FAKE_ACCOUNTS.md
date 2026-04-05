# Testing Referral Program with Multiple Fake Accounts

**Purpose:** Guide to test referral program with fake phone numbers on local development.

---

## Method 1: Use Backend Logs to Get OTP (Recommended for Local Testing)

### Setup
Your backend already logs OTPs when Twilio credentials are not configured!

**File:** `apps/service-backend/src/controller/src/helper/sendSms.ts` line 27
```typescript
logger.info(`[SMS stub] To: ${to}, Message: ${message}`);
```

### Steps to Test:

#### 1. Ensure Twilio is Disabled
Check your `.env` file in `apps/service-backend`:
```bash
# Make sure these are commented out or not set:
# TWILIO_ACCOUNT_SID=
# TWILIO_AUTH_TOKEN=
# TWILIO_PHONE_NUMBER=
```

This ensures OTPs are logged instead of sent via SMS.

---

#### 2. Start Backend with Logging
```bash
cd apps/service-backend
npm run dev

# Watch the terminal for OTP logs
```

---

#### 3. Create Test Accounts

**Test Account Pattern:** Use fake phone numbers with country code

| User | Phone Number | Purpose |
|------|--------------|---------|
| User A (Referrer) | +1234567890 | Generate referral code |
| User B (Referred) | +1234567891 | Use referral code, scan receipt |
| User C (Edge case) | +1234567892 | Test re-claim blocking |

---

#### 4. Sign Up User A (Referrer)

**In Find App:**
1. Go to Sign Up screen
2. Select country code: +1 (or any)
3. Enter phone: `234567890`
4. Enter name: "Test User A"
5. Enter password: "Test123!"
6. Click "Sign Up"

**In Backend Terminal (watch for):**
```
[SMS stub] To: +1234567890, Message: Your OTP is: 123456
```

7. **Copy the 6-digit OTP from terminal**
8. Enter OTP in app: `123456`
9. Complete signup

---

#### 5. Generate Referral Code (User A)

1. Login as User A
2. Go to Profile → "Invite & Earn $20"
3. View referral code: `FIND-ABC123`
4. **Copy this code** (you'll need it for User B)

---

#### 6. Sign Up User B (Referred User)

**In Find App (logout first):**
1. Go to Sign Up screen
2. Enter phone: `234567891` (different number)
3. Enter name: "Test User B"
4. Enter password: "Test123!"
5. **Enter User A's referral code:** `FIND-ABC123`
6. Click "Sign Up"

**In Backend Terminal:**
```
[SMS stub] To: +1234567891, Message: Your OTP is: 654321
```

7. Enter OTP: `654321`
8. Complete signup
9. Toast should show: "🎉 Referral code applied! Complete your first receipt scan to claim $20!"

---

#### 7. Verify Step 1 Complete

**Check Database:**
```javascript
use adipelli;

// Check User B has referral link
db.users.findOne(
  { phone: "+1234567891" },
  { referralProfile: 1 }
);

// Expected:
{
  referralProfile: {
    referredBy: "FIND-ABC123",
    referredByUserId: "USER_A_ID",
    joinedViaReferral: true
  }
}

// Check referral record
db.referrals.findOne({ referredUserPhone: "+1234567891" });

// Expected:
{
  referrerId: ObjectId("USER_A_ID"),
  referredUserId: ObjectId("USER_B_ID"),
  status: "signed_up",  // Step 1 complete
  rewardAmount: 20
}
```

**In User A's App:**
1. Go to Referral screen
2. Pull to refresh
3. See User B in referrals list
4. Step tracker should show:
   - Step 1 (Sign Up): ✅ Green
   - Step 2 (Scan Receipt): ⏳ Pending
   - Step 3 (Reward): ⏳ Pending

---

#### 8. Scan First Receipt (User B)

**Login as User B:**
1. Navigate to Coffee Streak
2. Select any store (e.g., Starbucks)
3. Scan a valid receipt (or use test receipt)

**Expected Result:**
- ✅ Streak shows "1 day"
- ✅ Backend logs: "Referral rewards credited"

**Check Wallets:**
```javascript
// User A wallet (Referrer)
db.wallets.findOne({ userId: ObjectId("USER_A_ID") });
// Expected: { balance: 20, totalEarned: 20 }

// User B wallet (Referred)
db.wallets.findOne({ userId: ObjectId("USER_B_ID") });
// Expected: { balance: 20, totalEarned: 20 }

// Transactions
db.wallettransactions.find({
  userId: { $in: [ObjectId("USER_A_ID"), ObjectId("USER_B_ID")] }
}).pretty();

// Expected: 2 transactions of $20 each
```

**In User A's App:**
1. Refresh Referral screen
2. Step tracker should show:
   - Step 1: ✅ Green
   - Step 2: ✅ Green
   - Step 3 (Reward): ✅ Green
3. Stats should show:
   - Sign Ups: 1
   - Successful: 1
   - Total Earned: $20

---

## Method 2: Direct Database Test User Creation (Advanced)

If you want to skip OTP entirely:

### Create Test Users via MongoDB

```javascript
use adipelli;

// 1. Create User A (Referrer)
db.users.insertOne({
  name: "Test User A",
  firstName: "Test",
  lastName: "User A",
  phone: "+1234567890",
  countryCode: "+1",
  password: "$2a$10$abcdefghijklmnopqrstuv", // Pre-hashed password
  role: "CUSTOMER",
  onboardingCompleted: true,
  referralProfile: {
    referralCode: "FIND-TEST01",
    referralLink: "https://findapp.in/ref/FIND-TEST01",
    totalReferrals: 0,
    successfulReferrals: 0,
    totalEarned: 0,
    joinedViaReferral: false,
    welcomeBonusCredited: false
  },
  createdAt: new Date(),
  updatedAt: new Date()
});

// 2. Create User B (Referred)
const userAId = db.users.findOne({ phone: "+1234567890" })._id;

db.users.insertOne({
  name: "Test User B",
  firstName: "Test",
  lastName: "User B",
  phone: "+1234567891",
  countryCode: "+1",
  password: "$2a$10$abcdefghijklmnopqrstuv",
  role: "CUSTOMER",
  onboardingCompleted: true,
  referralProfile: {
    referredBy: "FIND-TEST01",
    referredByUserId: userAId.toString(),
    joinedViaReferral: true,
    totalReferrals: 0,
    successfulReferrals: 0,
    totalEarned: 0,
    welcomeBonusCredited: false
  },
  createdAt: new Date(),
  updatedAt: new Date()
});

// 3. Create Referral Record
const userBId = db.users.findOne({ phone: "+1234567891" })._id;

db.referrals.insertOne({
  referrerId: userAId,
  referrerCode: "FIND-TEST01",
  referredUserId: userBId,
  referredUserName: "Test User B",
  referredUserPhone: "+1234567891",
  status: "signed_up",
  rewardAmount: 20,
  signedUpAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date()
});
```

**Note:** You'll need to hash the password properly:
```javascript
const bcrypt = require('bcryptjs');
const hashedPassword = bcrypt.hashSync('Test123!', 10);
```

---

## Method 3: Use Postman/cURL for API Testing

### 1. Sign Up User A
```bash
curl -X POST http://localhost:3002/api/auth/request-otp \
  -H "Content-Type: application/json" \
  -d '{
    "countryCode": "+1",
    "phoneNumber": "234567890"
  }'

# Check backend logs for OTP

curl -X POST http://localhost:3002/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "countryCode": "+1",
    "phoneNumber": "234567890",
    "otp": "123456",
    "password": "Test123!",
    "name": "Test User A",
    "firstName": "Test",
    "lastName": "User A"
  }'

# Save the authToken from response
```

### 2. Generate Referral Code
```bash
curl -X POST http://localhost:3002/api/referral/generate \
  -H "Authorization: Bearer <USER_A_TOKEN>" \
  -H "Content-Type: application/json"

# Response: { "code": "FIND-ABC123", "link": "..." }
```

### 3. Sign Up User B with Referral Code
```bash
# Request OTP for User B
curl -X POST http://localhost:3002/api/auth/request-otp \
  -H "Content-Type: application/json" \
  -d '{
    "countryCode": "+1",
    "phoneNumber": "234567891"
  }'

# Sign up with referral code
curl -X POST http://localhost:3002/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "countryCode": "+1",
    "phoneNumber": "234567891",
    "otp": "654321",
    "password": "Test123!",
    "name": "Test User B",
    "firstName": "Test",
    "lastName": "User B",
    "referralCode": "FIND-ABC123"
  }'
```

### 4. Simulate First Receipt Scan
```bash
# Upload receipt as User B
curl -X POST http://localhost:3002/api/streak/upload-receipt \
  -H "Authorization: Bearer <USER_B_TOKEN>" \
  -F "storeId=STORE_ID" \
  -F "receipt=@test-receipt.jpg"

# Check if referral completed
curl -X GET http://localhost:3002/api/referral/claim-status \
  -H "Authorization: Bearer <USER_B_TOKEN>"

# Check User A's wallet
curl -X GET http://localhost:3002/api/wallet/balance \
  -H "Authorization: Bearer <USER_A_TOKEN>"
```

---

## Quick Test Phone Numbers

Use these for testing (no real OTP needed):

| Phone | Purpose | Referral Code |
|-------|---------|---------------|
| +1234567890 | User A (Referrer) | FIND-TEST01 |
| +1234567891 | User B (Referred) | Uses FIND-TEST01 |
| +1234567892 | User C (Edge case) | Tests re-claim block |
| +1234567893 | User D (Self-referral) | Tests self-referral block |
| +1234567894 | User E (Invalid code) | Tests invalid code |

---

## Debugging Tips

### 1. OTP Not in Logs?
**Check:**
```bash
# Ensure Twilio env vars are NOT set
grep TWILIO apps/service-backend/.env

# Should be empty or commented out
```

### 2. Can't See Logs?
**Increase Log Level:**
```bash
# In .env
LOG_LEVEL=debug

# Restart server
npm run dev
```

### 3. OTP Expired?
**Default:** 5 minutes

**Quick Fix:** Generate new OTP immediately after request

### 4. Phone Number Format Issues?
**Normalize:** Backend expects `+<country><number>`
- ✅ Correct: `+1234567890`
- ❌ Wrong: `234567890`, `+1-234-567-890`

---

## Testing Checklist

### Basic Flow
- [ ] User A signs up (OTP from logs)
- [ ] User A generates referral code
- [ ] User B signs up with User A's code (OTP from logs)
- [ ] User B scans first receipt
- [ ] Both wallets show $20

### Edge Cases
- [ ] User B tries to use another code (should fail)
- [ ] User C uses own code (self-referral blocked)
- [ ] User D uses invalid code (error shown)
- [ ] User B scans second receipt (no re-credit)

### UI Verification
- [ ] Step tracker shows correct progress
- [ ] Stats update after referral completion
- [ ] No loading screens (skeleton used)
- [ ] Toast messages appear correctly

---

## Environment Variables for Testing

```bash
# apps/service-backend/.env

# Disable Twilio to use log-based OTP
# TWILIO_ACCOUNT_SID=
# TWILIO_AUTH_TOKEN=  
# TWILIO_PHONE_NUMBER=

# Referral config
REFERRAL_REWARD_AMOUNT=20
REFERRAL_WELCOME_BONUS=20
REFERRAL_CODE_PREFIX=FIND

# Logging
LOG_LEVEL=info
```

---

## Quick Commands

### View Recent OTPs in Logs
```bash
# If using PM2 or logs saved to file
tail -f logs/app.log | grep "SMS stub"

# Or in terminal
# Just watch the running server output
```

### Clear Test Data
```javascript
use adipelli;

// Remove test users
db.users.deleteMany({ phone: { $regex: /^\+123456789/ } });

// Remove test referrals
db.referrals.deleteMany({ referredUserPhone: { $regex: /^\+123456789/ } });

// Remove test wallets
db.wallets.deleteMany({ 
  userId: { $in: db.users.find({ phone: { $regex: /^\+123456789/ } }).map(u => u._id) }
});

// Remove test transactions
db.wallettransactions.deleteMany({
  userId: { $in: db.users.find({ phone: { $regex: /^\+123456789/ } }).map(u => u._id) }
});
```

---

## Expected Test Results

### After User B's First Scan:

**User A (Referrer):**
- Wallet balance: $20
- Referral list shows User B with 3 green checkmarks
- Stats: 1 signup, 1 successful, $20 earned

**User B (Referred):**
- Wallet balance: $20
- Streak count: 1 day
- Cannot claim another referral code

**Database:**
- 1 referral record with status: "reward_credited"
- 2 wallet transactions ($20 each)
- Both users have updated referralProfile

---

**Good luck with testing! 🚀**

Use Method 1 (Backend Logs) - it's the easiest for local development.
