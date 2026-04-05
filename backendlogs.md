nt
2026-04-03T07:09:11.877Z DEBUG: Rate limiting bypassed in development mode for: /referral/my-referrals
2026-04-03T07:09:11.879Z DEBUG: Rate limiting bypassed in development mode for: /my-referrals       
2026-04-03T07:09:11.880Z INFO: [referral] My referrals request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71', page: 1, limit: 10 }
2026-04-03T07:09:12.242Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:09:19.886Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:09:58.986Z DEBUG: Rate limiting bypassed in development mode for: /users/send-phone-verification-code
2026-04-03T07:09:59.068Z INFO: [SMS stub] To: +919009785317, Message: Your Adipelli verification code is: 916831. Valid for 5 minutes.
2026-04-03T07:10:08.145Z DEBUG: Rate limiting bypassed in development mode for: /users/verify-phone
2026-04-03T07:10:08.189Z DEBUG: Rate limiting bypassed in development mode for: /users
2026-04-03T07:10:09.339Z INFO: [referral] Signup tracked
Additional Parameters: {
  referralId: new ObjectId('69cf67d0a3d3e8aaecd3a3f3'),
  referrerId: new ObjectId('69c66d013002b6fec16b1e71'),
  referredUserId: '69cf67d0a3d3e8aaecd3a3ec',
  code: 'FIND-KCNP6V'
}
[user] Referral tracking result: {
  success: true,
  message: 'Referral tracked successfully',
  referralId: '69cf67d0a3d3e8aaecd3a3f3'
}
2026-04-03T07:10:09.377Z DEBUG: Rate limiting bypassed in development mode for: /auth
2026-04-03T07:10:09.378Z DEBUG: Rate limiting bypassed in development mode for: /
user in checkUser {
  referralProfile: {
    totalReferrals: 0,
    successfulReferrals: 0,
    totalEarned: 0,
    joinedViaReferral: true,
    welcomeBonusCredited: false,
    referredBy: 'FIND-KCNP6V',
    referredByUserId: '69c66d013002b6fec16b1e71'
  },
  _id: new ObjectId('69cf67d0a3d3e8aaecd3a3ec'),
  authType: 'local',
  role: 'customer',
  userCode: 'cus7805473',
  phone: '+919009785317',
  name: 'Test H',
  emailVerified: false,
  phoneVerified: true,
  local: {
    password: '$2a$10$Ci5O7bQE9OurdOQNQaXDnOmsoQ9IOg2/Os9.hrSqbhd/V3xzr/7km'
  },
  profile: { documents: [], _id: new ObjectId('69cf67d0a3d3e8aaecd3a3ed') },
  preferences: Map(0) {},
  interests: [],
  onboardingCompleted: false,
  history: [],
  inventoryTourViewed: false,
  recentLocations: [],
  createdAt: 2026-04-03T07:10:08.571Z,
  updatedAt: 2026-04-03T07:10:09.253Z,
  __v: 0
} +919009785317
user {
  referralProfile: {
    totalReferrals: 0,
    successfulReferrals: 0,
    totalEarned: 0,
    joinedViaReferral: true,
    welcomeBonusCredited: false,
    referredBy: 'FIND-KCNP6V',
    referredByUserId: '69c66d013002b6fec16b1e71'
  },
  _id: new ObjectId('69cf67d0a3d3e8aaecd3a3ec'),
  authType: 'local',
  role: 'customer',
  userCode: 'cus7805473',
  phone: '+919009785317',
  name: 'Test H',
  emailVerified: false,
  phoneVerified: true,
  local: {
    password: '$2a$10$Ci5O7bQE9OurdOQNQaXDnOmsoQ9IOg2/Os9.hrSqbhd/V3xzr/7km'
  },
  profile: { documents: [], _id: new ObjectId('69cf67d0a3d3e8aaecd3a3ed') },
  preferences: Map(0) {},
  interests: [],
  onboardingCompleted: false,
  history: [],
  inventoryTourViewed: false,
  recentLocations: [],
  createdAt: 2026-04-03T07:10:08.571Z,
  updatedAt: 2026-04-03T07:10:09.253Z,
  __v: 0
}
2026-04-03T07:10:09.641Z DEBUG: Rate limiting bypassed in development mode for: /session
2026-04-03T07:10:09.641Z DEBUG: Rate limiting bypassed in development mode for: /
2026-04-03T07:10:09.718Z INFO: [Login] Session check for user 69cf67d0a3d3e8aaecd3a3ec: Found 1 total sessions, removed 0 expired, 1 active remaining
2026-04-03T07:10:09.719Z INFO: [Login] Active session details:
Additional Parameters: [
  {
    sessionId: '08b0c23a-5b6d-4e57-b8c1-f9aa1b826e17',
    createdAt: 2026-04-03T07:10:09.589Z,
    expireAt: 2026-04-04T07:10:09.589Z,
    device: {
      ip: '10.95.203.57',
      userAgent: 'okhttp/4.12.0',
      deviceId: undefined,
      deviceName: undefined,
      devicePlatform: undefined,
      deviceModel: undefined,
      deviceOS: undefined
    }
  }
]
2026-04-03T07:10:09.868Z INFO: [Login] Found 0 active MongoDB sessions for user 69cf67d0a3d3e8aaecd3a3ec
2026-04-03T07:10:09.868Z INFO: [Login] Found 1 very recent session(s) (likely from /auth route), clearing them before login
2026-04-03T07:10:10.008Z INFO: [Login] Cleared 0 very recent MongoDB session(s)
2026-04-03T07:10:10.009Z INFO: [Login] Cleared very recent sessions, proceeding with login
2026-04-03T07:10:10.097Z INFO: [Session] Persisted session to MongoDB for user 69cf67d0a3d3e8aaecd3a3ec
2026-04-03T07:10:10.100Z INFO: Login successful for user 69cf67d0a3d3e8aaecd3a3ec
2026-04-03T07:10:18.361Z DEBUG: Rate limiting bypassed in development mode for: /users/69cf67d0a3d3e8aaecd3a3ec
2026-04-03T07:10:18.553Z DEBUG: Rate limiting bypassed in development mode for: /users/69cf67d0a3d3e8aaecd3a3ec
2026-04-03T07:10:19.012Z DEBUG: Rate limiting bypassed in development mode for: /categories
2026-04-03T07:10:23.543Z DEBUG: Rate limiting bypassed in development mode for: /users/69cf67d0a3d3e8aaecd3a3ec
2026-04-03T07:10:23.786Z DEBUG: Rate limiting bypassed in development mode for: /users/69cf67d0a3d3e8aaecd3a3ec
2026-04-03T07:10:24.629Z DEBUG: Rate limiting bypassed in development mode for: /categories
2026-04-03T07:10:24.637Z DEBUG: Rate limiting bypassed in development mode for: /ad-campaigns/active
DEBUG: AdCampaign Router Hit: GET /active?audience=customers
2026-04-03T07:10:24.857Z DEBUG: Rate limiting bypassed in development mode for: /users/69cf67d0a3d3e8aaecd3a3ec/recent-locations
2026-04-03T07:10:26.448Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:10:26.453Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:10:26.459Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:10:28.897Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:10:28.902Z DEBUG: Rate limiting bypassed in development mode for: /users/69cf67d0a3d3e8aaecd3a3ec/recent-locations
2026-04-03T07:10:29.228Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:10:33.249Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:10:33.938Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:10:33.969Z DEBUG: Rate limiting bypassed in development mode for: /ad-campaigns/active
DEBUG: AdCampaign Router Hit: GET /active?audience=customers
2026-04-03T07:10:34.929Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:10:34.933Z DEBUG: Rate limiting bypassed in development mode for: /stores/nearby-stores
{
  referralProfile: {
    totalReferrals: 0,
    successfulReferrals: 0,
    totalEarned: 0,
    joinedViaReferral: true,
    welcomeBonusCredited: false,
    referredBy: 'FIND-KCNP6V',
    referredByUserId: '69c66d013002b6fec16b1e71'
  },
  _id: new ObjectId('69cf67d0a3d3e8aaecd3a3ec'),
  authType: 'local',
  role: 'customer',
  userCode: 'cus7805473',
  phone: '+919009785317',
  name: 'Test H',
  emailVerified: false,
  phoneVerified: true,
  profile: { documents: [], _id: new ObjectId('69cf67d0a3d3e8aaecd3a3ed') },
  preferences: Map(0) {},
  interests: [],
  onboardingCompleted: false,
  history: [],
  inventoryTourViewed: false,
  recentLocations: [],
  createdAt: 2026-04-03T07:10:08.571Z,
  updatedAt: 2026-04-03T07:10:09.253Z,
  __v: 0,
  sessionId: '3559097d-6738-4dda-85ff-98440f4ef074'
}
Radius 100000m exceeds Google Places API maximum of 50000m. Capping to 50000m.
2026-04-03T07:10:34.945Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:10:34.951Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available  
2026-04-03T07:10:35.285Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:10:36.287Z DEBUG: Rate limiting bypassed in development mode for: /referral/stats
2026-04-03T07:10:36.289Z DEBUG: Rate limiting bypassed in development mode for: /stats
2026-04-03T07:10:36.290Z INFO: [referral] Stats request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec' }
2026-04-03T07:10:36.293Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:10:36.297Z DEBUG: Rate limiting bypassed in development mode for: /referral/my-referrals
2026-04-03T07:10:36.298Z DEBUG: Rate limiting bypassed in development mode for: /my-referrals       
2026-04-03T07:10:36.298Z INFO: [referral] My referrals request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec', page: 1, limit: 10 }
2026-04-03T07:10:36.491Z INFO: [referral] Generated new referral code
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec', code: 'FIND-4893N7' }
2026-04-03T07:10:36.861Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:10:41.761Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:10:44.199Z DEBUG: Rate limiting bypassed in development mode for: /referral/stats
2026-04-03T07:10:44.202Z DEBUG: Rate limiting bypassed in development mode for: /stats
2026-04-03T07:10:44.202Z INFO: [referral] Stats request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71' }
2026-04-03T07:10:44.206Z DEBUG: Rate limiting bypassed in development mode for: /referral/my-referrals
2026-04-03T07:10:44.209Z DEBUG: Rate limiting bypassed in development mode for: /my-referrals       
2026-04-03T07:10:44.209Z INFO: [referral] My referrals request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71', page: 1, limit: 10 }
2026-04-03T07:10:52.563Z DEBUG: Rate limiting bypassed in development mode for: /referral/stats
2026-04-03T07:10:52.565Z DEBUG: Rate limiting bypassed in development mode for: /stats
2026-04-03T07:10:52.565Z INFO: [referral] Stats request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71' }
2026-04-03T07:10:52.568Z DEBUG: Rate limiting bypassed in development mode for: /referral/my-referrals
2026-04-03T07:10:52.570Z DEBUG: Rate limiting bypassed in development mode for: /my-referrals       
2026-04-03T07:10:52.570Z INFO: [referral] My referrals request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71', page: 1, limit: 10 }
2026-04-03T07:11:21.097Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:11:23.012Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:11:23.018Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:11:23.339Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:11:24.871Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:11:25.014Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:11:31.708Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:11:31.711Z DEBUG: Rate limiting bypassed in development mode for: /stores/69c81e5d3002b6fec16b23a0
2026-04-03T07:11:31.954Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:11:32.336Z DEBUG: Rate limiting bypassed in development mode for: /reviews/store/69c81e5d3002b6fec16b23a0
get by stoer called
storeId 69c81e5d3002b6fec16b23a0
2026-04-03T07:11:32.842Z DEBUG: Rate limiting bypassed in development mode for: /inventories/store/69c81e5d3002b6fec16b23a0
2026-04-03T07:11:32.855Z DEBUG: Rate limiting bypassed in development mode for: /favorites/check/69c81e5d3002b6fec16b23a0
2026-04-03T07:11:33.421Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:11:33.423Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:11:33.433Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:11:34.135Z DEBUG: Rate limiting bypassed in development mode for: /streak/status/69c81e5d3002b6fec16b23a0
2026-04-03T07:11:34.175Z DEBUG: Rate limiting bypassed in development mode for: /streak/history/69c81e5d3002b6fec16b23a0
2026-04-03T07:11:34.179Z DEBUG: Rate limiting bypassed in development mode for: /streak/status/69c81e5d3002b6fec16b23a0
2026-04-03T07:11:34.184Z DEBUG: Rate limiting bypassed in development mode for: /streak/history/69c81e5d3002b6fec16b23a0
2026-04-03T07:11:34.187Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:11:34.456Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:16:07.022Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:16:07.210Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:16:20.772Z DEBUG: Rate limiting bypassed in development mode for: /streak/scan
2026-04-03T07:16:20.779Z DEBUG: Rate limiting bypassed in development mode for: /scan
Bucket has uniform bucket-level access enabled - using bucket-level permissions
File uploaded successfully (Signed URL): https://storage.googleapis.com/cart-sync/receipt-scans/1775200581378-sohuo.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775805400&Signature=fwYofpFukov8nk3aRS6O7Q%2FOPtxJB4p2E35AvLesX7ljVcqHGj0uWAijEmzgDQFT4FJtNEi9dufzHTRrpKcWaBKl5SUn%2FPRfat9Obm%2Bn9rfJrgMyCqW8NfQPJkbmXNkegR4Pfr7ttWwaJU9XjUg3A%2B01ZMnsgYrENl7sU39v2hMYy5F5QHTA1ruxYHlIQMy4ddkqjpWoQDuGegiNRDsBmyBCsYoG1zu4%2Fg3O0EkP0ZjpoFSr%2F4KO0ryv4ORFl7eMQXe7iw5Bp86oKFTl%2FFqwddcdj9p5d3mBO4Z4on%2ByNdwrPYYtI73PfSxIRx0FByV%2FNyAFoQg5zG0mCJlxy8bM%2FQ%3D%3D
2026-04-03T07:17:10.432Z ERROR: [ReceiptAI] Request timeout
Additional Parameters: { model: 'gemini-2.5-flash', timeout: '30s' }
2026-04-03T07:17:10.433Z WARN: [ReceiptAI] Model failed
Additional Parameters: {
  model: 'gemini-2.5-flash',
  error: Error: Gemini API request timed out after 30 seconds (model: gemini-2.5-flash)
      at requestModel (C:\Users\lenovo\source\repos\adipelli\apps\service-backend\src\services\src\receiptAIService.ts:364:13)
      at processTicksAndRejections (node:internal/process/task_queues:103:5)
      at async analyzeReceipt (C:\Users\lenovo\source\repos\adipelli\apps\service-backend\src\services\src\receiptAIService.ts:437:22)
      at async C:\Users\lenovo\source\repos\adipelli\apps\service-backend\src\controller\src\streak.ts:326:22
}
2026-04-03T07:17:19.149Z WARN: [ReceiptAI] Model failed
Additional Parameters: {
  model: 'gemini-2.0-flash',
  error: Error: Gemini request failed (429): {
    "error": {
      "code": 429,
      "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0, model: gemini-2.0-flash\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0, model: gemini-2.0-flash\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0, model: gemini-2.0-flash\nPlease retry in 41.589902079s.",
      "status": "RESOURCE_EXHAUSTED",
      "details": [
        {
          "@type": "type.googleapis.com/google.rpc.Help",
          "links": [
            {
              "description": "Learn more about Gemini API quotas",
              "url": "https://ai.google.dev/gemini-api/docs/rate-limits"
            }
          ]
        },
        {
          "@type": "type.googleapis.com/google.rpc.QuotaFailure",
          "violations": [
            {
              "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_input_token_count",
              "quotaId": "GenerateContentInputTokensPerModelPerMinute-FreeTier",
              "quotaDimensions": {
                "location": "global",
                "model": "gemini-2.0-flash"
              }
            },
            {
              "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",
              "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",
              "quotaDimensions": {
                "location": "global",
                "model": "gemini-2.0-flash"
              }
            },
            {
              "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",
              "quotaId": "GenerateRequestsPerDayPerProjectPerModel-FreeTier",
              "quotaDimensions": {
                "location": "global",
                "model": "gemini-2.0-flash"
              }
            }
          ]
        },
        {
          "@type": "type.googleapis.com/google.rpc.RetryInfo",
          "retryDelay": "41s"
        }
      ]
    }
  }

      at requestModel (C:\Users\lenovo\source\repos\adipelli\apps\service-backend\src\services\src\receiptAIService.ts:327:11)
      at processTicksAndRejections (node:internal/process/task_queues:103:5)
      at async analyzeReceipt (C:\Users\lenovo\source\repos\adipelli\apps\service-backend\src\services\src\receiptAIService.ts:437:22)
      at async C:\Users\lenovo\source\repos\adipelli\apps\service-backend\src\controller\src\streak.ts:326:22
}
2026-04-03T07:17:19.287Z ERROR: [StreakService] Failed to save rejected scan E11000 duplicate key error collection: test.receiptscans index: normalizedTxnId_1_storeId_1_receiptData.receiptDate_1 dup key: { normalizedTxnId: null, storeId: ObjectId('69c81e5d3002b6fec16b23a0'), receiptData.receiptDate: null }
Additional Parameters: [object Object]
MongoServerError: E11000 duplicate key error collection: test.receiptscans index: normalizedTxnId_1_storeId_1_receiptData.receiptDate_1 dup key: { normalizedTxnId: null, storeId: ObjectId('69c81e5d3002b6fec16b23a0'), receiptData.receiptDate: null }
    at InsertOneOperation.handleOk (C:\Users\lenovo\source\repos\adipelli\node_modules\.pnpm\mongodb@6.20.0\node_modules\mongodb\src\operations\insert.ts:79:13)
    at tryOperation (C:\Users\lenovo\source\repos\adipelli\node_modules\.pnpm\mongodb@6.20.0\node_modules\mongodb\src\operations\execute_operation.ts:290:26)
    at processTicksAndRejections (node:internal/process/task_queues:103:5)
    at async executeOperation (C:\Users\lenovo\source\repos\adipelli\node_modules\.pnpm\mongodb@6.20.0\node_modules\mongodb\src\operations\execute_operation.ts:119:12)
    at async Collection.insertOne (C:\Users\lenovo\source\repos\adipelli\node_modules\.pnpm\mongodb@6.20.0\node_modules\mongodb\src\collection.ts:294:12)
2026-04-03T07:18:08.879Z DEBUG: Rate limiting bypassed in development mode for: /streak/scan
2026-04-03T07:18:08.885Z DEBUG: Rate limiting bypassed in development mode for: /scan
Bucket has uniform bucket-level access enabled - using bucket-level permissions
File uploaded successfully (Signed URL): https://storage.googleapis.com/cart-sync/receipt-scans/1775200689249-mww838.jpg?GoogleAccessId=cart-sync-owner%40cart-sync-owner.iam.gserviceaccount.com&Expires=1775805494&Signature=bONtYuGDl4G6gGpfpScST9Bx%2F5fsWyQ8kqKLmgH%2BKnjnuSV7BXAos3fPwkik8zeztZMNzSwy9Sh0CM7f2AbIb%2FP1iS1Clk1pQg4BSX1vSFrWAiukl2%2FM99laBvEPV1OjuhvhdMLB8jDfuynNdKaqoDzubYEc8Vn453ifIiIdL0o7s28s%2F1gzArPPDQ%2B26VR1M6LtjpmeXZ4j%2BUu5ZEznsCR5S7P7HlhF6VN9ICzw95GPjHD8OezBAXcowKJW%2BYcegm%2FAh346ojg3h1EhkHut2jI3jN%2BZsMWTddN987tHEF%2FKtgaeBzuLTFqiG2h3VRngqZPghqt0K7hUEVDOkA2F2A%3D%3D       
2026-04-03T07:18:32.435Z DEBUG: [ReceiptAI] Raw response from model
Additional Parameters: {
  model: 'gemini-2.5-flash',
  contentLength: 1087,
  contentPreview: '{\n' +
    '  "storeName": "NIRBHAY COFFEE",\n' +
    '  "merchantAddress": "221 S. State St. Ann Arbor, MI 48104",\n' +
    '  "transactionId": "987123",\n' +
    '  "transactionIdLabel": "TRAN#",\n' +
    '  "receiptDate": "2026-03-04",\n' +
    '  "receiptTime": "22:32",\n' +
    '  "subtotal": 228.00,\n' +
    '  "tax": 15.96,\n' +
    '  "totalAmount": 243.96,\n' +
    '  "paymentMethod": "Cash",\n' +
    '  "items": [\n' +
    '    {\n' +
    '      "name": "Single-Origin Coffee Beans (1lb)",\n' +
    '      "quantity": 2,\n' +
    '      "price": 34.00\n' +
    '    },\n' +
    '    {\n' +
    '      "name": "Cold Brew Coffee Growler",\n' +
    '      "quantity": 3,\n' +
    '      "p',
  finishReason: 'STOP'
}
2026-04-03T07:18:32.450Z INFO: [ReceiptAI] Receipt analyzed successfully
Additional Parameters: {
  model: 'gemini-2.5-flash',
  storeName: 'NIRBHAY COFFEE',
  confidence: 0.95
}
2026-04-03T07:18:33.647Z INFO: [wallet] Credited wallet
Additional Parameters: {
  userId: '69c66d013002b6fec16b1e71',
  amount: 20,
  type: 'referral_bonus',
  newBalance: 20,
  transactionId: new ObjectId('69cf69c9a3d3e8aaecd3a473')
}
2026-04-03T07:18:33.716Z INFO: [wallet] Credited wallet
Additional Parameters: {
  userId: '69cf67d0a3d3e8aaecd3a3ec',
  amount: 20,
  type: 'welcome_bonus',
  newBalance: 20,
  transactionId: new ObjectId('69cf69c9a3d3e8aaecd3a476')
}
2026-04-03T07:18:34.018Z INFO: [referral] Referral completed and rewards credited
Additional Parameters: {
  referralId: new ObjectId('69cf67d0a3d3e8aaecd3a3f3'),
  referrerId: new ObjectId('69c66d013002b6fec16b1e71'),
  referredUserId: '69cf67d0a3d3e8aaecd3a3ec',
  referrerReward: 20,
  referredReward: 20
}
2026-04-03T07:18:34.019Z INFO: [StreakService] Referral rewards credited on first scan
Additional Parameters: {
  userId: '69cf67d0a3d3e8aaecd3a3ec',
  referrerReward: 20,
  referredReward: 20
}
2026-04-03T07:18:40.411Z DEBUG: Rate limiting bypassed in development mode for: /streak/status/69c81e5d3002b6fec16b23a0
2026-04-03T07:18:40.418Z DEBUG: Rate limiting bypassed in development mode for: /streak/history/69c81e5d3002b6fec16b23a0
2026-04-03T07:18:40.422Z DEBUG: Rate limiting bypassed in development mode for: /streak/history/69c81e5d3002b6fec16b23a0
2026-04-03T07:18:40.428Z DEBUG: Rate limiting bypassed in development mode for: /streak/status/69c81e5d3002b6fec16b23a0
2026-04-03T07:18:40.436Z DEBUG: Rate limiting bypassed in development mode for: /streak/status/69c81e5d3002b6fec16b23a0
2026-04-03T07:18:40.555Z DEBUG: Rate limiting bypassed in development mode for: /streak/history/69c81e5d3002b6fec16b23a0
2026-04-03T07:18:40.559Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:18:41.018Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:18:47.329Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:18:47.383Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:18:48.403Z DEBUG: Rate limiting bypassed in development mode for: /streak/status/69c81e5d3002b6fec16b23a0
2026-04-03T07:18:48.409Z DEBUG: Rate limiting bypassed in development mode for: /streak/history/69c81e5d3002b6fec16b23a0
2026-04-03T07:18:48.420Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:18:48.646Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:18:50.039Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:18:50.337Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:18:50.342Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:18:50.345Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available  
2026-04-03T07:18:52.026Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:18:52.190Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:18:53.708Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:18:53.713Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:18:54.088Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:18:54.673Z DEBUG: Rate limiting bypassed in development mode for: /referral/stats
2026-04-03T07:18:54.677Z DEBUG: Rate limiting bypassed in development mode for: /stats
2026-04-03T07:18:54.677Z INFO: [referral] Stats request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec' }
2026-04-03T07:18:54.682Z DEBUG: Rate limiting bypassed in development mode for: /referral/my-referrals
2026-04-03T07:18:54.685Z DEBUG: Rate limiting bypassed in development mode for: /my-referrals
2026-04-03T07:18:54.686Z INFO: [referral] My referrals request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec', page: 1, limit: 10 }
2026-04-03T07:18:54.690Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:18:55.061Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:18:59.429Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:19:01.375Z DEBUG: Rate limiting bypassed in development mode for: /referral/stats
2026-04-03T07:19:01.378Z DEBUG: Rate limiting bypassed in development mode for: /stats
2026-04-03T07:19:01.378Z INFO: [referral] Stats request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71' }
2026-04-03T07:19:01.381Z DEBUG: Rate limiting bypassed in development mode for: /referral/my-referrals
2026-04-03T07:19:01.384Z DEBUG: Rate limiting bypassed in development mode for: /my-referrals       
2026-04-03T07:19:01.384Z INFO: [referral] My referrals request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71', page: 1, limit: 10 }
2026-04-03T07:19:23.094Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:19:23.102Z DEBUG: Rate limiting bypassed in development mode for: /wallet/balance
2026-04-03T07:19:23.105Z DEBUG: Rate limiting bypassed in development mode for: /balance
2026-04-03T07:19:23.106Z INFO: [wallet] Balance request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71' }
2026-04-03T07:19:23.111Z DEBUG: Rate limiting bypassed in development mode for: /wallet/transactions
2026-04-03T07:19:23.114Z DEBUG: Rate limiting bypassed in development mode for: /transactions       
2026-04-03T07:19:23.115Z INFO: [wallet] Transactions request
Additional Parameters: {
  userId: '69c66d013002b6fec16b1e71',
  page: 1,
  limit: 20,
  type: undefined
}
2026-04-03T07:19:23.402Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:19:26.873Z DEBUG: Rate limiting bypassed in development mode for: /wallet/balance
2026-04-03T07:19:26.875Z DEBUG: Rate limiting bypassed in development mode for: /balance
2026-04-03T07:19:26.875Z INFO: [wallet] Balance request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71' }
2026-04-03T07:19:26.877Z DEBUG: Rate limiting bypassed in development mode for: /wallet/transactions
2026-04-03T07:19:26.879Z DEBUG: Rate limiting bypassed in development mode for: /transactions       
2026-04-03T07:19:26.880Z INFO: [wallet] Transactions request
Additional Parameters: {
  userId: '69c66d013002b6fec16b1e71',
  page: 1,
  limit: 20,
  type: undefined
}
2026-04-03T07:19:29.853Z DEBUG: Rate limiting bypassed in development mode for: /wallet/balance
2026-04-03T07:19:29.855Z DEBUG: Rate limiting bypassed in development mode for: /balance
2026-04-03T07:19:29.856Z INFO: [wallet] Balance request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71' }
2026-04-03T07:19:29.858Z DEBUG: Rate limiting bypassed in development mode for: /wallet/transactions
2026-04-03T07:19:29.861Z DEBUG: Rate limiting bypassed in development mode for: /transactions       
2026-04-03T07:19:29.862Z INFO: [wallet] Transactions request
Additional Parameters: {
  userId: '69c66d013002b6fec16b1e71',
  page: 1,
  limit: 20,
  type: undefined
}
2026-04-03T07:19:31.403Z DEBUG: Rate limiting bypassed in development mode for: /wallet/balance
2026-04-03T07:19:31.405Z DEBUG: Rate limiting bypassed in development mode for: /balance
2026-04-03T07:19:31.406Z INFO: [wallet] Balance request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71' }
2026-04-03T07:19:31.409Z DEBUG: Rate limiting bypassed in development mode for: /wallet/transactions
2026-04-03T07:19:31.412Z DEBUG: Rate limiting bypassed in development mode for: /transactions       
2026-04-03T07:19:31.412Z INFO: [wallet] Transactions request
Additional Parameters: {
  userId: '69c66d013002b6fec16b1e71',
  page: 1,
  limit: 20,
  type: undefined
}
2026-04-03T07:19:58.694Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:19:58.698Z DEBUG: Rate limiting bypassed in development mode for: /referral/my-referrals
2026-04-03T07:19:58.699Z DEBUG: Rate limiting bypassed in development mode for: /my-referrals       
2026-04-03T07:19:58.700Z INFO: [referral] My referrals request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71', page: 1, limit: 10 }
2026-04-03T07:19:58.703Z DEBUG: Rate limiting bypassed in development mode for: /referral/stats     
2026-04-03T07:19:58.705Z DEBUG: Rate limiting bypassed in development mode for: /stats
2026-04-03T07:19:58.705Z INFO: [referral] Stats request
Additional Parameters: { userId: '69c66d013002b6fec16b1e71' }
2026-04-03T07:19:58.881Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:20:07.160Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:20:08.847Z DEBUG: Rate limiting bypassed in development mode for: /referral/stats
2026-04-03T07:20:08.849Z DEBUG: Rate limiting bypassed in development mode for: /stats
2026-04-03T07:20:08.849Z INFO: [referral] Stats request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec' }
2026-04-03T07:20:08.955Z DEBUG: Rate limiting bypassed in development mode for: /referral/my-referrals
2026-04-03T07:20:08.957Z DEBUG: Rate limiting bypassed in development mode for: /my-referrals
2026-04-03T07:20:08.957Z INFO: [referral] My referrals request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec', page: 1, limit: 10 }
2026-04-03T07:20:13.158Z DEBUG: Rate limiting bypassed in development mode for: /wallet/balance
2026-04-03T07:20:13.161Z DEBUG: Rate limiting bypassed in development mode for: /balance
2026-04-03T07:20:13.162Z INFO: [wallet] Balance request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec' }
2026-04-03T07:20:13.172Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:20:13.182Z DEBUG: Rate limiting bypassed in development mode for: /wallet/transactions
2026-04-03T07:20:13.184Z DEBUG: Rate limiting bypassed in development mode for: /transactions
2026-04-03T07:20:13.184Z INFO: [wallet] Transactions request
Additional Parameters: {
  userId: '69cf67d0a3d3e8aaecd3a3ec',
  page: 1,
  limit: 20,
  type: undefined
}
2026-04-03T07:20:13.676Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:20:31.061Z DEBUG: Rate limiting bypassed in development mode for: /referral/my-referrals
2026-04-03T07:20:31.063Z DEBUG: Rate limiting bypassed in development mode for: /my-referrals
2026-04-03T07:20:31.064Z INFO: [referral] My referrals request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec', page: 1, limit: 10 }
2026-04-03T07:20:31.066Z DEBUG: Rate limiting bypassed in development mode for: /referral/stats     
2026-04-03T07:20:31.068Z DEBUG: Rate limiting bypassed in development mode for: /stats
2026-04-03T07:20:31.069Z INFO: [referral] Stats request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec' }
2026-04-03T07:20:31.071Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:20:31.369Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:20:41.357Z DEBUG: Rate limiting bypassed in development mode for: /referral/my-referrals
2026-04-03T07:20:41.359Z DEBUG: Rate limiting bypassed in development mode for: /my-referrals
2026-04-03T07:20:41.360Z INFO: [referral] My referrals request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec', page: 1, limit: 10 }
2026-04-03T07:20:41.364Z DEBUG: Rate limiting bypassed in development mode for: /referral/stats     
2026-04-03T07:20:41.365Z DEBUG: Rate limiting bypassed in development mode for: /stats
2026-04-03T07:20:41.365Z INFO: [referral] Stats request
Additional Parameters: { userId: '69cf67d0a3d3e8aaecd3a3ec' }
2026-04-03T07:20:44.190Z DEBUG: Rate limiting bypassed in development mode for: /notifications/unread-count
2026-04-03T07:20:44.287Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
2026-04-03T07:20:44.502Z DEBUG: Rate limiting bypassed in development mode for: /coupons/available
