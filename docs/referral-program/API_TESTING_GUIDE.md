# Referral Program API Testing Guide

## Prerequisites

1. **Backend Running:** `cd apps/service-backend && pnpm run dev`
2. **MongoDB Running:** Connection string configured in `.env`
3. **Auth Token:** Get JWT token from login endpoint

## Base URL

```
Local: http://localhost:3000/api
Production: https://api.findapp.in/api
```

## Authentication

All endpoints require Bearer token:
```
Authorization: Bearer <your_jwt_token>
```

---

## Test Scenarios

### Scenario 1: Generate Referral Code

**Endpoint:** `POST /referral/generate`

**Request:**
```http
POST http://localhost:3000/api/referral/generate
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "referralCode": "FIND-A3K8M2",
  "referralLink": "https://findapp.in/ref/FIND-A3K8M2"
}
```

**Test Cases:**
- ✅ First time generation creates new code
- ✅ Subsequent calls return same code
- ✅ Code follows format: FIND-XXXXXX (6 chars)
- ✅ Code is unique across all users

---

### Scenario 2: Get Referral Stats

**Endpoint:** `GET /referral/stats`

**Request:**
```http
GET http://localhost:3000/api/referral/stats
Authorization: Bearer YOUR_TOKEN
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "referralCode": "FIND-A3K8M2",
  "referralLink": "https://findapp.in/ref/FIND-A3K8M2",
  "totalReferrals": 0,
  "successfulReferrals": 0,
  "pendingReferrals": 0,
  "totalEarned": 0,
  "rewardPerReferral": 20
}
```

**Test Cases:**
- ✅ Returns 0 for new users
- ✅ Updates after successful referrals
- ✅ Correct calculation: successfulReferrals * 20 = totalEarned

---

### Scenario 3: Validate Referral Code

**Endpoint:** `GET /referral/validate/:code`

**Request:**
```http
GET http://localhost:3000/api/referral/validate/FIND-A3K8M2
Authorization: Bearer YOUR_TOKEN
```

**Expected Response - Valid Code (200 OK):**
```json
{
  "success": true,
  "valid": true,
  "referrerName": "John D",
  "rewardAmount": 20
}
```

**Expected Response - Invalid Code (200 OK):**
```json
{
  "success": true,
  "valid": false
}
```

**Test Cases:**
- ✅ Valid code returns referrer name (masked)
- ✅ Invalid code returns valid: false
- ✅ Case insensitive (FIND-ABC123 == find-abc123)

---

### Scenario 4: Track Referral Signup

**Endpoint:** `POST /referral/track`

**Request:**
```http
POST http://localhost:3000/api/referral/track
Authorization: Bearer NEW_USER_TOKEN
Content-Type: application/json

{
  "referralCode": "FIND-A3K8M2",
  "referredUserId": "USER_ID_HERE",
  "referredUserName": "Jane Doe",
  "referredUserPhone": "+1234567890",
  "source": "whatsapp"
}
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "message": "Referral tracked successfully",
  "referralId": "REFERRAL_RECORD_ID"
}
```

**Error Cases:**

**Self-referral (400 Bad Request):**
```json
{
  "success": false,
  "message": "Cannot use your own referral code"
}
```

**Invalid code (200 OK):**
```json
{
  "success": false,
  "message": "Invalid referral code"
}
```

**Already referred (200 OK):**
```json
{
  "success": false,
  "message": "User already has a referral"
}
```

**Test Cases:**
- ✅ Prevents self-referral
- ✅ Prevents duplicate referrals for same user
- ✅ Creates referral record with status "signed_up"
- ✅ Updates referrer's totalReferrals count
- ✅ Updates referred user's referralProfile

---

### Scenario 5: List My Referrals

**Endpoint:** `GET /referral/my-referrals?page=1&limit=20`

**Request:**
```http
GET http://localhost:3000/api/referral/my-referrals?page=1&limit=20
Authorization: Bearer YOUR_TOKEN
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "referrals": [
    {
      "id": "REFERRAL_ID",
      "referredUserName": "Jane Doe",
      "status": "reward_credited",
      "rewardAmount": 20,
      "createdAt": "2026-04-01T10:00:00.000Z",
      "signedUpAt": "2026-04-01T10:05:00.000Z",
      "firstScanAt": "2026-04-01T15:30:00.000Z",
      "rewardCreditedAt": "2026-04-01T15:30:00.000Z"
    },
    {
      "id": "REFERRAL_ID_2",
      "referredUserName": "Pending signup",
      "status": "pending",
      "rewardAmount": 20,
      "createdAt": "2026-04-02T08:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 2,
    "totalPages": 1
  }
}
```

**Test Cases:**
- ✅ Pagination works correctly
- ✅ Returns referrals in reverse chronological order
- ✅ Shows different statuses correctly
- ✅ "Pending signup" for users who haven't signed up yet

---

### Scenario 6: Get Wallet Balance

**Endpoint:** `GET /wallet/balance`

**Request:**
```http
GET http://localhost:3000/api/wallet/balance
Authorization: Bearer YOUR_TOKEN
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "balance": 100.00,
  "availableBalance": 75.00,
  "totalEarned": 120.00,
  "totalWithdrawn": 20.00,
  "pendingWithdrawals": 25.00,
  "currency": "USD",
  "bankAccount": {
    "linked": true,
    "mask": "1234",
    "name": "Checking",
    "institutionName": "Chase"
  },
  "limits": {
    "minWithdrawalAmount": 2,
    "maxWithdrawalAmount": 100,
    "dailyWithdrawalLimit": 50,
    "withdrawalsToday": 25,
    "remainingDailyLimit": 25
  }
}
```

**Test Cases:**
- ✅ Auto-creates wallet if doesn't exist
- ✅ availableBalance = balance - pendingWithdrawals
- ✅ Daily limit resets at midnight
- ✅ Bank account null if not linked

---

### Scenario 7: Get Transaction History

**Endpoint:** `GET /wallet/transactions?page=1&limit=20&type=referral_bonus`

**Request:**
```http
GET http://localhost:3000/api/wallet/transactions?page=1&limit=20
Authorization: Bearer YOUR_TOKEN
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "transactions": [
    {
      "id": "TXN_ID",
      "type": "referral_bonus",
      "amount": 20,
      "balanceAfter": 100,
      "description": "Referral reward for inviting Jane Doe",
      "status": "completed",
      "createdAt": "2026-04-01T15:30:00.000Z"
    },
    {
      "id": "TXN_ID_2",
      "type": "welcome_bonus",
      "amount": 20,
      "balanceAfter": 80,
      "description": "Welcome bonus for joining via referral",
      "status": "completed",
      "createdAt": "2026-04-01T10:00:00.000Z"
    },
    {
      "id": "TXN_ID_3",
      "type": "withdrawal",
      "amount": -25,
      "balanceAfter": 55,
      "description": "Withdrawal to Chase (****1234)",
      "status": "completed",
      "createdAt": "2026-03-30T12:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 3,
    "totalPages": 1
  }
}
```

**Test Cases:**
- ✅ Positive amounts for credits, negative for debits
- ✅ Transactions in reverse chronological order
- ✅ Type filter works correctly
- ✅ balanceAfter shows balance after transaction

---

### Scenario 8: Request Withdrawal

**Endpoint:** `POST /wallet/withdraw`

**Request:**
```http
POST http://localhost:3000/api/wallet/withdraw
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "amount": 25.00
}
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "message": "Withdrawal requested successfully",
  "withdrawalId": "WITHDRAWAL_ID",
  "estimatedArrival": "2026-04-05T12:00:00.000Z"
}
```

**Error Cases:**

**No bank linked (400 Bad Request):**
```json
{
  "message": "Please link a bank account first"
}
```

**Amount too low (400 Bad Request):**
```json
{
  "message": "Minimum withdrawal amount is $2"
}
```

**Amount too high (400 Bad Request):**
```json
{
  "message": "Maximum withdrawal amount is $100"
}
```

**Insufficient balance (400 Bad Request):**
```json
{
  "message": "Insufficient available balance"
}
```

**Daily limit exceeded (400 Bad Request):**
```json
{
  "message": "Daily withdrawal limit exceeded. Remaining: $25.00"
}
```

**Test Cases:**
- ✅ Validates min/max amounts
- ✅ Checks available balance
- ✅ Enforces daily limit
- ✅ Requires linked bank account
- ✅ Creates pending transaction
- ✅ Updates pendingWithdrawals
- ✅ Estimated arrival is 3 business days

---

## End-to-End Test Flow

### Complete Referral Journey

1. **User A generates referral code**
   - POST /referral/generate
   - Get code: FIND-ABC123

2. **User A shares link**
   - Link: https://findapp.in/ref/FIND-ABC123

3. **User B signs up with code**
   - POST /referral/track
   - referralCode: FIND-ABC123
   - referredUserId: USER_B_ID

4. **Verify referral tracked**
   - GET /referral/stats (as User A)
   - totalReferrals: 1, pendingReferrals: 1

5. **User B scans first receipt**
   - POST /streak/scan (existing endpoint)
   - Triggers completeReferral()

6. **Verify rewards credited**
   - GET /wallet/balance (as User A)
   - balance increased by $20
   - GET /wallet/balance (as User B)
   - balance increased by $20

7. **Check stats updated**
   - GET /referral/stats (as User A)
   - successfulReferrals: 1, totalEarned: 20

8. **User A requests withdrawal**
   - POST /wallet/withdraw
   - amount: 20

9. **Verify withdrawal created**
   - GET /wallet/withdrawals
   - Status: "pending"

---

## Error Handling Test Cases

### 1. Invalid Authentication
```http
GET http://localhost:3000/api/referral/stats
# No Authorization header
```
**Expected:** 401 Unauthorized

### 2. Invalid Referral Code Format
```http
GET http://localhost:3000/api/referral/validate/INVALID
```
**Expected:** 200 OK with valid: false

### 3. Missing Required Fields
```http
POST http://localhost:3000/api/referral/track
Content-Type: application/json

{
  "referralCode": "FIND-ABC123"
  # Missing referredUserId
}
```
**Expected:** 400 Bad Request

### 4. Invalid Amount Type
```http
POST http://localhost:3000/api/wallet/withdraw
Content-Type: application/json

{
  "amount": "not a number"
}
```
**Expected:** 400 Bad Request

---

## Performance Test Cases

### 1. Concurrent Withdrawal Requests
- Two simultaneous withdrawal requests for same amount
- Should prevent double-spending via optimistic locking

### 2. High Volume Referrals
- 100+ referrals for single user
- Pagination should work smoothly
- Stats calculation should be fast

### 3. Daily Limit Reset
- Make withdrawal at 11:59 PM
- Make another at 12:01 AM
- Daily limit should reset

---

## Postman Collection

Import this collection for easy testing:

```json
{
  "info": {
    "name": "Referral Program API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Referral",
      "item": [
        {
          "name": "Generate Code",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              }
            ],
            "url": "{{baseUrl}}/referral/generate"
          }
        },
        {
          "name": "Get Stats",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              }
            ],
            "url": "{{baseUrl}}/referral/stats"
          }
        },
        {
          "name": "My Referrals",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              }
            ],
            "url": {
              "raw": "{{baseUrl}}/referral/my-referrals?page=1&limit=20",
              "query": [
                {"key": "page", "value": "1"},
                {"key": "limit", "value": "20"}
              ]
            }
          }
        },
        {
          "name": "Validate Code",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              }
            ],
            "url": "{{baseUrl}}/referral/validate/FIND-ABC123"
          }
        },
        {
          "name": "Track Signup",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"referralCode\": \"FIND-ABC123\",\n  \"referredUserId\": \"USER_ID\",\n  \"referredUserName\": \"Jane Doe\",\n  \"source\": \"whatsapp\"\n}"
            },
            "url": "{{baseUrl}}/referral/track"
          }
        }
      ]
    },
    {
      "name": "Wallet",
      "item": [
        {
          "name": "Get Balance",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              }
            ],
            "url": "{{baseUrl}}/wallet/balance"
          }
        },
        {
          "name": "Get Transactions",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              }
            ],
            "url": {
              "raw": "{{baseUrl}}/wallet/transactions?page=1&limit=20",
              "query": [
                {"key": "page", "value": "1"},
                {"key": "limit", "value": "20"}
              ]
            }
          }
        },
        {
          "name": "Request Withdrawal",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"amount\": 25\n}"
            },
            "url": "{{baseUrl}}/wallet/withdraw"
          }
        },
        {
          "name": "Get Withdrawals",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              }
            ],
            "url": "{{baseUrl}}/wallet/withdrawals"
          }
        }
      ]
    }
  ],
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:3000/api"
    },
    {
      "key": "token",
      "value": "YOUR_JWT_TOKEN"
    }
  ]
}
```

---

## Testing Checklist

### Backend API Tests
- [ ] All endpoints return proper status codes
- [ ] Error messages are user-friendly
- [ ] Authentication works on all routes
- [ ] Rate limiting prevents abuse
- [ ] Pagination works correctly
- [ ] Validation catches bad input
- [ ] Database transactions are atomic

### Integration Tests
- [ ] Referral completion triggers on first scan
- [ ] Wallet balance updates correctly
- [ ] Transaction history records all changes
- [ ] Daily limits reset at midnight
- [ ] Concurrent requests handled safely

### Security Tests
- [ ] JWT validation works
- [ ] Self-referral prevented
- [ ] Duplicate referrals prevented
- [ ] SQL injection protection
- [ ] XSS protection in responses
- [ ] Withdrawal double-spending prevented

### Performance Tests
- [ ] Queries optimized with indexes
- [ ] Pagination limits large result sets
- [ ] No N+1 query problems
- [ ] Response times < 500ms for simple queries

---

## Next Steps After Testing

1. **Found bugs?** Document and fix them
2. **All tests pass?** Update frontend API base URLs
3. **Ready for production?** Add monitoring and alerts
4. **Need improvements?** Create GitHub issues

**Status:** Ready for manual testing! 🚀
