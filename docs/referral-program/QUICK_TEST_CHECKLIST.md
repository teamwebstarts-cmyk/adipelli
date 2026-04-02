# Referral Program v2 - Quick Test Checklist

**Use this for rapid validation before deployment**

---

## ✅ Pre-Deployment Checklist (5 minutes)

### 1. Backend Health
```bash
# Check server is running
curl http://localhost:3002/health

# Check MongoDB connection
# Should see referrals, wallets, wallettransactions collections
```
**Status:** [ ]

---

### 2. API Endpoints Response
```bash
# Generate code (should return 200)
curl -X POST http://localhost:3002/api/referral/generate \
  -H "Authorization: Bearer TOKEN"

# Can claim (should return 200)
curl -X GET http://localhost:3002/api/referral/can-claim \
  -H "Authorization: Bearer TOKEN"

# Get stats (should return 200)
curl -X GET http://localhost:3002/api/referral/stats \
  -H "Authorization: Bearer TOKEN"
```
**Status:** [ ]

---

### 3. Frontend Screens Load
- [ ] Profile → "Invite & Earn $20" loads
- [ ] Referral screen shows skeleton then code
- [ ] Wallet screen loads balance
- [ ] SignIn screen compiles without errors

**Status:** [ ]

---

### 4. Critical User Flow (Happy Path)
- [ ] **User A** generates referral code: `FIND-XXXXXX`
- [ ] **User B** signs up with code → Success toast
- [ ] **User B** scans first receipt → Both get $20
- [ ] **User A** sees referral in dashboard with 3 green checkmarks
- [ ] **User B** cannot claim another code

**Status:** [ ]

---

### 5. Security Checks
- [ ] Self-referral blocked
- [ ] Second scan doesn't re-credit
- [ ] Invalid code shows error
- [ ] Modal doesn't show if already claimed

**Status:** [ ]

---

### 6. Database Integrity
```javascript
// Check no duplicate referrals per user
db.referrals.aggregate([
  { $group: { _id: "$referredUserId", count: { $sum: 1 } } },
  { $match: { count: { $gt: 1 } } }
]);
// Should return 0 documents

// Check money flow matches referrals
db.referrals.countDocuments({ status: "reward_credited" });
db.wallettransactions.countDocuments({ type: "referral_bonus" });
// Should be equal
```
**Status:** [ ]

---

### 7. UI/UX Polish
- [ ] No green loading screens (only skeletons)
- [ ] Step tracker shows clear progress
- [ ] 3 stat cards displayed (Sign Ups, Successful, Total Earned)
- [ ] Animations smooth and performant

**Status:** [ ]

---

## 🐛 Common Issues & Quick Fixes

| Issue | Symptom | Fix |
|-------|---------|-----|
| Modal not showing | First-time user doesn't see modal | Check `canClaim()` returns true |
| Double credit | User gets $40 instead of $20 | Check referral status in DB |
| Self-referral works | User can use own code | Check trackReferralSignup validation |
| Skeleton forever | Referral screen stuck loading | Check API `/referral/stats` response |
| Step tracker wrong | Shows pending when complete | Check `step1Complete` logic |

---

## 📊 Quick Smoke Test Script

```javascript
// Run in MongoDB shell
use adipelli;

// 1. Count total referrals
const totalReferrals = db.referrals.countDocuments();
console.log("Total Referrals:", totalReferrals);

// 2. Count successful (credited)
const successful = db.referrals.countDocuments({ status: "reward_credited" });
console.log("Successful Referrals:", successful);

// 3. Total money paid out
const totalPaid = db.wallettransactions.aggregate([
  { $match: { type: { $in: ["referral_bonus", "welcome_bonus"] } } },
  { $group: { _id: null, total: { $sum: "$amount" } } }
]).toArray()[0]?.total || 0;
console.log("Total Money Paid:", `$${totalPaid}`);

// 4. Expected vs Actual
const expected = successful * 40; // $20 + $20 per referral
console.log("Expected:", `$${expected}`);
console.log("Match:", expected === totalPaid ? "✅" : "❌");

// 5. Users with claims
const usersWithClaims = db.users.countDocuments({ "referralProfile.referredBy": { $exists: true } });
console.log("Users with Claims:", usersWithClaims);

// 6. Any anomalies?
const duplicateClaims = db.referrals.aggregate([
  { $group: { _id: "$referredUserId", count: { $sum: 1 } } },
  { $match: { count: { $gt: 1 } } }
]).toArray().length;
console.log("Duplicate Claims:", duplicateClaims === 0 ? "✅ None" : `❌ ${duplicateClaims} found`);
```

**Expected Output:**
```
Total Referrals: [number]
Successful Referrals: [number]
Total Money Paid: $[amount]
Expected: $[amount]
Match: ✅
Users with Claims: [number]
Duplicate Claims: ✅ None
```

---

## 🚀 Ready for Production?

### Final Checklist:
- [ ] All 7 pre-deployment checks passed
- [ ] Smoke test script shows ✅
- [ ] No duplicate claims in database
- [ ] Money flow matches expected
- [ ] UI is polished and responsive
- [ ] Environment variables configured
- [ ] Logging works correctly

### If All Checked:
**Status:** ✅ READY FOR DEPLOYMENT

### If Any Failed:
**Status:** ⚠️ NEEDS ATTENTION - See failed items above

---

## 📝 Quick Test Log

**Date:** _________________  
**Tester:** _________________  
**Branch:** `Referral-invition`  
**Commit:** `355d450`

| Check | Status | Notes |
|-------|--------|-------|
| Backend Health | [ ] | |
| API Endpoints | [ ] | |
| Frontend Screens | [ ] | |
| User Flow | [ ] | |
| Security | [ ] | |
| Database | [ ] | |
| UI/UX | [ ] | |

**Overall:** [ ] PASS / [ ] FAIL

**Blocker Issues:** (if any)
- 
- 

**Next Steps:**
- 
- 

---

**Time to Complete:** ~5-10 minutes  
**Last Updated:** 2026-04-02
