# FIND App — Age-Restricted Categories: Disclaimer Research & Implementation Guide

**Document purpose:** Single reference for product, design, and engineering on **where and how** to surface **alcohol / tobacco / smoke-related** disclaimers in the Finder (customer) app, aligned with **US-oriented** expectations. This is **not legal advice**; counsel should review copy and placement before launch.

**Status:** Research and recommendations only — no code changes implied by this file alone.

---

## 1. Executive summary

- **Business goal:** Make clear that Adipelli **does not promote** restricted products; listings exist because **partner stores** sell them. Disclaimers reduce **user confusion** and support a defensible **good-faith** posture when showing categories or store metadata.
- **Design goal:** Reuse the structure of your two reference graphics (primary warning → three info pillars → legal / Surgeon General band → footer) but **adapt for mobile**: compact chips, optional bottom sheet, stacked cards (not literal three-column desktop layouts on narrow screens).
- **Technical hook:** The Finder app already centralizes **keyword-based** age-restricted category detection and **minor filtering** in `apps/find/services/ageRestriction.ts`. Extending **disclosure UI** should reuse `isCategoryAgeRestricted()` (or a shared successor) so behavior stays consistent with filtering.
- **Critical product gap:** Code comments and logic use **18+** for “minor” checks; **US federal retail expectations** for alcohol and tobacco are **21+** for purchase. Aligning **copy**, **filters**, and **age threshold** requires an explicit product/legal decision (see §5).

---

## 2. Reference materials — image A: Alcohol Sales Disclaimer

**Visual hierarchy (from provided asset and description)**

| Region | Content |
|--------|---------|
| **Header** | Warning triangle; title **“Alcohol Sales Disclaimer”**; subtitle *“Legal requirements and compliance guidelines for convenience stores”*. |
| **Primary banner** | Light red/pink surface, red border; **21+** badge; bold line: *“You must be 21 years or older to purchase alcohol”*. |
| **Three cards** | **ID Verification** — government-issued photo ID; acceptable forms listed. **Prohibited Sales** — minors, intoxicated persons, third-party for minors. **Store Compliance** — staff training, liquor license, local hours. |
| **Legal notice block** | Dark blue panel; bullets on illegality of sale to under-21, penalties, right to refuse without ID, local ordinances. |
| **Footer** | Adipelli branding; “Powered by Adipelli”. |

**Mobile adaptation notes**

- The **three-column** layout maps to **one column**: three stacked cards or an accordion.
- The **dark legal notice** maps to a **collapsible “Legal notice”** section or the bottom of a **modal / bottom sheet** (“Full disclaimer”).
- Keep the **21+** motif as a **chip** or small badge for scanability.

---

## 3. Reference materials — image B: Tobacco and Smoke Products

**Visual hierarchy**

| Region | Content |
|--------|---------|
| **Header** | Title **“Tobacco and Smoke Products”**; flanking warning triangles; **“IMPORTANT DISCLAIMER”** in red caps. |
| **Three cards** | **Age Verification** (21+, valid ID). **Health Warning** (cancer, heart, respiratory; harm to others). **Legal Compliance** (federal/state/local laws). |
| **Surgeon General’s Warning** | Full-width **yellow** band with border; heading **“SURGEON GENERAL'S WARNING”**; standard warning text about lung cancer, heart disease, emphysema, pregnancy; quitting reduces risk. |
| **Footer** | “Powered by Adipelli”; *“For more information, contact your local health department or visit smokefree.gov”*. |

**Regulatory / copy note (non-exhaustive)**

- **Surgeon General’s warnings** on **cigarette packaging and advertising** are highly **prescribed** in US law (specific rotations and formats for manufacturers and certain ads). A **general health warning** in an app listing is a different context; **do not assume** cigarette-pack verbatim text is required or sufficient for a marketplace UI — **legal review** is essential.
- Pointing users to **smokefree.gov** (as in your mock) is a reasonable **public-health** pointer; keep it as optional footer microcopy if counsel approves.

---

## 4. US context (high level — not legal advice)

**Alcohol**

- Retail sale of beverage alcohol is **primarily state and local** (ABC boards, licensing, hours, dry counties). **Minimum purchase age** for alcohol under federal conditioning is **21**.
- **ID expectations** and **refusal rights** are standard retail themes; your reference copy matches common clerk-training themes.

**Tobacco / smoke / vape**

- Federal **minimum age of sale** for covered tobacco products is **21** (Tobacco 21). States and localities can add stricter rules.
- **FDA** enforces restrictions on sale and distribution of tobacco products; compliance obligations apply to **retailers** and **certain online sellers** in specific ways. A **directory / discovery app** that does not sell or ship tobacco still benefits from **clear disclaimers** that **purchase legality occurs at the retail location** under **ID** and **local law**.

**Takeaway for product copy**

- Prefer language such as: **“21+ only. Valid government ID may be required at pickup. Availability and sale rules are determined by the store and local law.”**
- Avoid implying Adipelli **verifies age** at purchase unless you actually implement a regulated flow.

---

## 5. Codebase map (Finder)

### 5.1 Central logic: `ageRestriction.ts`

File: `apps/find/services/ageRestriction.ts`

- **`AGE_RESTRICTED_KEYWORDS`** — substring match on category names (`alcohol`, `beer`, `wine`, `tobacco`, `vape`, `smoke`, `hookah`, etc.).
- **`isMinor(user)`** — treats missing age as adult; **`age < 18`** ⇒ minor.
- **`isCategoryAgeRestricted(name)`** — keyword scan.
- **`filterCategoriesForUser` / `filterStationsForUser` / `filterProductsForUser`** — **hide** restricted items for minors.

**Implication:** Any **“21+ disclaimer”** shown to adults should **not** contradict the fact that minors currently see **filtered** lists. For **logged-out** users, decide policy: treat as unknown age (show disclaimer but not listings, or show listings with disclaimer — product decision).

### 5.2 Dashboard and onboarding

- `apps/find/screens/Dashboard/index.tsx` — imports `filterCategoriesForUser` / `filterStationsForUser`; builds **displayed category** list.
- `apps/find/screens/Onboarding/InterestSelection.tsx` — filters categories for minors.

**Suggestion:** When rendering a category pill or chip that survives filtering (adult user), if `isCategoryAgeRestricted(category.name)` → show **small 21+ / warning affordance** and wire **tap → bottom sheet** with short + full disclaimer.

### 5.3 Shared types

- `packages/shared-types/src/category.ts` — `ICategory` has `name`, `type`, `icon`, `bgGradient` (no disclaimer-specific fields today).

**Future optional fields (admin or migration):** `disclaimerType: 'alcohol' | 'tobacco' | null` or `ageRestriction: '21' | 'none'` to reduce false positives from keyword matching — **schema change** needs explicit approval per project rules.

---

## 6. Where to showcase disclaimers (ranked)

| Priority | Surface | Behavior | Rationale |
|----------|---------|----------|-----------|
| **P0** | **Category row** (horizontal pills on Dashboard) | **Icon or “21+” chip** on restricted categories; **tap opens** `AgeRestrictedDisclaimerSheet` | User sees warning **before** drilling into stores. |
| **P0** | **First entry** into a restricted category (session or per-install) | **Non-blocking bottom sheet** once: short copy + link “Full disclaimer” | Mimics retail “signage” moment without repeating every time if dismissed (store preference). |
| **P1** | **Station / store card** | If `station.categories` includes restricted label → **subtle ribbon** or second-line **meta** (“21+ items may be sold — ID required in store”) | Ties disclaimer to **physical retail**, which is where law applies. |
| **P1** | **Station detail / shop profile** | **Collapsible** “Alcohol” / “Tobacco” disclaimer blocks matching your two templates (stacked cards + legal footer) | Enough space for **Surgeon General-style** band for tobacco **if** counsel approves exact text. |
| **P2** | **Product list / product row** (if visible in Finder) | Trailing **warning icon** + one line | Only if product category/name is reliable; avoid clutter. |
| **P2** | **Settings → Legal** | Static **“Age-restricted categories”** FAQ entry | Supports support tickets and transparency. |

**Avoid**

- **Tiny-only icons** without label for accessibility — combine with text or `accessibilityLabel`.
- **Wall of text** on every card — use **progressive disclosure** (chip → sheet → full legal).

---

## 7. UI specification (aligned with `DESIGN.md`)

Reference: repo root `DESIGN.md` (tokens: `error` `#DC2626`, `warning` `#F59E0B`, surfaces `#FFFFFF`, radius 18–24 for sheets).

### 7.1 Compact chip (category / card)

- **Label:** `21+` or `ID may be required`
- **Colors:** `error` border or text on neutral surface; or `warning` for softer emphasis
- **Touch target:** min **44×44** pt for tappable chip (`ui-mobile` skill)
- **Accessibility:** `accessibilityLabel` e.g. “Age restricted category, 21 plus, opens disclaimer”

### 7.2 Bottom sheet (short)

- **Header:** contextual (“Alcohol listings” / “Tobacco and smoke products”)
- **Body:** 2–3 sentences from **Age Verification + Legal Compliance** columns of your mocks
- **Primary button:** “Got it” (dismiss)
- **Secondary:** “Full disclaimer” → scrollable long content

### 7.3 Full disclaimer (tobacco path)

- Stack **three cards** (Age / Health / Legal)
- **Surgeon General band:** use `warning` token background with dark text; **high contrast** (see WCAG notes in `ui-mobile` skill)
- Footer: smokefree.gov line + “Powered by Adipelli” per brand guidelines

### 7.4 Full disclaimer (alcohol path)

- Top **red-tinted** banner (semantic `error` at low opacity background)
- Three stacked sections: ID / Prohibited / Compliance
- **Dark “Legal notice”** block at bottom (use `primaryDark` or `#0F172A` text on light — avoid white-on-white)

---

## 8. Detection and data strategy

1. **Phase A — No schema change:** Use `isCategoryAgeRestricted()` for any UI keyed off **category name**; mirror keywords for **product** `category` field if shown.
2. **Phase B — Admin curated:** Add optional flags on categories from **cart-sync / backend** so **“Smoke shop”** vs **“Smoke detectors”** false positives are reduced (if needed).
3. **Phase C — Product name:** Only if necessary, apply keyword list to **product title** with **allowlist** to prevent noise.

---

## 9. Age threshold: 18 vs 21 (action item)

| Current code | US retail expectation for alcohol/tobacco purchase |
|--------------|-----------------------------------------------------|
| `isMinor`: **&lt; 18** | **21** is the federal minimum purchase age for these products |

**Recommendation:** Treat this as a **product + legal** ticket: either (a) raise the minor cutoff to **21** for **restricted categories only**, or (b) keep **18** for other features but **never show** restricted categories to anyone **under 21** (stricter). **Do not** show “21+ disclaimer” to users you still treat as **non-minors** at 18–20 if listings are visible — that is inconsistent and confusing.

---

## 10. Suggested implementation phases (engineering)

1. **Design review** — Pick P0 surfaces; finalize copy with counsel.
2. **Components** — `AgeRestrictedBadge`, `AgeRestrictedDisclaimerSheet` (variant: `alcohol` | `tobacco`).
3. **Wire** — Dashboard category pills + station cards using `isCategoryAgeRestricted`.
4. **Telemetry** — Optional: disclaimer shown / dismissed (privacy-safe).
5. **QA** — Minor account: **no** restricted categories/stations; adult: badge + sheet; VoiceOver labels.

---

## 11. Copy bank (from your reference graphics — draft only)

**Alcohol — short**

- You must be **21+** to purchase alcohol where permitted. **Valid ID** may be required at the store. Adipelli does not sell alcohol.

**Alcohol — bullets (legal notice style)**

- Sale or furnishing alcohol to anyone under **21** is illegal.
- Penalties can include fines, license actions, and criminal sanctions against **retailers**.
- Stores may **refuse** sale without valid ID.
- **Local** rules may further restrict hours and locations.

**Tobacco — short**

- **21+** only. Tobacco and nicotine products can harm health; **valid ID** may be required at the store.

**Tobacco — health (generic, pending legal review)**

- Smoking and secondhand smoke are linked to serious disease; quitting reduces risk.

**Footer**

- For resources: **smokefree.gov** (if approved).

---

## 12. Open questions for legal / product

- Exact **minimum age** for **visibility** of restricted categories in the app (18 vs 21 vs region-based).
- Whether **Surgeon General** exact text is appropriate for this **UI context** or should be shortened to a **general health warning**.
- **Logged-out** user behavior.
- **Multi-state** stores: any need for **jurisdiction** copy later.

---

## 13. References (official / authoritative starting points)

- U.S. FDA — Tobacco 21 and tobacco product regulations: `https://www.fda.gov/tobacco-products`
- HHS / **smokefree.gov**: `https://smokefree.gov`
- Federal Register entries on tobacco sale age rules (search “Prohibition of Sale of Tobacco Products to Persons Younger Than 21 Years of Age”)

---

*End of document — last updated 2026-04-04*
