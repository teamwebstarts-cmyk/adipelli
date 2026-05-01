# ADIPELLI DESIGN SYSTEM v2
# AI Agent Knowledge Base — Full UI/UX Design Specification
# Feed this entire file before building any screen.
# This is the single source of truth for all visual, interaction,
# and structural decisions across the Adipelli platform.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 0 — PRODUCT CONTEXT & THINKING FRAMEWORK
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 0.1 What This Product Is

Adipelli is a closed-loop retail engagement platform for the US market.
It connects shoppers, stores, and operators in one loop:

  SHOPPER LOOP:
  Discover deals → Shop locally → Scan receipt → Earn rewards
  → Unlock better offers → Repeat

  MERCHANT LOOP:
  See demand → Run campaigns → Sync purchases → Measure loyalty
  → Optimize offers → Grow

TWO APPS, ONE BACKEND:

  find         = B2C shopper app  (discovery + loyalty + rewards)
  cart-sync    = B2B merchant app (operations + inventory + sync)

## 0.2 Who The Users Are

  FIND APP USERS (US Shoppers):
  - Deal-seeking, rewards-driven consumers
  - Age range: 22–45 (primary), mobile-first behavior
  - Motivation: save money, earn rewards, discover local stores
  - Behavior: fast scanners, low patience, respond to visual reward cues
  - Trust triggers: progress visibility, instant feedback, clear value

  CART-SYNC USERS (US Store Operators):
  - Store owners, managers, warehouse staff
  - Motivation: run store efficiently, grow repeat customers
  - Behavior: task-focused, data-hungry, operationally confident
  - Trust triggers: clear status, real-time data, no ambiguity

## 0.3 Core Design Thinking Framework

  PRINCIPLE 1 — UTILITY-FIRST CLARITY
  Every screen serves exactly one primary job.
  No decorative complexity. No feature dumping.
  Ask: "What is the ONE thing this screen must accomplish?"

  PRINCIPLE 2 — REWARD FAST SCANNERS
  US mobile users decide in under 2 seconds whether to engage.
  The most important information must be readable in one glance.
  Hierarchy must be felt, not searched for.

  PRINCIPLE 3 — ONE DOMINANT ACTION PER VIEW
  One primary CTA per viewport.
  Never compete for the user's attention with equal-weight actions.
  Everything else is secondary or tertiary.

  PRINCIPLE 4 — PROGRESSIVE DISCLOSURE
  Show only what matters right now.
  Reveal detail on demand (tap/expand/sheet).
  Never front-load complexity.

  PRINCIPLE 5 — MOTION EXPLAINS, NOT DECORATES
  Every animation must communicate a state change.
  If removing an animation breaks no meaning, remove it.
  Reward moments are the exception — celebrate them.

  PRINCIPLE 6 — TRUST AT EVERY TRANSITION
  Every async action needs a loading state.
  Every failure needs a recovery path.
  Every success needs a confirmation.
  Never leave a user wondering what happened.

  PRINCIPLE 7 — EMOTIONAL SPLIT BY APP
  find       = warm, exciting, discovery-driven, reward-celebrating
  cart-sync  = confident, precise, operational, status-first

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 1 — COLOR SYSTEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 1.1 Brand Color Tokens (EXACT — DO NOT MODIFY)

  PRIMARY GREEN FAMILY:
  primary:          #166534
  primaryLight:     #15803D
  primaryDark:      #14532D

  ACCENT ORANGE FAMILY:
  accent:           #EA580C
  accentLight:      #F97316

  SEMANTIC COLORS:
  success:          #16A34A
  warning:          #F59E0B
  error:            #DC2626
  info:             #0EA5E9
  highlight:        #7C3AED   ← RESTRICTED USE ONLY

  NEUTRAL SURFACES:
  bgPrimary:        #F6F8F7
  bgSecondary:      #F1F5F9
  bgTertiary:       #F8FAFC
  surface:          #FFFFFF
  borderDefault:    #E2E8F0
  borderSubtle:     #EEF2F7

  TEXT HIERARCHY:
  textPrimary:      #111827
  textPrimaryAlt:   #0F172A
  textSecondary:    #6B7280
  textSecondaryAlt: #64748B
  textMuted:        #94A3B8
  textMutedAlt:     #9CA3AF
  textOnPrimary:    #FFFFFF
  textOnAccent:     #FFFFFF

## 1.2 Color Role Logic (HOW Each Color Is Used)

  #166534 primary:
  → Main CTA button backgrounds
  → Header/navigation backgrounds
  → Active tab indicators
  → Brand identity surfaces
  → Confirmed/earned reward states

  #15803D primaryLight:
  → Pressed/hover states on primary elements
  → Secondary green surfaces
  → Progress fill (loyalty tier bars)

  #14532D primaryDark:
  → Header gradient endpoint (bottom)
  → Deep emphasis surfaces
  → Dark card header strips

  #EA580C accent:
  → Streak badges and flame indicators
  → Urgency deal tags ("ENDS SOON")
  → Reward claim buttons (special moments only)
  → High-demand alerts in cart-sync
  → Active progress bar fill (streaks, challenges)

  #F97316 accentLight:
  → Gradient endpoint for streak/reward bars
  → Lighter orange tags and highlights

  #16A34A success:
  → Receipt scan confirmed
  → Reward successfully earned
  → Coupon successfully clipped
  → Stock in healthy range (cart-sync)
  → Sync completed (cart-sync)

  #F59E0B warning:
  → Coupon expiring within 24 hours
  → Limited stock warning
  → Streak at risk notification
  → Pending approval states

  #DC2626 error:
  → Scan failed / receipt invalid
  → Expired coupon state
  → Out of stock (cart-sync)
  → Form validation errors
  → Destructive action confirmation

  #0EA5E9 info:
  → Onboarding tips and hints
  → System information notifications
  → Sync status information (cart-sync)
  → How-to helper text

  #7C3AED highlight:
  → VIP / exclusive offer badge ONLY
  → Special campaign featured label ONLY
  → NEVER used for navigation, CTAs, or backgrounds

## 1.3 Approved Gradient Combinations

  HEADER BACKGROUND:
  linearGradient(['#166534', '#14532D'], direction: top→bottom)
  Use: Primary app headers, nav bar background

  WALLET HERO CARD:
  linearGradient(['#166534', '#15803D'], direction: 135deg)
  Optional overlay: rgba(255,255,255,0.06) texture

  STREAK / REWARD PROGRESS BAR:
  linearGradient(['#EA580C', '#F97316'], direction: left→right)
  Use: Streak progress fill, challenge completion bars

  URGENCY DEAL BADGE:
  linearGradient(['#EA580C', '#DC2626'], direction: left→right)
  Use: "Ends in 2 hours" / "Last 3 left" labels only

  SECTION FADE SEPARATOR:
  linearGradient(['#F6F8F7', '#FFFFFF'], direction: top→bottom)
  Height: 20–24px
  Use: Visual breathing room between major sections

  RULE: No gradient outside this approved list without updating this file.

## 1.4 Color Priority Rules (Decision Order)

  1. Green (#166534) = default for all primary actions and brand identity
  2. Orange (#EA580C) = reserved for reward energy and urgency moments
  3. Semantic colors = used only for their exact state meaning
  4. Purple (#7C3AED) = exclusive/VIP only, maximum 1 instance per screen
  5. NEVER invent a new brand color without updating this file

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 2 — TYPOGRAPHY SYSTEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 2.1 Font Stack

  React Native system font stack (platform default).
  iOS:     SF Pro (system)
  Android: Roboto (system)
  Hierarchy is controlled through SIZE + WEIGHT + COLOR + SPACING.
  No decorative or custom fonts. Clarity over personality.

## 2.2 Complete Type Scale

  DISPLAY — Hero KPI numbers, wallet balances, streak counts:
    fontSize:      28–36
    fontWeight:    800–900
    color:         #111827 (on white) / #FFFFFF (on green)
    letterSpacing: -0.5 to -1 (tight, premium feel)
    lineHeight:    1.1
    use:           Points total, reward amount, streak day count

  SCREEN TITLE — Page headings:
    fontSize:      18–22
    fontWeight:    800
    color:         #FFFFFF (on green header) / #0F172A (on white)
    letterSpacing: -0.2
    lineHeight:    1.2
    use:           "My Wallet", "Nearby Deals", "Dashboard"

  SECTION TITLE — Card headers, group labels:
    fontSize:      15–18
    fontWeight:    700
    color:         #111827
    letterSpacing: 0
    lineHeight:    1.3
    use:           "Today's Deals", "Active Tasks", "Recent Purchases"

  CARD TITLE — Primary readable content:
    fontSize:      14–15
    fontWeight:    600
    color:         #111827
    letterSpacing: 0
    lineHeight:    1.4
    use:           Store name, deal title, product name

  SUPPORTING BODY — Descriptions, secondary detail:
    fontSize:      12–13
    fontWeight:    500
    color:         #6B7280
    letterSpacing: 0
    lineHeight:    1.5
    use:           Deal descriptions, helper text, sublabels

  META / BADGE / CHIP — Tags, timestamps, status labels:
    fontSize:      9–11
    fontWeight:    700
    color:         Matches semantic state color
    letterSpacing: 0.3–0.5
    lineHeight:    1.2
    textTransform: UPPERCASE (status chips only)
    use:           "ACTIVE", "EXPIRES TODAY", "LOW STOCK"

  BUTTON LABEL:
    fontSize:      14–15
    fontWeight:    700
    color:         #FFFFFF (primary) / #166534 (outlined)
    letterSpacing: 0.1
    lineHeight:    1

## 2.3 Typography Rules (Non-Negotiable)

  RULE 1: One Display or Screen Title maximum per viewport.
  RULE 2: KPI/reward numbers ALWAYS use Display scale. Make numbers feel like
          a reveal — they are the emotional core of the loyalty UX.
  RULE 3: Supporting text weight NEVER exceeds its parent section title weight.
  RULE 4: UPPERCASE reserved for status chips only (ACTIVE, EXPIRED, PENDING).
  RULE 5: Tight negative letterSpacing (-0.5 to -1) on Display numbers only
          — creates premium financial-app feel.
  RULE 6: Never let muted text (#94A3B8) carry critical information. It is for
          decorative metadata only (timestamps, footnotes).

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 3 — SPACING, LAYOUT & GRID
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 3.1 Spacing Scale

  BASE UNIT: 8px

  4px   = micro  (icon-to-label gap, badge inner padding)
  8px   = xs     (inline row element gap)
  12px  = sm     (card inner padding — tight variant)
  16px  = md     (standard card padding, screen horizontal padding)
  20px  = lg     (between stacked card sections)
  24px  = xl     (section separation)
  32px  = 2xl    (major section breaks, header-to-content gap)
  48px  = 3xl    (large vertical breathing zones)

  SCREEN HORIZONTAL PADDING:     16px (universal, both apps)
  CARD PADDING:                  16px horizontal / 14–16px vertical
  CARD PADDING (dense/cart-sync):12px horizontal / 12px vertical
  BENTO GRID GAP:                10–12px
  LIST ROW GAP:                  0 (divider handles separation)
  BETWEEN HORIZONTAL SCROLL ITEMS: 12px

## 3.2 Bento Grid Layout System

  WHAT IS BENTO GRID:
  A layout inspired by Japanese bento boxes. Content organized in
  modular asymmetric blocks — one large hero item + smaller supporting
  cells. Proven by Apple, Google, Samsung, Microsoft in their UIs.
  Creates visual rhythm, improves scanability, reduces cognitive load.

  BENTO RULES FOR ADIPELLI:

  Full-width cell (12 cols):
  → Hero cards, primary feature areas, full-width deal banners

  Half-width cells (6 cols each, 2-column bento):
  → KPI pairs (points | coupons), (active carts | alerts)
  → Quick action pairs

  One-third cells (4 cols each, 3-column bento):
  → Quick action triplets, small stat clusters

  BENTO CELL SPECS:
    gap:          10–12px
    borderRadius: matches card radius (16px standard)
    minHeight:    80px (KPI cell) / 140px (hero cell) / 100px (standard)

  FIND HOME SCREEN BENTO STRUCTURE:
  ┌────────────────────────────────┐
  │         HEADER (full)          │  56px + statusBar
  ├────────────────────────────────┤
  │      HERO CARD (full-width)    │  180–200px
  ├─────────────────┬──────────────┤
  │   KPI CELL A    │  KPI CELL B  │  90–100px each
  │  (Points Total) │ (Coupons)    │
  ├────────────────────────────────┤
  │   DEALS HORIZONTAL SCROLLER    │  card: 160×200px
  ├────────────────────────────────┤
  │    REWARD TASK CARD (full)     │  100–120px
  ├──────────────┬─────────────────┤
  │  STORE CELL  │   STORE CELL   │  110px each
  ├──────────────┴─────────────────┤
  │    BOTTOM NAV (full)           │  64px + safeArea
  └────────────────────────────────┘

  CART-SYNC DASHBOARD BENTO STRUCTURE:
  ┌────────────────────────────────┐
  │         HEADER (full)          │
  ├────────────────────────────────┤
  │   TODAY'S SUMMARY HERO CARD    │  140–160px
  ├───────────┬────────────────────┤
  │ Active    │   Low Stock        │  90px each
  │ Carts     │   Alerts           │
  ├───────────┴────────────────────┤
  │  DEMAND ITEMS HORIZONTAL SCROLL│
  ├────────────────────────────────┤
  │   RECENT PURCHASES LIST        │
  ├────────┬────────┬──────────────┤
  │ Sync   │  Add  │   Reports    │  Quick actions
  └────────┴────────┴──────────────┘

## 3.3 Radius Scale

  4px   = micro radius (almost none — special use)
  8px   = small (toggles, small controls)
  10px  = input fields, search bars
  12px  = standard buttons
  14px  = icon button containers, secondary controls
  16px  = standard cards (default)
  20px  = feature cards, deal cards with images
  24px  = hero cards, bottom sheet top corners
  999px = pill shape (chips, badges, tags, avatars)

  RULE: Never mix non-adjacent radius scales within the same card.
  RULE: A card's children cannot have a larger radius than the card itself.

## 3.4 Shadow / Elevation System

  Level 0 — Flat:
    No shadow. Use: dividers, muted items, disabled states.

  Level 1 — Subtle:
    shadowColor: #000000
    shadowOpacity: 0.04
    shadowRadius: 4
    shadowOffset: { width: 0, height: 1 }
    elevation (Android): 1
    Use: Headers, horizontal rule replacements

  Level 2 — Card (DEFAULT for cards):
    shadowColor: #000000
    shadowOpacity: 0.07
    shadowRadius: 8
    shadowOffset: { width: 0, height: 2 }
    elevation (Android): 3
    Use: All standard cards, primary CTA buttons, hero cards

  Level 3 — Floating:
    shadowColor: #000000
    shadowOpacity: 0.12
    shadowRadius: 16
    shadowOffset: { width: 0, height: 4 }
    elevation (Android): 6
    Use: FAB (floating action button), dropdown menus, sticky headers

  Level 4 — Modal:
    shadowColor: #000000
    shadowOpacity: 0.20
    shadowRadius: 24
    shadowOffset: { width: 0, height: 8 }
    elevation (Android): 12
    Use: Bottom sheets, center modals, overlays

  SHADOW RULES:
  → Hero cards: Level 2
  → Primary CTA button: Level 2
  → Standard cards: Level 2
  → Header: Level 1
  → Modal/bottom sheet: Level 4
  → FAB: Level 3
  → Chips/badges: Level 0
  → NEVER nest Level 3+ inside a Level 2+ parent

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 4 — VISUAL STYLE TECHNIQUES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 4.1 Glassmorphism (Controlled Application)

  WHAT IT IS:
  Frosted-glass effect using transparency + blur + subtle layering.
  Creates depth and premium feel without heavy visual weight.
  Used to signal: "this is floating above the base surface."

  HOW TO IMPLEMENT:
    background:   rgba(255, 255, 255, 0.12) to rgba(255,255,255,0.18)
    border:       1px solid rgba(255, 255, 255, 0.25)
    BlurView:     intensity 40–60
    borderRadius: 16–20px

  WHERE TO USE:
  ✅ Wallet hero card overlaid on green gradient background
  ✅ Reward/streak achievement overlay cards
  ✅ Floating location pill in header
  ✅ Notification toast overlays
  ✅ Bottom sheet drag handle area

  WHERE NOT TO USE:
  ❌ Standard list cards (use solid #FFFFFF)
  ❌ Navigation bar (use solid surface)
  ❌ Form input fields
  ❌ Any surface where text contrast could fail WCAG AA

## 4.2 Subtle Tactile States (Micro-Neumorphism)

  WHAT IT IS:
  2026 evolution of neumorphism — extremely subtle inset/extrude
  shadow pairs that make interactive elements feel physically pressable.
  Evokes tactile, physical product feel.

  WHERE TO USE (ONLY):
  ✅ Toggle switches (availability on/off, notification settings)
  ✅ Large scan button press state in camera screen
  ✅ Radio/option selection in filter UI

  HOW TO IMPLEMENT:
    Background surface required: #F6F8F7 or #F1F5F9 (NOT white cards)
    Default shadow pair:
      light:  shadowColor #FFFFFF, opacity 0.8, radius 6, offset (-2,-2)
      dark:   shadowColor #000000, opacity 0.08, radius 6, offset (2,2)
    Pressed (inset):
      Reverse the offsets, reduce opacity by half

  WHERE NOT TO USE:
  ❌ CTA buttons (use flat filled green)
  ❌ Cards or list items
  ❌ Anywhere on dark/green backgrounds

## 4.3 Image & Media Treatment

  PRODUCT / STORE IMAGES:
  → borderRadius: 12px (in cards) / 8px (in list rows)
  → objectFit: cover
  → Aspect ratio: 16:9 (deal cards) / 1:1 (store logos, product thumbnails)
  → Fallback: placeholder with store initial + bgSecondary background

  AVATAR / LOGO CIRCLES:
  → size: 40×40px (list rows) / 56×56px (profile) / 32×32px (inline)
  → borderRadius: 999px
  → border: 1.5px solid #E2E8F0 (on white) / 1.5px rgba(255,255,255,0.3) (on green)

  HERO BANNER IMAGES:
  → Full-width, height 160–200px
  → Gradient overlay on image: rgba(0,0,0,0) → rgba(0,0,0,0.45) bottom-to-top
  → Text on overlay: #FFFFFF, use Display or Screen Title scale

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 5 — COMPONENT LIBRARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 5.1 Card System

  BASE CARD ANATOMY:
  ┌──────────────────────────────────┐
  │ [Icon/Image]  [Title]   [Badge] │  ← Row 1: Title row
  │──────────────────────────────────│
  │  Core content                   │  ← Row 2: Main content
  │  (KPI / description / progress) │
  │──────────────────────────────────│
  │  [Status chip]     [Action →]   │  ← Row 3: Footer (optional)
  └──────────────────────────────────┘

  BASE CARD SPEC:
    background:   #FFFFFF
    border:       1px solid #E2E8F0
    borderRadius: 16px
    padding:      16px
    shadow:       Level 2
    rowGap:       10–12px

  CARD VARIANTS:

  HeroCard:
    purpose:      Top-of-screen featured content (streak, top deal, wallet)
    width:        Full screen width (minus 16px horizontal padding each side)
    minHeight:    160–200px
    borderRadius: 20–24px
    background:   Gradient OR solid #166534 with glassmorphism overlay
    shadow:       Level 2
    content:      Large headline + subtext + single CTA button

  KPICard:
    purpose:      Key number display in bento pair
    width:        Half-width (bento column)
    height:       88–100px
    borderRadius: 16px
    topBorder:    3px solid [semantic color] at top edge (color varies by KPI)
    layout:       Icon top-left | Display number center | Label bottom
    example:      "1,240" / "pts" / coin icon

  DealCard (horizontal scroll):
    purpose:      Browse deals in horizontal scroller
    width:        160px
    height:       200px
    borderRadius: 16px
    image:        Top 100px, cover fill
    padding:      10px
    content:      Deal % badge (overlay) + Store name + Distance chip + CTA

  StoreCard (bento grid):
    purpose:      Nearby store discovery
    width:        Half or third bento cell
    height:       100–120px
    content:      Store logo (32×32) + Name + Distance chip + Active/Inactive dot

  TaskCard:
    purpose:      Reward task / streak challenge
    width:        Full-width
    borderRadius: 16px
    content:      Task title + progress bar + reward pill + status chip + CTA

  PurchaseRow (list):
    purpose:      Transaction history item
    height:       64–72px
    layout:       [Logo 40px] | [Name + Date] | [Amount + Status chip]
    divider:      1px #EEF2F7 below each row

  InventoryRow (cart-sync):
    purpose:      Product stock management line
    height:       64–72px
    layout:       [Image 48px] | [Name + SKU] | [Stock badge] | [Qty ±]
    leftBorder:   4px solid #F59E0B (low stock) / #DC2626 (out of stock)

  AlertCard:
    purpose:      Warning / info / error notice
    width:        Full-width
    leftBorder:   4px solid [warning or error color]
    background:   #FFFBEB (warning) / #FEF2F2 (error) / #EFF6FF (info)
    content:      Icon + Title + Body text + Dismiss or action

## 5.2 Button System

  PRIMARY CTA:
    background:       #166534
    text:             #FFFFFF, 15px, weight 700
    padding:          16px vertical (full-width) / 16px vertical 28px horizontal
    borderRadius:     12px
    shadow:           Level 2
    pressedState:     background #14532D + scale(0.97), 80ms
    disabledState:    background #D1D5DB, text #9CA3AF, shadow Level 0
    rule:             ONE per viewport max. Advances the main user flow.

  SECONDARY CTA:
    background:       #FFFFFF
    border:           1.5px solid #166534
    text:             #166534, 15px, weight 700
    borderRadius:     12px
    shadow:           Level 0
    pressedState:     background rgba(#166534, 0.06) + scale(0.97)
    rule:             Supporting, optional, or reversible action.

  TERTIARY / TEXT ACTION:
    background:       transparent
    text:             #166534 or #6B7280, 14px, weight 600
    underline:        optional, use sparingly
    rule:             Navigation, informational, low-priority.

  DANGER BUTTON:
    background:       #DC2626
    text:             #FFFFFF, 15px, weight 700
    borderRadius:     12px
    rule:             Destructive actions only. ALWAYS confirm via modal first.

  ACCENT BUTTON (Reward Moments):
    background:       #EA580C (or gradient #EA580C→#F97316)
    text:             #FFFFFF, 15px, weight 700
    borderRadius:     12px
    shadow:           Level 2
    rule:             Streak claim, reward redemption, high-energy moments ONLY.

  ICON BUTTON:
    size:             44×44px minimum touch target
    background:       rgba(22,101,52,0.08) or transparent
    icon:             #166534 (on white) / #FFFFFF (on green)
    borderRadius:     10px
    rule:             Back nav, filter, share, scan trigger, contextual actions.

  BUTTON DECISION TREE:
    Does this action advance the MAIN screen goal?
      YES → Primary CTA
    Is this SUPPORTING or optional?
      YES → Secondary CTA
    Is this NAVIGATION or INFO only?
      YES → Tertiary
    Is this DESTRUCTIVE?
      YES → Danger (with modal confirmation)
    Is this a REWARD CLAIM or STREAK moment?
      YES → Accent (orange)

## 5.3 Chips, Badges & Pills

  STATUS CHIP (semantic state):
    height:         24px
    padding:        0 10px
    borderRadius:   999px
    font:           10–11px, weight 700, UPPERCASE

    ACTIVE:         background #DCFCE7,  text #166534
    EXPIRED:        background #FEE2E2,  text #DC2626
    PENDING:        background #FEF9C3,  text #CA8A04
    ENDS SOON:      background #FFF7ED,  text #EA580C
    INFO/NEW:       background #E0F2FE,  text #0369A1
    VIP/EXCLUSIVE:  background #EDE9FE,  text #7C3AED

  NOTIFICATION BADGE:
    size:           18×18px min
    background:     #DC2626
    text:           #FFFFFF, 10px, weight 700
    borderRadius:   999px
    position:       top-right of icon, offset (-4px, -4px)

  DEAL TAG (overlay on card):
    background:     #EA580C (or gradient for urgency)
    text:           #FFFFFF, 10px, weight 700
    padding:        3px 8px
    borderRadius:   6px
    content:        "SAVE 20%" / "HOT DEAL" / "3 LEFT"

  DISTANCE / LOCATION CHIP:
    background:     rgba(22,101,52,0.08)
    text:           #166534, 11px, weight 600
    icon:           map-pin 12px, #166534
    padding:        4px 10px
    borderRadius:   999px

  POINTS PILL (inline reward):
    background:     rgba(22,101,52,0.10)
    text:           "+50 pts", #166534, 12px, weight 700
    icon:           star/coin 12px
    borderRadius:   999px
    padding:        4px 10px

## 5.4 Input & Form System

  STANDARD INPUT:
    height:         52px
    background:     #FFFFFF
    border:         1.5px solid #E2E8F0
    borderRadius:   10px
    padding:        0 16px
    font:           14px, weight 500, #111827
    placeholder:    14px, weight 400, #94A3B8
    focusBorder:    #166534
    transition:     border color 150ms ease

  SEARCH INPUT:
    height:         48px
    background:     #F1F5F9
    border:         none
    borderRadius:   12px
    leadingIcon:    search-icon, #6B7280, 18px
    font:           14px, weight 500, #111827
    placeholder:    #94A3B8

  ERROR STATE:
    border:         1.5px solid #DC2626
    helperText:     12px, #DC2626, below field, with alert-circle icon

  SUCCESS STATE:
    border:         1.5px solid #16A34A
    trailingIcon:   check-circle, #16A34A

  FORM CARD GROUPING:
    Wrap related fields in a white card (16px padding, 16px radius)
    Section label above group: 12px, weight 700, #6B7280, UPPERCASE
    Gap between field groups: 24px
    Never leave raw fields floating on background without card container

## 5.5 Navigation System

  BOTTOM NAVIGATION:
    height:           64px + bottomSafeArea
    background:       #FFFFFF
    borderTop:        1px solid #E2E8F0
    shadow:           Level 2 (inverted, upward)

    Tab item:
      width:          equal division (5 tabs = 20% each)
      icon:           24px
      label:          10px, weight 500 (inactive) / weight 700 (active)

      Active:         icon #166534 / label #166534
      Inactive:       icon #94A3B8 / label #94A3B8

      Active indicator:
        → Option A: 3×20px pill/underline above icon, #166534, borderRadius 999px
        → Option B: Small 5×5px dot below icon, #166534, borderRadius 999px
        → Animate on tab change: spring (stiffness 300, damping 30), 200ms

  FIND APP — 5 TABS:
    Home      (house icon)        → discovery feed
    Deals     (tag icon)          → browse all offers
    Rewards   (star/gift icon)    → tasks, streaks, badges
    Wallet    (wallet icon)       → points, coupons, history
    Profile   (person icon)       → settings, referrals, account

  CART-SYNC APP — 5 TABS:
    Dashboard (grid icon)         → overview KPIs
    Inventory (box icon)          → stock management
    Demand    (chart-bar icon)    → cart demand analytics
    History   (clock icon)        → purchase sync history
    Store     (store icon)        → store setup, profile

  STANDARD HEADER:
    height:           56px + statusBarHeight
    background:       linearGradient(['#166534','#14532D'], top→bottom)
    shadow:           Level 1

    Left:
      Back button: 36×36px, background rgba(255,255,255,0.15),
      borderRadius 10px, icon chevron-left #FFFFFF

    Center:
      Title: 17–19px, weight 800, #FFFFFF
      Subtitle (optional): 12px, weight 500, rgba(255,255,255,0.75)
      alignment: center

    Right:
      Contextual icon button 36×36px (bell, filter, share)
      OR badge summary chip
      OR empty spacer (36px) to keep title centered

  HOME HEADER (no back button):
    Left:   Greeting text "Hey Alex 👋" (15px, weight 700, #FFFFFF)
            OR App logo mark
    Center: Location pill (see Distance/Location chip spec)
    Right:  Bell icon (with badge) + optional wallet points chip

## 5.6 Progress & Reward Components

  LINEAR PROGRESS BAR:
    height:         8px
    trackColor:     #E2E8F0
    borderRadius:   999px
    fill:
      Streak:     linearGradient(['#EA580C','#F97316'])
      Loyalty:    #166534
      Task:       #166534
    animation:    Spring fill from old% to new%, 600ms ease-inOut

  STREAK COUNTER CARD:
    background:     linearGradient(['#EA580C','#F97316'])
    borderRadius:   16px
    padding:        16px
    icon:           Flame SVG, 32px, #FFFFFF, animated pulse
    number:         Display scale (32–36px), weight 900, #FFFFFF, letterSpacing -1
    sublabel:       "day streak!", 11px, rgba(255,255,255,0.80)
    progressBar:    White track (opacity 0.25) + white fill, below number

  CIRCULAR PROGRESS (Stats KPI):
    size:           64–80px
    strokeWidth:    6–8px
    activeStroke:   #166534 or #EA580C
    trackStroke:    #E2E8F0
    centerLabel:    Display scale, fontWeight 800

  TIER PROGRESS BAR (full-width card):
    layout:         [Current tier badge] [──progress bar──] [Next tier badge]
    belowBar text:  "X pts to [Next Tier]", 12px, #6B7280
    currentTier:    Text above left badge, 11px, weight 700, #166534

  REWARD POINTS DISPLAY (wallet):
    layout:         [Coin icon 24px] + [Display number] + "pts" label
    $-equivalent:   Below number: "≈ $12.40 value", 13px, #6B7280

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 6 — ANIMATION & MOTION SYSTEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 6.1 Motion Philosophy

  Motion must EARN its place.
  Every animation communicates a state change.
  If removing the animation loses no meaning → remove it.
  Reward and achievement moments in `find` are the EXCEPTION:
  these deserve full celebratory treatment.

## 6.2 Core Animation Specs

  SCREEN ENTRY (page load):
    type:       fade + translateY(20→0)
    duration:   280–320ms
    easing:     Easing.out(Easing.cubic)

  TAB SWITCH INDICATOR:
    type:       Spring translate
    config:     stiffness 300, damping 30
    duration:   180–220ms

  CARD STAGGER ENTRY (list/grid load):
    type:       fade + translateY(12→0) per card
    delay:      60–80ms per card (stagger)
    duration:   240ms per card
    maxCards:   5 staggered (beyond 5: no stagger, instant)

  BUTTON PRESS FEEDBACK:
    type:       scale(1.0→0.96), instant, then spring return
    duration:   80ms press + 150ms return
    haptic:     light impact

  BOTTOM SHEET OPEN:
    type:       translateY(screenBottom → finalPosition)
    duration:   320ms
    easing:     Easing.out(Easing.cubic)

  BOTTOM SHEET CLOSE:
    type:       translateY(finalPosition → screenBottom)
    duration:   260ms
    easing:     Easing.in(Easing.cubic)

  PROGRESS BAR FILL:
    type:       Width spring from current to new value
    duration:   600ms
    easing:     Easing.inOut(Easing.quad)

  SKELETON SHIMMER (loading):
    type:       Left-to-right highlight sweep
    duration:   1200ms
    loop:       yes (until content loads)
    color:      rgba(255,255,255,0.6) sweep on #E2E8F0 base

  STREAK LIVE PULSE:
    type:       scale(1.0→1.05→1.0) + opacity(1→0.85→1)
    duration:   1800ms
    loop:       yes
    easing:     Easing.inOut(Easing.sin)

  NUMBER COUNT-UP (points update):
    type:       Animated number ticker, old value → new value
    duration:   800ms
    easing:     Easing.out(Easing.quad)
    use:        Wallet balance update, streak increment

## 6.3 Reward & Achievement Animations (find app only)

  RECEIPT SCAN SUCCESS:
    1. Camera flash: white overlay opacity(0→0.6→0), 200ms
    2. Processing overlay: spinner → animated checkmark draw, 500ms
    3. Card slides up: points earned with count-up animation
    haptic:    UINotificationFeedbackType.success

  REWARD EARNED / TASK COMPLETE:
    1. Checkmark draws itself in green circle, 400ms
    2. Card scales: scale(0.8→1.05→1.0), spring, 500ms
    3. Confetti burst: 12–16 particles, colors #166534 #EA580C #F97316 #FFFFFF
       duration 1200ms, gravity fall
    4. Points pill appears with count-up, 800ms
    haptic: medium impact

  STREAK INCREMENT:
    1. Flame icon: scale(1→1.4→1), 300ms spring
    2. Streak number: ticker count-up, 400ms
    3. Progress bar: fills to new %, 600ms
    haptic: light impact

  COUPON CLAIMED:
    1. Button text: "Clip" → "✓ Clipped", color #16A34A, 200ms
    2. Small burst: 6 particles, 400ms
    haptic: light impact

  LEVEL/TIER UP:
    Full screen celebration overlay (exceptional case):
    1. Dark overlay fades in rgba(0,0,0,0.7)
    2. Tier badge scales in from center, spring
    3. Confetti full screen, 2000ms
    4. "You reached Gold!" Display title, #FFFFFF
    5. Dismiss CTA after 1500ms delay
    haptic: heavy impact

## 6.4 Microinteraction Map

  TOGGLE ON:       Background slides green left→right, knob spring-moves right
  TOGGLE OFF:      Reverse, background slides to #E2E8F0
  DEAL SAVE:       Bookmark icon fills orange + 6 small burst particles
  CART SYNC OK:    Check icon draws + row briefly flashes rgba(#16A34A, 0.08)
  INVENTORY +/-:   Count badge bounces (scale 1→1.2→1, 200ms)
  NOTIFICATION:    Bell icon shakes (rotate ±15deg, 3 cycles, 400ms)
  SEARCH FOCUS:    Input border transitions to #166534, 150ms ease
  ERROR SHAKE:     translateX: 0→8→-8→6→-6→0, 300ms (form validation fail)

## 6.5 When NOT to Animate

  ❌ Do not animate static content that has not changed state
  ❌ Do not run multiple looping animations simultaneously
  ❌ Do not animate before the user can interact (blocking)
  ❌ Do not animate list rows that are simply scrolling into view
  ❌ Do not add entrance animation to every small element on screen
  ❌ Always check: if OS "Reduce Motion" is ON → use instant transitions

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 7 — MODALS, OVERLAYS & FEEDBACK SYSTEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 7.1 Bottom Sheet

  background:       #FFFFFF
  borderRadius:     24px top corners only (0 bottom)
  dragHandle:       4×40px, #E2E8F0, centered, marginTop 12px
  shadow:           Level 4
  padding:          20px horizontal, 16px from top after handle
  overlay:          rgba(0,0,0,0.45), tap-to-dismiss
  openAnimation:    See Section 6.2

## 7.2 Center Modal

  background:       #FFFFFF
  borderRadius:     20px
  overlay:          rgba(0,0,0,0.50)
  maxWidth:         90% screen width
  padding:          24px
  shadow:           Level 4
  structure:
    1. Icon (48px, semantic color)
    2. Title (Section Title scale)
    3. Body text (Supporting Body scale)
    4. Primary CTA
    5. Secondary/Cancel action

## 7.3 Toast Notification Banner

  position:         Top, below status bar
  width:            Screen width (full-bleed) OR 90% with 16px margins + 12px radius
  padding:          12px 16px
  font:             13px, weight 600, #FFFFFF
  autoDismiss:      3000ms
  animation:        Slide down + fade in, 220ms ease-out
                    Slide up + fade out, 180ms ease-in

  SUCCESS:          background #166534
  ERROR:            background #DC2626
  WARNING:          background #F59E0B, text #111827
  INFO:             background #0EA5E9

  Structure: [Icon 18px] [Space 8px] [Message text] [Close icon (optional)]

## 7.4 Processing Overlay (Scan / Async)

  background:       rgba(0,0,0,0.70)
  content:          Centered, white icon + text
  states:
    Loading:  Spinner (white) + "Processing..."
    Success:  Checkmark draw animation (green) + "Done!"
    Error:    Alert icon (red) + error message + retry CTA
  dismissal:        Manual (on success/error, via CTA)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 8 — STATES (LOADING / EMPTY / ERROR)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 8.1 Skeleton Loading (Universal Loader)

  RULE: Never show a lone spinner for content areas. Use skeleton.
  A spinner is only acceptable for: button-triggered actions (not page loads).

  Skeleton shape mimics exact real content layout:
    Cards:         White/gray rectangle, full card dimensions, borderRadius 16px
    Titles:        Gray bar, 60% width, height 14px, borderRadius 4px
    Body text:     Gray bar, 100% width, height 10px, borderRadius 4px
    Avatars:       Gray circle, exact avatar dimensions
    Images:        Gray rectangle, exact image dimensions

  Shimmer:
    overlay:       Left-to-right gradient sweep
    colors:        rgba(255,255,255,0) → rgba(255,255,255,0.60) → rgba(255,255,255,0)
    duration:      1200ms
    loop:          Until data arrives

## 8.2 Empty State

  Structure (centered, padded 32px):
    1. Illustration (SVG, max 120px, uses brand color palette)
    2. Title: Section Title scale, #111827
    3. Body: Supporting Body, #6B7280, max 2 lines
    4. Primary CTA (resolves the empty state)

  Illustration color palette:
    Primary shapes: #166534 or #15803D
    Background/secondary: #F1F5F9
    Accent detail: #EA580C (optional, sparingly)

  Examples:
    No deals nearby:   "No deals in [area] yet" + "Browse all deals →"
    No coupons:        "Clip your first coupon!" + "Explore deals →"
    No streak started: "Start your streak today!" + "View tasks →"
    No inventory:      "Add your first product" + "Add product →"
    No history:        "No purchases yet" + "Sync first purchase →"

## 8.3 Error State

  Structure:
    1. Error icon: alert-circle, #DC2626, 48px
    2. Title: "Something went wrong" / specific error
    3. Body: Clear explanation (network / timeout / server / not found)
    4. Primary CTA: "Try Again"
    5. Tertiary: "Contact Support" (optional, below primary)

## 8.4 Offline State

  Banner (top of screen, persistent):
    background:   #F59E0B
    icon:         cloud-off, #FFFFFF
    text:         "You're offline — showing saved content", #FFFFFF, 13px, weight 600
    dismissible:  NO — auto-hides when connection restores
    height:       44px

## 8.5 Partial Load

  Rule: Never block the entire screen for partial data loads.
  Loaded content renders immediately.
  Unloaded items below show skeleton rows.
  Infinite scroll trigger: 80% scroll depth.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 9 — GAMIFICATION & LOYALTY UX
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 9.1 Core Gamification UI Rules

  ALWAYS show "$" equivalent next to raw points:
    "1,240 pts ≈ $12.40" — never make users do math

  ALWAYS show progress to next reward:
    "Only 160 pts to your next $5 reward"

  ALWAYS celebrate every points earn — even tiny ones:
    Toast: "+15 pts earned! 🎉" on every qualifying action

  ALWAYS surface streak risk:
    "⚠️ Shop today to keep your 7-day streak"
    Orange alert card on home screen when streak at risk

  ALWAYS show expiry dates visibly:
    Expired: gray + "EXPIRED" chip
    < 24 hrs: orange + "ENDS TODAY" chip (pulsing)
    < 1 hr:   red + "ENDS IN 45 MIN" chip (pulsing)

  NEVER show raw point math (3.2 pts per $1.00 spent)
  NEVER bury wallet behind 2+ taps — it lives in bottom nav
  NEVER hide expiry dates in fine print

## 9.2 Gamification Component Specs

  STREAK CARD (full-width hero variant):
    background:     linearGradient(['#EA580C','#F97316'])
    height:         100–120px
    borderRadius:   20px
    layout:         Flame icon (32px, animated) | Streak number (Display) | sublabel
    sublabel:       "X-day streak! Don't break it 🔥"
    progressBar:    Streak-to-milestone: white track (opacity 0.25) + white fill

  BADGE GALLERY:
    Layout:         3-column grid
    Badge size:     72×72px
    Earned:         Full color + subtle glow (Level 1 green shadow)
    Locked:         grayscale filter(0.9) + lock icon overlay + "X more"
    New badge:      Entrance: scale(0→1.1→1) + sparkle burst, 500ms
    Row gap:        12px

  TASK / CHALLENGE CARD:
    Full-width
    Row 1: Task icon (32px) + Task title (Section Title)
    Row 2: "2 of 3 visits complete" (Supporting Body)
    Row 3: Progress bar (orange fill, 8px height)
    Row 4: [Status chip] ["+100 pts" reward pill] [CTA →]

  TIER DISPLAY:
    Inline in Wallet header:
      [Tier icon 24px] + "Gold Member" (13px, weight 700, golden/warning color)
    Full tier card (in profile):
      Current tier badge → progress bar → next tier badge
      With points-to-next text below

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 10 — SCREEN TEMPLATES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## TEMPLATE A — find: Home Screen

  ZONE 1 — HEADER (56px + statusBar)
    Green gradient background (#166534 → #14532D)
    Left:   Greeting ("Hey Alex 👋") 15px weight 700 white
    Center: Location pill (map-pin + "Downtown, SF ▼")
    Right:  Bell icon (notification badge) + points chip

  ZONE 2 — HERO CARD (full-width, 180–200px)
    Active streak OR top deal OR wallet milestone
    Green gradient or store image with overlay
    Large headline + sublabel + single CTA button

  ZONE 3 — KPI BENTO (2 cells, 90–100px each)
    Left:  Total Points [Display number] [coin icon] ["pts available"]
    Right: Active Coupons [Display number] [tag icon] ["ready to use"]
    Both: white card, Level 2 shadow, green top-border accent (3px)

  ZONE 4 — NEARBY DEALS SECTION
    Header row: "Nearby Deals" (Section Title) + "See All →" (Tertiary)
    Horizontal scroll:
      DealCards: 160×200px, 12px gap, 16px left padding start
      Each card: store image top | discount badge overlay | store name | distance chip | "Clip" CTA

  ZONE 5 — REWARD TASK CARD (full-width, 100–120px)
    Task icon + "Your Streak Challenge" title
    "Visit 3 stores this week — 2 done"
    Progress bar (orange)
    "+200 pts" reward pill + "View Reward →" CTA

  ZONE 6 — NEARBY STORES BENTO (2-column, 110px cells)
    Each cell: store logo 32px + store name + distance chip + open/closed dot

  ZONE 7 — BOTTOM NAV (64px + safeArea)

## TEMPLATE B — find: Deals Screen

  ZONE 1: Header "Deals Near You"
  ZONE 2: Search bar (full-width, gray variant)
  ZONE 3: Filter chips row (horizontal scroll)
    "All" | "Food & Drink" | "Retail" | "Health" | "Services"
    Active chip: #166534 bg + white text / Inactive: #F1F5F9 + #6B7280
  ZONE 4: Deal count strip ("42 deals near you")
  ZONE 5: Deal list (vertical scroll)
    Each item: DealCard full-width variant
    [Store image 80px left] | [Deal title + store + distance] | [Discount tag + CTA]
  ZONE 6: Loading (skeleton rows) / Empty (no deals near you)
  ZONE 7: Bottom nav

## TEMPLATE C — find: Wallet Screen

  ZONE 1: Header "My Wallet"
  ZONE 2: WALLET HERO CARD (full-width, 140px)
    Green gradient background
    [Coin icon 28px] + Display points total + "pts"
    Below: "≈ $XX.XX value" in rgba(255,255,255,0.75)
    Tier badge: "Gold Member" chip right side
  ZONE 3: QUICK ACTIONS (3 equal icon buttons)
    [Redeem] [Scan Receipt] [Refer Friend]
    Icon + label, Secondary style
  ZONE 4: MY COUPONS
    Filter tabs: "Active" | "Used" | "Expired"
    Coupon cards (full-width):
      [Brand logo 40px] | [Discount title + store] | [Expiry chip] | "Use Now" CTA
  ZONE 5: RECENT ACTIVITY (title + "See All →")
    Thin list rows: icon | action description | +/- pts | timestamp
  ZONE 6: REFERRAL CARD
    "Invite friends, earn 200 pts each"
    Share button (Accent/orange CTA)
  ZONE 7: Bottom nav

## TEMPLATE D — find: Receipt Scanner

  ZONE 1: OVERLAY HEADER (transparent, over camera)
    Back button (white, rounded square)
    Title: "Scan Receipt" white
    Torch toggle: right icon button

  ZONE 2: FULL SCREEN CAMERA
    Scanning frame: animated green corner brackets
    Frame size: 80% screen width
    Guide text: "Align receipt within frame", white, centered below frame
    Frame corner pulse: scale(1→1.04→1), #166534, 900ms loop

  ZONE 3: CAPTURE CONTROLS (fixed bottom, above safeArea)
    Layout: [Cancel text left] [Capture circle center 72px] [Gallery icon right]
    Capture button: white circle, 72px, 4px #166534 border, Level 3 shadow
    Pressed state: scale(0.93), dark green border

  ZONE 4: PROCESSING OVERLAY
    rgba(0,0,0,0.70) overlay
    Spinner → checkmark draw animation → success
    State text: "Scanning..." → "Verifying..." → "Got it! ✓"

  ZONE 5: SUCCESS BOTTOM SHEET
    Drag handle
    Store name + receipt date
    Points earned: Display scale, count-up animation, coin icon
    "View in Wallet" Primary CTA
    "Scan Another" Secondary CTA

  ZONE 6: ERROR BOTTOM SHEET
    Error icon (red)
    Specific error message
    "Try Again" Primary CTA
    "Need Help?" Tertiary

## TEMPLATE E — cart-sync: Dashboard

  ZONE 1: HEADER "Dashboard"
    Subtitle: store name
    Right: sync status pill (green dot "Synced" / orange "Pending" / red "Error")

  ZONE 2: TODAY'S SUMMARY HERO CARD (full-width, 140–160px)
    Title: "Today's Activity" + date chip
    3-KPI inline row (equal thirds):
      [Orders: Display] [Revenue: $Display] [Coupons: Display]
    Below each: delta badge "+12% ↑" in success/error semantic color

  ZONE 3: KPI BENTO (2×2 grid, 90px cells)
    Active Carts (count)
    Low Stock Alerts (count — orange if > 0, red if critical)
    Pending Purchases (count)
    Last Sync Time (text + colored dot)

  ZONE 4: HIGH DEMAND STRIP
    Section title: "In High Demand" + "View All →"
    Horizontal scroll: product chips (image + name + demand indicator bar)

  ZONE 5: RECENT PURCHASES (title + "View All →")
    3 most recent PurchaseRow items (see card spec)

  ZONE 6: QUICK ACTIONS ROW (3 buttons)
    [Sync Now: Primary] [Add Stock: Secondary] [View Reports: Tertiary]

  ZONE 7: Bottom nav

## TEMPLATE F — cart-sync: Inventory Screen

  ZONE 1: Header "Inventory" + search icon
  ZONE 2: Search bar (full-width)
  ZONE 3: Filter tabs: "All" | "Low Stock" | "Out of Stock" | "Active"
  ZONE 4: SUMMARY BENTO STRIP (3-col, 64px cells)
    Total SKUs | Low Stock (orange number) | Out of Stock (red number)
  ZONE 5: INVENTORY LIST
    Each InventoryRow:
      [Product image 48px] | [Name + SKU + category] | [Stock badge] | [+/- qty controls]
      Left border accent: none (ok) / #F59E0B (low) / #DC2626 (out)
  ZONE 6: FAB (Floating Action Button)
    Bottom-right, 56×56px, #166534 bg, plus icon white, Level 3 shadow
    Action: Add new product
  ZONE 7: Bottom nav

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 11 — CONTEXT-AWARE UI (PERSONALIZATION)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  TIME-OF-DAY GREETING:
    6am–11am:   "Good morning! ☀️"
    11am–3pm:   "Good afternoon!"
    3pm–7pm:    "Hey [name]!"
    7pm–close:  "Good evening!"

  CONTEXTUAL HERO CONTENT (priority order):
    1. Streak at risk → orange streak warning card (HIGHEST priority)
    2. Active near expiring coupon → urgency deal card
    3. Near a saved store → location proximity card
    4. Active challenge nearing completion → task progress card
    5. Default → top nearby deal OR featured campaign

  STREAK AT RISK BANNER (shows on home):
    background:   rgba(#F59E0B, 0.12)
    border-left:  4px solid #F59E0B
    icon:         flame + warning
    text:         "⚠️ Shop today to keep your X-day streak alive!"
    CTA:          "Find stores near me →" (Tertiary)

  NEAR-EXPIRY COUPON BADGE:
    On Wallet tab icon: orange badge counter
    On coupon card: red pulsing "ENDS TODAY" chip

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 12 — ACCESSIBILITY BASELINE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  TOUCH TARGETS:
    ✅ All interactive elements: minimum 44×44px
    ✅ FAB: 56×56px
    ✅ Bottom nav tabs: full divided width × 64px height

  TEXT CONTRAST (WCAG AA minimum 4.5:1):
    ✅ #FFFFFF on #166534:     7.5:1 ✓
    ✅ #111827 on #FFFFFF:     16.7:1 ✓
    ✅ #111827 on #F6F8F7:     15.8:1 ✓
    ✅ #6B7280 on #FFFFFF:     4.6:1 ✓ (body text)
    ⚠️ #FFFFFF on #EA580C:     verify per use (3.0:1 — use weight 700+)
    ✅ #FFFFFF on #DC2626:     4.7:1 ✓

  COLOR INDEPENDENCE:
    ✅ Every state uses: color + icon + text label (all three)
    ✅ Error: red border + alert icon + helper text message
    ✅ Success: green border + check icon + confirmation text
    ✅ Warning: orange border + warning icon + text

  MOTION ACCESSIBILITY:
    ✅ Respect OS "Reduce Motion" setting
    ✅ All animations have instant/static fallback
    ✅ No auto-playing looping video or heavy animation on data screens

  SCREEN READER:
    ✅ All icons: accessibilityLabel provided
    ✅ Custom components: accessibilityRole + accessibilityState
    ✅ Dynamic content: accessibilityLiveRegion="polite"
    ✅ Images: meaningful accessibilityLabel (not "image")
    ✅ Progress bars: accessibilityValue={{ min:0, max:100, now:X }}

  FONT SCALING:
    ✅ Test at: fontScale 1.0, 1.3, 1.5 (iOS Accessibility settings)
    ✅ Use minHeight on containers, not fixed height, for text rows
    ✅ Do not hard-clip text — allow wrapping on scale 1.5

  DEVICE SIZES:
    ✅ Test on: 375px width (iPhone SE)
    ✅ Test on: 430px width (iPhone 15 Pro Max)
    ✅ Test on: 360px width (Android small)
    ✅ Test on: 412px width (Android standard)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 13 — APP-SPECIFIC BEHAVIOR RULES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## 13.1 find App Rules

  EMOTIONAL DESIGN:
  ✅ Every reward moment gets micro-celebration (haptic + animation + toast)
  ✅ Streak energy (orange, flame, bold numbers) always visible on home
  ✅ Discovery = horizontal scroll + image-forward cards + badge overlays
  ✅ Points balance visible within 1 tap at all times (bottom nav: Wallet)
  ✅ Progress ALWAYS visible: streak bar, task bar, tier bar
  ✅ Translate points to $ equivalent everywhere points appear
  ✅ "Near miss" motivation copy: "Only 50 pts away from $5 reward"

  INFORMATION HIERARCHY:
  Home:     Deals/discovery first → Rewards/streak second → Stores third
  Deals:    Discount amount LARGEST → Store name → Expiry date
  Rewards:  Streak counter HERO → Task cards → Badge gallery
  Wallet:   Points total HERO → Active coupons → Activity history
  Profile:  Tier badge top → Referral CTA → Account settings

## 13.2 cart-sync App Rules

  OPERATIONAL DESIGN:
  ✅ Store status (LIVE / OFFLINE / PENDING) must be visible on every screen
  ✅ Numbers before labels in all KPI blocks
  ✅ Alert colors (#F59E0B, #DC2626) must be impossible to miss
  ✅ Every button label states exactly what WILL happen
  ✅ Destructive actions ALWAYS behind confirmation modal
  ✅ Sync status always visible (header right zone)

  DENSITY RULES:
  ✅ Tighter card padding acceptable: 12px (vs 16px in find)
  ✅ Data rows (not cards) acceptable for lists of 5+ items
  ✅ Tables acceptable for inventory (never in find)
  ✅ Section headers can be 13px in dense data screens

  INFORMATION HIERARCHY:
  Dashboard:  Live status → KPIs → Demand alerts → Recent activity
  Inventory:  Alert items FIRST (low/out) → All items → Add action
  Demand:     High demand items → Trend chart → Full requested list
  History:    Most recent first → Filter by date/status
  Store:      Store status toggle TOP → Details → Account settings

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 14 — IMPLEMENTATION MAP
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  TOKEN FILES:
  apps/find/theme/colors.ts           → color tokens (Section 1)
  apps/find/theme/typography.ts       → fontSize, fontWeight, lineHeight
  apps/find/theme/spacing.ts          → spacing, radius, shadow
  apps/find/theme/motion.ts           → animation configs (Section 6)
  apps/cart-sync/theme/colors.ts      → same tokens (shared)
  apps/cart-sync/theme/typography.ts
  apps/cart-sync/theme/spacing.ts

  SHARED COMPONENT LOCATIONS:
  shared/components/cards/            → HeroCard, KPICard, DealCard, StoreCard,
                                        TaskCard, PurchaseRow, InventoryRow, AlertCard
  shared/components/buttons/          → PrimaryButton, SecondaryButton,
                                        TertiaryButton, DangerButton, AccentButton, IconButton
  shared/components/chips/            → StatusChip, DealTag, DistanceChip,
                                        PointsPill, NotificationBadge
  shared/components/inputs/           → TextField, SearchField
  shared/components/navigation/       → BottomNav, Header, HomeHeader
  shared/components/feedback/         → Toast, BottomSheet, CenterModal,
                                        ProcessingOverlay
  shared/components/progress/         → ProgressBar, CircularProgress,
                                        StreakCard, TierBar
  shared/components/states/           → SkeletonLoader, EmptyState,
                                        ErrorState, OfflineBanner
  shared/components/gamification/     → StreakCounter, BadgeItem,
                                        TaskCard, PointsDisplay

  APP-SPECIFIC:
  apps/find/components/               → find-specific composed screens
  apps/cart-sync/components/          → cart-sync-specific composed screens

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 15 — SCREEN DEFINITION OF DONE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Every screen MUST pass ALL before it is considered complete:

  VISUAL:
  [ ] Only approved color tokens used (no hard-coded hex strings)
  [ ] Type scale correct (one dominant title per section)
  [ ] Spacing/radius from defined scale (no arbitrary values)
  [ ] Shadow levels applied correctly (no nesting violations)
  [ ] No unapproved gradients

  INTERACTION:
  [ ] All touch targets ≥ 44×44px
  [ ] Button hierarchy correct (primary/secondary/tertiary)
  [ ] All interactive states covered (default/pressed/disabled)
  [ ] Navigation consistent with nav spec

  STATES:
  [ ] Loading state: skeleton (not lone spinner)
  [ ] Empty state: with illustration + title + CTA
  [ ] Error state: with icon + message + recovery CTA
  [ ] Success state: with confirmation feedback

  MOTION:
  [ ] All animations match spec (duration/easing)
  [ ] No purposeless animation
  [ ] Reduce Motion fallback works

  ACCESSIBILITY:
  [ ] Contrast ratios pass WCAG AA
  [ ] No color-only state indicators
  [ ] All icons have accessibilityLabel
  [ ] Touch targets correct

  FILE:
  [ ] This design.md updated if new reusable pattern introduced
  [ ] New component added to implementation map
  [ ] Decision log entry added for any exception

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 16 — DO NOT LIST (ABSOLUTE RULES)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ❌ Do not hard-code any hex color — use tokens always
  ❌ Do not create one-off mini themes per feature screen
  ❌ Do not mix radius scales within the same card component
  ❌ Do not use icon-only buttons for critical actions
  ❌ Do not animate elements with no state-change meaning
  ❌ Do not show a lone spinner for page/content loads — use skeleton
  ❌ Do not stack Level 3+ shadows inside Level 2+ parent cards
  ❌ Do not use UPPERCASE text outside of status chip labels
  ❌ Do not use purple (#7C3AED) as a CTA or navigation color
  ❌ Do not apply glassmorphism to list cards, forms, or nav bars
  ❌ Do not translate points as raw math — always show $ equivalent
  ❌ Do not bury wallet balance behind 2+ taps
  ❌ Do not hide expiry dates — always surface with semantic color chip
  ❌ Do not introduce any new brand hue without updating this file
  ❌ Do not launch a screen without loading / empty / error states
  ❌ Do not use color as the sole indicator of any state
  ❌ Do not run more than 2 looping animations simultaneously
  ❌ Do not block user interaction during any animation
  ❌ Do not use orange as a background color for large surfaces
  ❌ Do not forget the safe area on iOS (notch top + home indicator bottom)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 17 — DECISIONS LOG
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

| Date       | Decision                                      | Rationale                                                        |
|------------|-----------------------------------------------|------------------------------------------------------------------|
| 2026-04-02 | Created global Adipelli design system v1      | Align all apps on one UI language, prevent drift                 |
| 2026-04-02 | Expanded to implementation handbook v1        | Make future screen creation faster and consistent                |
| 2026-04-23 | Full redesign to v2 — research-backed          | Align with 2025–2026 US mobile UX standards                     |
| 2026-04-23 | Adopted Bento Grid for home/dashboard         | Apple/Google/Samsung standardized — maximizes US user familiarity|
| 2026-04-23 | Controlled Glassmorphism on reward cards only | Premium aesthetic without clarity or accessibility sacrifice      |
| 2026-04-23 | Dual-app personality split formalized         | find=emotional/warm, cart-sync=operational/precise               |
| 2026-04-23 | Skeleton loading as universal load pattern    | Proven to reduce perceived wait time vs spinner                  |
| 2026-04-23 | Full gamification spec added                  | Streak+progress bar pattern proven by Duolingo/Starbucks         |
| 2026-04-23 | Orange accent restricted to reward/urgency    | Prevents visual noise — keeps orange as meaningful signal only   |
| 2026-04-23 | Points always shown as $ equivalent           | Removes cognitive barrier — users make decisions on $ not pts    |
| 2026-04-23 | Microinteraction spec for every key action    | Tactile feedback drives engagement and perceived quality         |
| 2026-04-23 | Accessibility baseline added as non-optional  | 15%+ of US users have accessibility needs — excluding them = loss|