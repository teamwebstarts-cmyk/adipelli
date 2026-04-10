# Find app — UI workflow & screen map

**Audience:** UI/UX designers and front-end developers working on the **Find** (customer) React Native app.  
**Source of truth:** `apps/find/App.tsx`, `apps/find/AppTabs.tsx`, and screen folders under `apps/find/screens/`.  
**Last reviewed:** 2026-04-10.

---

## What this app is

Find is the **customer-facing** app: discover nearby stores (“stations”), open store and product detail, manage **rewards**, **wallet**, **referrals**, **Coffee Streak** receipt scans, **favorites**, and **in-app notifications** (including smart nearby). It talks to the same **service-backend** as Cart Sync; stores manage inventory and programs in Cart Sync, while customers interact here.

---

## High-level navigation model

| Layer | Role |
|--------|------|
| **Root stack** | Onboarding, auth, post-signup steps, then everything else as pushable screens |
| **Bottom tabs** | Only **3** tabs: **Home**, **Rewards**, **Profile** (custom `BottomBar`) |
| **Stack overlays** | Product, store, maps, streak, scanner, legal, wallet, etc. sit **above** tabs so back behavior is correct |

**Important:** **Notifications** are **not** a tab. Users reach them from the **bell** on **Home** → stack screen `alerts`.

```mermaid
flowchart TB
  subgraph entry [App entry]
    Splash[Splash / auth check]
    OB[Onboarding]
    SI[Sign in / Sign up / Forgot password]
    AV[Age verification]
    IS[Interest selection]
  end
  subgraph tabs [Bottom tabs]
    H[Home — Dashboard]
    R[Rewards]
    P[Profile]
  end
  subgraph stack [Common stack destinations]
    AL[Alerts / Notifications]
    SP[Station profile]
    CS[Coffee Streak]
    SR[Scan receipt]
    PD[Product details]
    SS[Search]
    MAP[Map / Location / Navigate]
    FAV[Favorites]
    WAL[Wallet]
    REF[Referral / Referral history]
    DR[Digital receipts]
    LEGAL[Help / Terms / Privacy / Contact]
  end
  Splash --> OB
  Splash --> SI
  SI --> AV
  AV --> IS
  IS --> tabs
  SI --> tabs
  H --> AL
  H --> SS
  H --> MAP
  H --> SP
  SP --> CS
  CS --> SR
  SP --> PD
  P --> FAV
  P --> WAL
  P --> REF
  P --> AL
  R --> DR
```

---

## Entry & auth flow

1. **Splash** (~2.5s minimum) while session and onboarding flags load.
2. **Logged out:** `Onboarding` first time, or `sign-in` if onboarding was already seen (non–Expo Go).
3. **Logged in, onboarding incomplete:** `AgeVerification` → `InterestSelection` → main app.
4. **Logged in, complete:** `AppTabs` (tabs).
5. **Session invalidation:** global handler resets navigation to `sign-in`.

```mermaid
stateDiagram-v2
  [*] --> Splash
  Splash --> Onboarding: not logged in, first visit
  Splash --> SignIn: not logged in, seen onboarding
  Splash --> AgeVerification: logged in, onboarding incomplete
  Splash --> AppTabs: logged in, onboarding complete
  SignIn --> AppTabs: success
  AgeVerification --> InterestSelection
  InterestSelection --> AppTabs
```

---

## Bottom tabs (always visible when inside `AppTabs`)

| Tab route | Screen | Primary content & purpose |
|-----------|--------|---------------------------|
| `home` | `screens/Dashboard` | Nearby stations, categories, location picker, search entry, AdMob banner (non–Expo Go), smart-nearby sync hook, links to map / station / product flows |
| `rewards` | `screens/Rewards` | Rewards & offers hub; ties to digital receipts |
| `profile` | `screens/Profile` | Avatar, name/contact, **menu list** (favorites, wallet, referral, rewards shortcut, notifications toggle row, legal, help) |

Tab badges: **Rewards** coupon-style badge is currently disabled (rework); **notifications** unread count is surfaced via the **Home** header bell (service: in-app notifications).

---

## Stack screens (every registered route — short notes)

Routes are declared in `App.tsx`. Names are what `navigation.navigate('...')` uses.

| Route name | Screen | What the user sees / does |
|------------|--------|---------------------------|
| `Onboarding` | `Onboarding` | First-run marketing / entry to sign-in |
| `sign-in` | `Auth/SignIn` | Email/phone login |
| `sign-up` | `Auth/SignUp` | Registration |
| `forgot-password` | `Auth/ForgotPassword` | Password recovery |
| `AgeVerification` | `Onboarding/AgeVerification` | Age gate |
| `InterestSelection` | `Onboarding/InterestSelection` | Interest prefs before main app |
| `AppTabs` | `AppTabs` | Tab shell |
| `station-profile` | `StattionProfile` | **Store detail:** info, products, directions, **open Coffee Streak** for that store |
| `coffee-streak` | `CoffeeStreak` | Streak progress for a store, history, CTA to scan |
| `scan-receipt` | `CoffeeStreak/ScanReceipt` | Camera/upload receipt → submit to backend |
| `ProductDetails` / `product-details` | `Product` | Product detail (aliases for same screen) |
| `favorites` | `Favorites` | Saved stations; map + list |
| `product-availability` | `ProductAvailability` | Where a product is available |
| `location-select` | `Location/LocationSelectScreen` | Pick / confirm location |
| `map-location` | `Location/MapLocationScreen` | Map browse; can open station profile |
| `navigation-screen` | `Location/NavigationScreen` | Turn-by-turn style route (origin/destination params) |
| `search-screen` | `SearchScreen` | Global search → station or product availability / UPC |
| `upc-scanner` | `UPCScanner` | Barcode scan for product lookup |
| `Rewards` / `rewards` | `Rewards` | Same rewards screen (duplicate route names) |
| `digital-receipts` | `DigitalReceipts` | Receipt list / detail context |
| `profile` | `Profile` | Stack copy of profile (if navigated by name) |
| `alerts` | `Notifications` | **In-app notification list**; special rendering for `smart_nearby` |
| `HelpCenter` | `HelpCenter` | Help articles / FAQ style |
| `ContactSupport` | `ContactSupport` | Contact support |
| `TermsAndConditions` | `TermsAndConditions` | Legal |
| `PrivacyPolicy` | `PrivacyPolicy` | Legal |
| `referral` | `Referral` | Invite & earn (v2 flow: signup + receipt) |
| `ReferralHistory` | `ReferralHistory` | Past referral activity |
| `wallet` | `Wallet` | Wallet balance / actions; links toward referral |

**Orphan / not in navigator:** `screens/Sync/index.tsx` (offline sync demo UI) exists in the repo but is **not** registered in `App.tsx` — not part of the shipped navigation graph unless wired later.

---

## Typical user journeys (UI-relevant)

```mermaid
flowchart LR
  subgraph discover [Discover]
    D[Home]
    D --> S[Search]
    D --> M[Map]
    D --> L[Location select]
    M --> SP[Station profile]
    S --> SP
    S --> PA[Product availability]
    PA --> PD[Product details]
  end
  subgraph streak [Coffee Streak]
    SP --> CS[Coffee streak]
    CS --> SCAN[Scan receipt]
  end
  subgraph account [Account & growth]
    P[Profile tab]
    P --> FAV[Favorites]
    P --> WAL[Wallet]
    P --> REF[Referral]
    REF --> RH[Referral history]
  end
```

1. **Find a store:** Home → station card or map → **Station profile** → optional **Navigate**.
2. **Coffee Streak:** Station profile → **Coffee Streak** → **Scan receipt** (camera/upload).
3. **Product:** Home cards / search → **Product availability** or **Product details**; **UPC scanner** from search.
4. **Rewards:** Tab **Rewards**; **Digital receipts** from rewards area; profile also links to Rewards tab.
5. **Referral & wallet:** Profile → **Wallet** ↔ **Referral** ↔ **ReferralHistory**.

---

## Data & API touchpoints (for UI expectations)

| Area | Main services (under `apps/find/services/`) | Notes for UI |
|------|---------------------------------------------|--------------|
| Home / stations | `storeService`, `locationService`, `categoryService`, `adCampaignService` | Lists, distance, categories; age-filtered categories/stations |
| Notifications | `notificationService` | Unread count; `syncSmartNearby` after nearby load → creates **smart_nearby** rows |
| Coffee Streak | `streak.ts` | Per-store status, scan upload, history |
| Session | `session` / `sessionManager` | User profile, logout, invalidation |
| Favorites | `favorite` | Saved stores |
| Wallet / referral | `wallet`, `referral` | Program-specific copy and states |
| Push | `pushNotification` | Tap → navigate if `data.screen` is set (coupon deep link to rewards commented out) |

---

## How Find connects to **Cart Sync** (conceptual)

| Topic | Find (customer) | Cart Sync (store) |
|--------|-----------------|-------------------|
| **Store & products** | Browse verified stores, ads, inventory-driven surfaces | Owns catalog, inventory, cart operations |
| **Coffee Streak** | Join streak per store, **scan receipts** | Enable/configure program, **Activity** lists, **barcode redemption** at counter |
| **Notifications** | Sees smart nearby + generic in-app | Store approval push can refresh owner session |
| **Accounts** | Customer users | Store owner / staff users |

Shared **backend** enforces streak rules (date, duplicates, aliases, coffee detection). UI on Find should assume **failure messages** from API are user-facing (rejection reasons).

---

## Files to open first (implementation)

- Navigation: `apps/find/App.tsx`, `apps/find/AppTabs.tsx`
- Chrome / shell: `apps/find/components/BottomBar/index.tsx`, `apps/find/components/Header/index.tsx`
- Home: `apps/find/screens/Dashboard/index.tsx`

---

## Diagram: Information density by main surface

```mermaid
mindmap
  root((Find app))
    Home
      Nearby list
      Categories
      Location
      Search
      Ads
      Alerts entry
    Rewards
      Offers
      Digital receipts link
    Profile
      Identity
      Favorites
      Wallet
      Referral
      Notifications prefs
      Legal
    Stack
      Store detail
      Product
      Maps
      Streak + scan
      Support
```

This document pairs with **[Cart Sync — UI workflow](./CART_SYNC_APP_UI_WORKFLOW.md)** for the owner app and cross-app features (especially Coffee Streak).
