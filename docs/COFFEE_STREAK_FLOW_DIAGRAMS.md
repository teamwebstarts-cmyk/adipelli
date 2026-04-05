# Coffee Streak Flow Diagrams

**Feature:** Coffee Streak Reward
**Scope:** How the feature moves through FIND, Cart-Sync, Service Backend, and Web Admin
**Status:** Reference only — no code changes
**Last Updated:** 2026-03-27

## 1. What Each App Does

| App | Responsibility | What You Implement There |
|---|---|---|
| FIND | Customer-facing receipt scan and streak UI | Coffee Streak screen, receipt camera, reward status, streak history |
| Cart-Sync | Owner-side support flow | Optional owner/store support views, if needed for store-side visibility |
| Service Backend | Business rules and validation | Receipt AI call, streak logic, duplicate checks, models, routes, notifications |
| Web Admin | Admin monitoring and control | Analytics, flagged receipts, partner store management |
| Web Warehouse | Not part of the core Coffee Streak flow | Leave untouched unless you add warehouse-specific reporting |
| Web Manufacturer | Not part of the core Coffee Streak flow | Leave untouched unless you add manufacturer-specific reporting |

## 2. High-Level System Flow

```mermaid
flowchart LR
    A[Customer in FIND] --> B[Take receipt photo]
    B --> C[Send image to Service Backend]
    C --> D[OpenRouter AI Vision]
    D --> E[Structured JSON response]
    E --> F[Backend validation]
    F --> G{Valid?}
    G -- Yes --> H[Increment streak]
    H --> I{Day 7?}
    I -- Yes --> J[Create streak reward coupon]
    I -- No --> K[Return updated streak status]
    G -- No --> L[Return rejection reason]
    J --> M[Reward appears in FIND Rewards tab]
    J --> N[Admin analytics / logs]
```

## 3. User Flow

```mermaid
flowchart TD
    A[Open FIND app] --> B[Open Coffee Streak area]
    B --> C[See streak progress]
    C --> D[Tap Scan Today's Receipt]
    D --> E[Open camera]
    E --> F[Capture receipt photo]
    F --> G[Preview / retake]
    G --> H[Submit receipt]
    H --> I[Backend checks AI result]
    I --> J{Accepted?}
    J -- Yes --> K[Streak day increases]
    K --> L[Show success screen]
    L --> M[Return to Dashboard / Rewards]
    J -- No --> N[Show rejection reason]
    N --> D
```

### User experience checkpoints

- The user sees streak progress in FIND before scanning.
- The user captures one receipt photo.
- The app shows a processing state while the backend validates the receipt.
- The app returns a success or failure message that explains what happened.

## 4. Owner / Store Flow

```mermaid
flowchart TD
    A[Store sells coffee] --> B[Receipt is printed]
    B --> C[Customer scans receipt in FIND]
    C --> D[Backend matches store]
    D --> E{Partner store?}
    E -- Yes --> F[Receipt eligible for streak validation]
    E -- No --> G[Reject receipt]
    F --> H[Owner/store analytics updated]
    H --> I[Optional Cart-Sync visibility]
```

### Owner-side behavior

- The store does not need to generate QR codes for the AI-first plan.
- The owner only needs to be in the partner store list in the backend.
- If you add owner dashboards, Cart-Sync is where that lives.

## 5. Backend Data Flow

```mermaid
sequenceDiagram
    participant U as FIND User
    participant F as FIND App
    participant B as Service Backend
    participant A as OpenRouter AI Vision
    participant M as MongoDB
    participant N as Notification Service

    U->>F: Take receipt photo
    F->>B: Upload image / submit request
    B->>A: Send image + extraction prompt
    A-->>B: Structured JSON response
    B->>B: Validate store, date, transactionId, coffee item
    B->>M: Check duplicate and save ReceiptScan/StreakRecord
    B->>N: Send success / reward notification if needed
    B-->>F: Return receipt result + streak status
    F-->>U: Show success or rejection message
```

## 6. Data Objects That Move Through The System

### AI extraction payload

```json
{
  "storeName": "MOBIL",
  "merchantAddress": "35336 FORD ROAD WESTLAND MI 48185",
  "transactionId": "PREPAY CR #05",
  "transactionIdLabel": "PREPAY CR",
  "receiptDate": "2026-03-20",
  "receiptTime": "12:27:40 AM",
  "subtotal": 20.0,
  "tax": 0.0,
  "totalAmount": 20.0,
  "paymentMethod": "PREPAID CARD",
  "items": [
    {
      "name": "PREPAY CR #05",
      "quantity": 1,
      "price": 20.0
    }
  ],
  "loyaltyProgram": "EM Rewards",
  "coffeeDetected": null,
  "confidence": 0.95,
  "evidence": [
    "MOBIL in header",
    "35336 FORD ROAD WESTLAND MI 48185 as merchant address"
  ],
  "missingFields": [],
  "alternateCandidates": [
    {
      "label": "Invoice #",
      "value": "923234",
      "reason": "Lower priority than receipt identifier"
    }
  ],
  "notes": "No coffee-related items detected."
}
```

### Backend validation result

```json
{
  "valid": true,
  "reason": null,
  "streakDay": 5,
  "todayScanned": true,
  "duplicate": false,
  "partnerStore": true,
  "rewardIssued": false,
  "nextAction": "show_success"
}
```

## 7. What To Build In Each App

### FIND

- Coffee Streak dashboard card
- Coffee Streak detail screen
- Scan receipt camera screen
- Success/failure result states
- Rewards tab integration

### Cart-Sync

- Optional store-side visibility screens
- Optional troubleshooting or receipt support flows
- Do not add new logic unless the owner flow needs it

### Service Backend

- Receipt AI service
- Streak record model
- Receipt scan model
- Validation routes
- Duplicate prevention
- Reward issuance logic
- Notification triggers

### Web Admin

- Flagged receipt list
- Streak analytics dashboard
- Partner store management
- Manual review actions

## 8. Implementation Order

```mermaid
flowchart TD
    A[1. Backend models and routes] --> B[2. AI receipt extraction service]
    B --> C[3. FIND scan and streak screens]
    C --> D[4. Reward and history UI]
    D --> E[5. Web Admin analytics / review]
    E --> F[6. Optional Cart-Sync support views]
```

### Recommended order in practice

1. Service Backend first.
2. FIND app second.
3. Web Admin third.
4. Cart-Sync only if you need owner-side screens.
5. Ignore Web Warehouse and Web Manufacturer for this feature unless the scope changes.

## 9. End-To-End Summary

1. Customer buys coffee.
2. FIND captures the receipt photo.
3. Service Backend sends the image to the AI Vision model.
4. AI returns structured receipt JSON.
5. Backend validates the receipt and updates streak state.
6. FIND shows success or rejection.
7. On Day 7, the reward is issued and appears in Rewards.
8. Web Admin can monitor flagged cases and analytics.

## 10. Notes

- This file is documentation only.
- No source code, app logic, or existing docs were changed.
- The diagrams use Mermaid so they can be rendered in Markdown viewers that support Mermaid.