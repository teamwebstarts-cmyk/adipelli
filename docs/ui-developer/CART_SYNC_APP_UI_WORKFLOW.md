# Cart Sync app — UI workflow & screen map

**Audience:** UI/UX designers and front-end developers working on the **Cart Sync** (store / owner) React Native app.  
**Source of truth:** `apps/cart-sync/App.tsx`, `apps/cart-sync/AppTabs.tsx`, and screen folders under `apps/cart-sync/screens/`.  
**Last reviewed:** 2026-04-10.

---

## What this app is

Cart Sync is the **store-side** app: **dashboard**, **inventory**, **cart** (ordering / replenishment), **purchase history**, **store setup**, **alerts**, and **settings** (profile). Owners run day-to-day operations here; customers use **Find** to discover the same stores and participate in programs like **Coffee Streak**.

---

## High-level navigation model

| Layer | Role |
|--------|------|
| **Root stack** | Onboarding, auth (including email verification + reset password), then main app |
| **Bottom tabs** | **5 visible tabs** in the bar: Home, Inventory, **Cart** (center emphasis), Purchases, Profile |
| **Extra tab routes** | **`store-setup`** and **`alerts`** are **Tab** screens but **not** shown in the custom `BottomBar` — reached from **Settings**, **Dashboard**, or push deep links |
| **Stack overlays** | Coupons, Coffee Streak program + activity + scanner, store ads creator, help/legal |

```mermaid
flowchart TB
  subgraph entry [App entry]
    Splash[Splash — min ~4s + session]
    OB[Onboarding]
    SI[Sign in / Sign up]
    EV[Email verification]
    FP[Forget / Reset password]
  end
  subgraph tabsVisible [Bottom bar — 5 tabs]
    H[Home — Dashboard]
    I[Inventory]
    C[Cart]
    PH[Purchase history]
    SET[Settings — Profile]
  end
  subgraph tabsHidden [Tabs without bar icon]
    ST[Store setup wizard]
    AL[Alerts / Notifications]
  end
  subgraph stack [Stack-only screens]
    CS[Coupon scanner / redemptions]
    CSP[Coffee Streak Program]
    CSH[Coffee Streak History — Activity]
    SRS[Streak reward scanner]
    AD[Store ad creator]
    HC[Help / Contact / Legal]
  end
  Splash --> OB
  Splash --> SI
  SI --> EV
  SI --> tabsVisible
  OB --> SI
  SET --> ST
  SET --> AL
  SET --> CS
  SET --> CSP
  H --> AL
  H --> I
  H --> C
  H --> PH
  CSP --> CSH
  CSP --> SRS
```

---

## Entry & auth flow

1. **Splash** enforces a **minimum duration** (~4s) and waits for session + onboarding flag.
2. **Logged out, onboarding not done:** `Onboarding` → user eventually lands on `sign-in` / `sign-up`.
3. **Logged out, onboarding done:** `sign-in`.
4. **Logged in:** `AppTabs` (tabs). Push `store_approved` triggers auth refresh for live UI updates.
5. **Auth transitions:** `SessionContext` resets stack to `sign-in` or `AppTabs` when login state flips.

```mermaid
stateDiagram-v2
  [*] --> Splash
  Splash --> Onboarding: logged out, first install
  Splash --> SignIn: logged out, onboarding complete
  Splash --> AppTabs: logged in
  Onboarding --> SignIn
  SignUp --> EmailVerification: if required
  EmailVerification --> SignUp
  ForgetPassword --> ResetPassword
  ResetPassword --> SignIn
```

---

## Bottom tabs

### Visible in `BottomBar` (5)

| Tab route | Screen | Primary content & purpose |
|-----------|--------|---------------------------|
| `home` | `screens/Dashboard` | Store health snapshot: inventory/cart/purchase shortcuts, low stock signals, ads, **open alerts**, navigate into **Inventory / Cart / Purchase history** tabs, **store setup** when incomplete |
| `inventory` | `screens/Inventory` | Product list, stock, charts, margin hooks; **store setup** entry when needed |
| `cart` | `screens/Cart` | Store cart line items, checkout-style flows; badge shows **item qty** (API + AsyncStorage fallback) |
| `purchase-history` | `screens/PurchaseHistory` | Past purchases, charts, receipt scan modal; setup prompts |
| `profile` | `screens/Settings` | **Settings hub** (not a minimal profile only): store tools, Coffee Streak, coupons, notifications tab link, legal, logout |

### Registered but not in bottom bar icons

| Tab route | Screen | How users get there |
|-----------|--------|---------------------|
| `store-setup` | `screens/StoreSetup` | Dashboard / Inventory / Cart / Purchase history / Settings when setup incomplete or “manage store” |
| `alerts` | `screens/Notifications` | `navigation.navigate('AppTabs', { screen: 'alerts' })` from Dashboard header, Settings, or push |

**Note:** Deep-link tab switching from inside `AppTabs` was disabled to avoid navigation update loops; push handling uses parent `navigate('AppTabs', { screen, params })`.

---

## Stack screens (every route in `App.tsx`)

| Route name | Screen | What the user sees / does |
|------------|--------|---------------------------|
| `Onboarding` | `Onboarding` | First-run |
| `sign-in` | `Auth/SignIn` | Login |
| `sign-up` | `Auth/SignUp` | Registration |
| `email-verification` | `Auth/EmailVerification` | Verify email |
| `forget-password` | `Auth/ForgotPassword` | Request reset |
| `verify-otp` | `Auth/VerifyOtp` | Enter reset code |
| `create-new-password` | `Auth/CreateNewPassword` | Set new password after OTP |
| `AppTabs` | `AppTabs` | Main shell |
| `CouponScanner` | `CouponScanner` | Scan/issue coupons |
| `CouponRedemptions` | `CouponRedemptions` | Redemption list; link back to scanner |
| `CoffeeStreakProgram` | `CoffeeStreakProgram` | Owner **Coffee Streak** dashboard: toggle, aliases, stats, **Activity** + **Scan** (barcode) entry |
| `CoffeeStreakHistory` | `CoffeeStreakHistory` | **Activity** with tabs: active streaks, rewards, today’s scans (paginated) |
| `StreakRewardScanner` | `StreakRewardScanner` | Camera **barcode** scan to redeem customer reward |
| `StoreAdCreator` | `StoreAdCreator` | Create / manage store ad creative |
| `HelpCenter` | `HelpCenter` | Help |
| `ContactSupport` | `ContactSupport` | Support |
| `TermsService` | `TermsService` | Terms |
| `PrivacyPolicy` | `PrivacyPolicy` | Privacy |

---

## Settings (`screens/Settings`) — menu-style links

The **Profile** tab is effectively **Settings**. Representative navigation targets (see codebase for full list):

- **Manage store** → `store-setup` tab  
- **Coupon scanner** / **Coupon redemptions**  
- **Coffee Streak Program** → stack `CoffeeStreakProgram`  
- **Notifications** → `AppTabs` → `alerts`  
- **Help center**, **Contact support**, **Privacy**, **Terms**  
- **Logout** → `sign-in`

Store **managers** share the same tabs as owners; **Manage store** may be restricted by role in UI logic.

---

## Typical operational journeys

```mermaid
flowchart TB
  subgraph daily [Daily ops]
    D[Dashboard]
    D --> I[Inventory]
    D --> CA[Cart]
    D --> PH[Purchase history]
    I --> CH[Stock / charts]
    CA --> ORD[Order / submit flows]
  end
  subgraph growth [Marketing & programs]
    D --> AD[Store ad creator]
    SET[Settings]
    SET --> CSP[Coffee Streak Program]
    CSP --> ACT[Activity — History]
    CSP --> SCAN[Barcode scanner]
  end
  subgraph setup [Setup]
    SET --> SU[Store setup wizard]
    PH --> SU
    I --> SU
  end
```

---

## Data & API touchpoints (for UI expectations)

| Area | Main hooks / services | Notes for UI |
|------|------------------------|--------------|
| Dashboard | `useDashboardQuery`, `useInventoryMarginQuery`, `inventoryService`, `cartService`, `storeService`, `adCampaignService`, `notificationService` | Skeleton loaders; pull-to-refresh; cart events |
| Cart | `useCartQuery`, `cartService`, local storage fallback | Badge syncs qty to tab bar |
| Session | `SessionContext`, `useAuth`, `useSession` | Store + user; prefetch cart/inventory when ready |
| Coffee Streak | `services/streak.ts` | Dashboard, toggle, lists, barcode redeem |
| Global feedback | `FeedbackSystem` | API errors surfaced in UI |

**Tech:** React Query (`QueryClientProvider`), SSE and other services under `apps/cart-sync/services/`.

---

## How Cart Sync connects to **Find**

| Topic | Cart Sync (this app) | Find (customer) |
|--------|----------------------|-----------------|
| **Catalog & stock** | Source of truth for inventory and cart | Read-only discovery; product/station surfaces |
| **Coffee Streak** | Configure program, aliases, **Activity** lists, **barcode redemption** | Customer **receipt scan**, streak UI per store |
| **Store verification** | Setup / verification flows | Only verified / partner behavior as enforced by API |
| **Ads** | `StoreAdCreator`, dashboard promos | Customer may see campaigns on Find home |

Both apps authenticate against the same backend; **roles** differ (customer vs store user).

```mermaid
sequenceDiagram
  participant O as Store owner (Cart Sync)
  participant B as Backend
  participant C as Customer (Find)
  O->>B: Enable Coffee Streak, set aliases
  C->>B: Open streak + upload receipt
  B->>B: Validate receipt / date / duplicate
  B->>C: Streak status + history
  O->>B: Open Activity APIs / scan barcode redeem
  B->>O: Lists + confirmation
```

---

## Layout note for UI polish

`AppTabs` sets `tabBarStyle: { bottom: 140 }` to leave room for the floating **Cart** button and safe area — when redesigning the tab bar, keep **hit targets** and **overlap** with content in mind (`components/BottomBar`).

---

## Files to open first (implementation)

- Navigation: `apps/cart-sync/App.tsx`, `apps/cart-sync/AppTabs.tsx`
- Tab chrome: `apps/cart-sync/components/BottomBar/index.tsx`
- Dashboard: `apps/cart-sync/screens/Dashboard/index.tsx`
- Settings hub: `apps/cart-sync/screens/Settings/index.tsx`

---

## Cross-reference

Deep product/engineering context for Coffee Streak: `docs/agent-memory/COFFEE_STREAK_CONTEXT.md`.  
Customer app screen map: **[Find — UI workflow](./FIND_APP_UI_WORKFLOW.md)**.
