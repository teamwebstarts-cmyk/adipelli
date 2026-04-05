# Referral Program v2 - Manual Testing Guide

**Purpose:** Step-by-step manual testing procedures to validate all features work correctly.

---

## Prerequisites

### 1. Backend Setup
```bash
cd apps/service-backend
# Ensure environment variables are set
REFERRAL_REWARD_AMOUNT=20
REFERRAL_WELCOME_BONUS=20
REFERRAL_CODE_PREFIX=FIND
```

### 2. Test Accounts Needed
- **User A** (Referrer): An existing user with account
- **User B** (Referred): A new user who will use referral code
- **User C** (Edge case): Another user to test re-claim attempts

---

## Test Suite 1: Referral Code Generation

### Test 1.1: Generate Referral Code for User A
**Steps:**
1. Login as User A in Find app
2. Navigate to Profile → "Invite & Earn $20"
3. View referral code

**Expected Result:**
- ✅ Code format: `FIND-XXXXXX` (6 alphanumeric chars)
- ✅ Code is displayed in bold on screen
- ✅ "Copy Code" button is visible
- ✅ No loading screen (skeleton loading used instead)

**Verification:**
```bash
# Check database
use adipelli;
db.users.findOne(
  { _id: ObjectId("USER_A_ID") },
  { "referralProfile.referralCode": 1 }
);
```

---

## Test Suite 2: New User Referral Flow

### Test 2.1: Sign Up with Referral Code
**Steps:**
1. Open Find app (not logged in)
2. Go to Sign Up screen
3. Fill in phone number, password, name
4. **Enter User A's referral code** in the "Referral Code (Optional)" field
5. Complete signup

**Expected Result:**
- ✅ Signup succeeds
- ✅ Toast message: "Referral code applied! Complete your first receipt scan to claim $20!"
- ✅ User redirected to onboarding/home

**Database Verification:**
```javascript
// Check User B's profile
db.users.findOne(
  { _id: ObjectId("USER_B_ID") },
  { referralProfile: 1 }
);

// Expected:
{
  referralProfile: {
    referredBy: "FIND-XXXXXX", // User A's code
    referredByUserId: "USER_A_ID",
    joinedViaReferral: true
  }
}

// Check referral record
db.referrals.findOne({ referredUserId: ObjectId("USER_B_ID") });

// Expected:
{
  referrerId: ObjectId("USER_A_ID"),
  referredUserId: ObjectId("USER_B_ID"),
  status: "signed_up",
  rewardAmount: 20,
  signedUpAt: ISODate("...")
}
```

---

### Test 2.2: First Login After Signup (Modal Test)
**Steps:**
1. User B logs out
2. User B logs back in
3. Observe login flow

**Expected Result:**
- ✅ Login succeeds
- ✅ **No referral modal shown** (already claimed)
- ✅ Redirected to home directly

**API Call to Verify:**
```bash
curl -X GET "http://localhost:3002/api/referral/can-claim" \
  -H "Authorization: Bearer USER_B_TOKEN"

# Expected Response:
{
  "canClaim": false,
  "reason": "You have already used a referral code",
  "alreadyClaimedCode": "FIND-XXXXXX",
  "claimStatus": "pending_scan"
}
```

---

### Test 2.3: First Receipt Scan (Reward Trigger)
**Steps:**
1. User B navigates to Coffee Streak
2. Selects a store
3. Scans first receipt (valid coffee receipt from today)

**Expected Result:**
- ✅ Receipt scan succeeds
- ✅ Streak shows "1 day" progress
- ✅ **BOTH wallets credited with $20**

**Money Flow Verification:**
```javascript
// Check User A's wallet (Referrer)
db.wallets.findOne({ userId: ObjectId("USER_A_ID") });
// Expected: balance: 20, totalEarned: 20

// Check User B's wallet (Referred)
db.wallets.findOne({ userId: ObjectId("USER_B_ID") });
// Expected: balance: 20, totalEarned: 20

// Check wallet transactions
db.wallettransactions.find({
  $or: [
    { userId: ObjectId("USER_A_ID") },
    { userId: ObjectId("USER_B_ID") }
  ]
}).sort({ createdAt: -1 });

// Expected: Two transactions
// 1. User A: type="referral_bonus", amount=20
// 2. User B: type="welcome_bonus", amount=20

// Check referral status
db.referrals.findOne({ referredUserId: ObjectId("USER_B_ID") });
// Expected: status: "reward_credited", rewardCreditedAt: ISODate(...)
```

---

### Test 2.4: User B Scans Second Receipt (No Re-credit)
**Steps:**
1. Next day, User B scans another receipt

**Expected Result:**
- ✅ Streak increments to 2 days
- ✅ **No additional wallet credit** for either user
- ✅ No errors in logs

**Verification:**
```javascript
// Wallets should remain at $20 each
db.wallets.findOne({ userId: ObjectId("USER_A_ID") });
// Expected: balance: 20 (unchanged)

db.wallets.findOne({ userId: ObjectId("USER_B_ID") });
// Expected: balance: 20 (unchanged)
```

---

## Test Suite 3: Step Tracker UI

### Test 3.1: User A Views Referral Dashboard
**Steps:**
1. Login as User A
2. Navigate to Referral screen

**Expected Result:**
- ✅ Shows "Your Referrals" section
- ✅ User B appears in the list
- ✅ **3-step tracker visible:**
  - Step 1 (Sign Up): ✅ Green checkmark
  - Step 2 (Scan Receipt): ✅ Green checkmark
  - Step 3 (Reward): ✅ Green checkmark
- ✅ Shows "+$20" badge
- ✅ Status message: "🎉 Reward credited!"

**Visual Check:**
- Green checkmarks for completed steps
- No loading screens (skeleton used)
- Smooth animations when opening screen

---

### Test 3.2: User A Sees Stats
**Expected Stats Card:**
- **Sign Ups:** 1
- **Successful:** 1
- **Total Earned:** $20

---

## Test Suite 4: Edge Cases & Security

### Test 4.1: Self-Referral Attempt
**Steps:**
1. User A tries to enter their own code during signup

**Expected Result:**
- ❌ Error: "Cannot use your own referral code"
- ✅ Signup blocked or code rejected

---

### Test 4.2: User B Tries to Claim Another Code
**Steps:**
1. User B logs in
2. No modal should appear (already claimed)
3. Try calling API directly:
```bash
curl -X POST "http://localhost:3002/api/referral/track" \
  -H "Authorization: Bearer USER_B_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"referralCode": "FIND-ANOTHER"}'
```

**Expected Result:**
- ❌ Error: "User already has a referral"
- ✅ No database changes

---

### Test 4.3: Invalid Referral Code
**Steps:**
1. New user (User C) signs up
2. Enters invalid code: "FIND-INVALID"

**Expected Result:**
- ❌ Error: "Invalid referral code"
- ✅ Signup continues without referral

---

### Test 4.4: Expired Referral Code (if implemented)
**Steps:**
1. Create code 31+ days ago
2. Try to use it

**Expected Result:**
- Either error or ignore (depends on implementation)

---

## Test Suite 5: Referral Modal on First Login

### Test 5.1: Brand New User (No Code Used)
**Steps:**
1. User C signs up WITHOUT entering referral code
2. User C logs in for the first time

**Expected Result:**
- ✅ **Referral modal appears** after successful login
- ✅ Modal shows gift icon
- ✅ Input field for referral code
- ✅ "Apply Code" and "Skip" buttons

---

### Test 5.2: User Enters Code in Modal
**Steps:**
1. User C sees modal
2. Enters valid referral code
3. Clicks "Apply Code"

**Expected Result:**
- ✅ Toast: "🎉 Referral code applied! Complete your first receipt scan to claim $20!"
- ✅ Modal closes
- ✅ User proceeds to home
- ✅ Database updated with referredBy

---

### Test 5.3: User Skips Modal
**Steps:**
1. User C sees modal
2. Clicks "Skip"

**Expected Result:**
- ✅ Modal closes
- ✅ User proceeds to home
- ✅ **Can still claim later** (canClaim remains true)

**Note:** After skipping, if user logs out and logs back in:
- ✅ Modal appears again (since canClaim is still true)

---

## Test Suite 6: Wallet Integration

### Test 6.1: View Wallet After Referral Credit
**Steps:**
1. User A navigates to Wallet screen
2. View balance and transactions

**Expected Result:**
- ✅ Balance: $20.00
- ✅ Transaction history shows:
  - "Referral reward for inviting [User B name]"
  - Amount: +$20
  - Date: Today
  - Status: Completed

---

### Test 6.2: Withdrawal Flow
**Steps:**
1. User A clicks "Withdraw"
2. Enters amount: $10
3. Completes withdrawal (mock)

**Expected Result:**
- ✅ Withdrawal requested
- ✅ Balance updates to $10
- ✅ Pending withdrawals shown

---

## Test Suite 7: Performance & UX

### Test 7.1: Skeleton Loading
**Check these screens:**
- Referral Dashboard
- Wallet Screen

**Expected:**
- ❌ No green loading screens
- ✅ Animated skeleton loaders
- ✅ Smooth transition to content

---

### Test 7.2: Step Tracker Animation
**Steps:**
1. Open referral screen with multiple referrals

**Expected:**
- ✅ Staggered entry animations
- ✅ Step indicators animate smoothly
- ✅ No jank or lag

---

## Database Queries for Verification

### Query 1: Check All Referrals
```javascript
db.referrals.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "referrerId",
      foreignField: "_id",
      as: "referrerInfo"
    }
  },
  {
    $lookup: {
      from: "users",
      localField: "referredUserId",
      foreignField: "_id",
      as: "referredInfo"
    }
  },
  {
    $project: {
      referrerName: { $arrayElemAt: ["$referrerInfo.name", 0] },
      referredName: { $arrayElemAt: ["$referredInfo.name", 0] },
      status: 1,
      rewardAmount: 1,
      createdAt: 1,
      signedUpAt: 1,
      firstScanAt: 1,
      rewardCreditedAt: 1
    }
  }
]);
```

### Query 2: Check Money Flow
```javascript
// Total referral rewards given out
db.wallettransactions.aggregate([
  { $match: { type: "referral_bonus" } },
  { $group: { _id: null, total: { $sum: "$amount" } } }
]);

// Total welcome bonuses given out
db.wallettransactions.aggregate([
  { $match: { type: "welcome_bonus" } },
  { $group: { _id: null, total: { $sum: "$amount" } } }
]);
```

### Query 3: Check for Anomalies
```javascript
// Users with multiple referrals (should be 0)
db.referrals.aggregate([
  { $group: { _id: "$referredUserId", count: { $sum: 1 } } },
  { $match: { count: { $gt: 1 } } }
]);

// Referrals without wallet credits
db.referrals.aggregate([
  { $match: { status: "reward_credited" } },
  {
    $lookup: {
      from: "wallettransactions",
      localField: "referredUserId",
      foreignField: "userId",
      as: "transactions"
    }
  },
  { $match: { "transactions.0": { $exists: false } } }
]);
```

---

## Success Criteria Checklist

### Functional Requirements
- [ ] User can generate referral code
- [ ] New user can enter code during signup
- [ ] First-time login shows modal if no code used
- [ ] First receipt scan triggers $20 credit to both users
- [ ] Step tracker shows accurate progress
- [ ] One referral per user enforced
- [ ] Double-credit prevention works

### Security Requirements
- [ ] Self-referral blocked
- [ ] Duplicate referral blocked
- [ ] Invalid codes handled gracefully
- [ ] Re-login doesn't allow new claims
- [ ] Money flow is atomic and secure

### UX Requirements
- [ ] No green loading screens
- [ ] Skeleton loaders used
- [ ] Animations smooth
- [ ] Error messages clear
- [ ] Stats display correctly

---

## Known Issues to Watch For

1. **Race Condition:** Multiple concurrent first scans by same user
   - Mitigation: Status-based guard in completeReferral()

2. **Modal Loop:** User skips, logs out, logs in repeatedly
   - Expected: Modal shows each time until code entered

3. **Timezone Issues:** Receipt date validation
   - Already handled in streak service

---

## Reporting Results

After testing, document:
1. ✅ Tests passed
2. ❌ Tests failed (with details)
3. 🐛 Bugs found
4. 💡 Suggestions for improvement

**Test Report Template:**
```
Test: [Test Name]
Status: [PASS/FAIL]
Notes: [Any observations]
Screenshots: [If applicable]
```

---

**Last Updated:** 2026-04-02  
**Version:** 2.0  
**Tester:** [Your Name]
