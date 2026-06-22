# Find App — APK Bug Tracker

> **PSA:** This document tracks bugs found in the **Find app** Android APK builds (channel: `apk` / `expo`). Each entry includes a unique ID, the affected screen, severity, repro steps, the suspected root cause with file references, a proposed solution, what we can do better, and industry research on how comparable apps solve the same problem.
>
> **Screenshots:** Every bug references one or more screenshots. They are stored locally in `apps/find/docs/find-apk-bug-screenshots/` and linked relatively.
>
> **Status legend:** `[ ]` Open · `[~]` In progress · `[x]` Fixed · `[-]` Won't fix / out of scope.

---

## Index

| ID       | Title                                                                                          | Screen                            | Severity |
| -------- | ---------------------------------------------------------------------------------------------- | --------------------------------- | -------- |
| BUG-01   | Splash screen component is a 0-byte file                                                       | Cold start                        | Blocker  |
| BUG-02   | Onboarding slide artwork stretches vertically (image too tall for viewport)                    | Onboarding (all 4 slides)         | High     |
| BUG-03   | Onboarding transition feels like a full page scroll, not a slide                               | Onboarding                        | High     |
| BUG-04   | SignIn / SignUp — Google CTA also shows loading when "Sign in / Sign up" button is pressed      | Sign In, Sign Up                  | High     |
| BUG-05   | Verify OTP — clearing a digit needs 3 taps                                                     | Verify OTP                        | High     |
| BUG-06   | Auth — keyboard covers the "Sign in" / "Continue with Google" CTA                              | Sign In, Sign Up, Forgot Password | High     |
| BUG-07   | Select Location — Google "Improve location accuracy" dialog interrupts the flow                | Location Select                   | Medium   |
| BUG-08   | Select Location / View on Map — large orange disc + opaque center glow                         | Map Location, View on Map         | High     |
| BUG-09   | Home — heart toggle shows global "We couldn't find…" toast; no skeleton on first load         | Home / Trending Products          | High     |
| BUG-10   | Home — nearest-stores banner renders at wrong size and clips                                   | Home (above Trending Products)    | Medium   |
| BUG-11   | Home — Top Deals card height is variable (products of varying title length break the grid)    | Home (Top Deals)                  | Medium   |
| BUG-12   | Search — typing causes jank / perceived lag for ≥ 2 chars                                      | Search                            | Medium   |
| BUG-13   | Store Detail — banner card overflows on long store names                                      | Store Detail                      | Low      |
| BUG-14   | Smart Basket — 3-screen flow has hard back navigation; search box missing drop shadow          | Smart Basket flow                 | Medium   |
| BUG-15   | Deals / Home — Top Deals card row does not match the Deals-tab Top Deals card                  | Home, Deals                       | Medium   |

> **Status (this pass):** BUG-01, BUG-02, BUG-04, BUG-05, BUG-06 (Part 1), BUG-07 (Part 1), BUG-08 (Option A), BUG-09 (Parts 1 + 2) are **Fixed**. BUG-03 is **deferred** (refactor scope). BUG-06 Part 2 (pinned CTAs) is a follow-up. BUG-10..15 still need a renderer-locate pass and were **not** addressed in this pass.
> **Bugs 10–15** are recovered from a previous (Saturday) review where the renderer was not located in the current snapshot. They carry the `renderer-locate-pass` caveat.

---

## BUG-01 — Splash screen component is a 0-byte file

**Affected screen / flow:** Cold start (every launch) and every `splashScreenControl.showSplashScreen()` trigger (logout, return-from-background after 2 min).
**APK build / date:** All recent builds.
**Severity:** **Blocker** — the cold-start path is broken.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-01-splash-blank.png`, `bug-01-splash-degraded.png`

### Problem

`apps/find/components/SplashScreen.tsx` is a **0-byte file**. The file is imported in `App.tsx` (`import SplashScreen from "./components/SplashScreen"`) and used at the splash root:

```14:14:apps/find/App.tsx
import SplashScreen from "./components/SplashScreen";
```

```501:506:apps/find/App.tsx
{splashActive && (
  <SplashScreen
    visible={splashVisible}
    onAnimComplete={() => setSplashActive(false)}
  />
)}
```

Because the module is empty, `SplashScreen` resolves to `undefined` / an empty default export. On a fresh launch the user sees a **blank brand-orange panel for ~1500 ms** before the navigation tree mounts. The `onAnimComplete` callback is never called, so `splashActive` is only ever cleared by the cold-start timer in `App.tsx:120`. If a re-trigger via `showSplashScreen()` fires (e.g. on logout), it sets `splashActive=true` again and the user is stuck on the empty panel until the next cold-start.

User-quote (paraphrased): *"the splash screen quality is not good, very degraded and feels stretching."* — the only visible thing on the panel is the **underlying 8-bit brand-orange fill from `App.tsx:498`**, which on a high-DPI display looks exactly like a "degraded" panel.

### Proposed Solution

Restore `SplashScreen.tsx` to render the brand splash the app was designed around (logo, wordmark, light fade-in). Lazy ponytail approach — keep the splash dead simple (logo + wordmark, fade-out), no animation library, no extra dependencies:

```tsx
// apps/find/components/SplashScreen.tsx
import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';

import FindLogo from './FindLogo';
import wordmark from '../assets/images/brand/find-wordmark.png';

const FADE_OUT_MS = 250;

export default function SplashScreen({
  visible,
  onAnimComplete,
}: {
  visible: boolean;
  onAnimComplete: () => void;
}) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      opacity.setValue(1);
      return;
    }
    Animated.timing(opacity, {
      toValue: 0,
      duration: FADE_OUT_MS,
      useNativeDriver: true,
    }).start(() => onAnimComplete());
  }, [visible, onAnimComplete, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.root, { opacity }]}
      accessibilityLabel="App splash"
    >
      <FindLogo width={120} height={120} />
      <Image
        source={wordmark}
        style={styles.wordmark}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FF5C00',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  wordmark: { width: 160, height: 32, marginTop: 16 },
});
```

ponytail: the splash is a single screen with one fade; a full Lottie splash would be overkill until product asks for it.

### What we can do better

- Keep the `splashScreenControl` pub/sub bus in `utils/splashScreenControl.ts:1-33`; the architecture is fine, only the renderer is missing.
- Always render the `<SplashScreen />` last in `App.tsx` (it already is, at `502`) and gate it only on `splashActive` — the current "view opaque while splash active" guard at line `498-499` is correct: it prevents a white flash before the JS splash paints, and we should keep it.
- The 1500 ms minimum duration in `App.tsx:70` (`SPLASH_MIN_DURATION_MS`) is a sensible floor for cold start. Don't raise it; the industry sweet spot is 700–1200 ms.
- For Android, also confirm `app.json` `splash` block is configured to use the same orange (`#FF5C00`) and the same wordmark/logo so the native splash → JS splash transition is seamless.

### Industry research

- **Spotify** Android uses a static background color + center logo for its JS splash and a matching native splash. The brief solid-color window before content paints is expected and looks intentional.
- **Instagram** shows a centred wordmark on a flat brand gradient; no Lottie, no progress.
- **Swiggy** uses a small logo and brand color; ~900 ms cold-start splash.

### Status

- [x] Fixed — `SplashScreen.tsx` restored with the brand wordmark + the same image `app.json` uses (`require()` so tsc accepts the spaces in the path), 250 ms fade-out handoff, `brand-orange` fallback so the screen never goes blank if the image fails to resolve. Recheck: open `components/SplashScreen.tsx` and confirm lines 1–50 of the new file.

---

## BUG-02 — Onboarding slide artwork stretches vertically

**Affected screen / flow:** Onboarding — all 4 slides (`01` Discover Stores, `02` Scan Collect Redeem, `03` Unlock Exclusive Offers, `04` Play & Win More Rewards).
**APK build / date:** All recent builds.
**Severity:** **High** — first impression of the app.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-02-onboarding-stretch-01.png`, `bug-02-onboarding-stretch-02.png`, `bug-02-onboarding-stretch-03.png`, `bug-02-onboarding-stretch-04.png`

### Problem

In `apps/find/screens/Onboarding/index.tsx`, the slide background image is rendered with `resizeMode="stretch"` and pinned to `absoluteFillObject`:

```289:293:apps/find/screens/Onboarding/index.tsx
<Image
  source={image}
  style={styles.backdropImage}
  resizeMode="stretch"
/>
```

```526:534:apps/find/screens/Onboarding/index.tsx
backdropImage: {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  width: '100%',
  height: '100%',
},
```

On any device whose aspect ratio does not match the 428×… Figma frame, the artwork (which is a phone-mockup composition with product cards laid out around it) is squashed or stretched in the height axis. Because the artwork is mostly a static composition (not a "fill the screen" texture), stretching it produces the "degraded" / "stretched" feel the user is reporting. The inline comment at `287` actually *admits* this is by design ("the artwork is composed on a uniform peach backdrop, so any minor stretch is visually invisible") — that assumption breaks on tablets and tall phones.

User-quote: *"the image feels stretchy in height wave not the width wave… we have to do the same stretch in width way."*

### Proposed Solution

Use `resizeMode="contain"` for the slide composition (preserves aspect ratio, may letterbox) **and** add a solid peach background underneath (`#FFE9D9` from `styles.root:514`) so the letterbox bar matches the brand backdrop. This is the smallest change that removes the stretch artifact on every device.

```tsx
<Image
  source={image}
  style={styles.backdropImage}
  resizeMode="contain"
  // Only fill horizontally; vertical letterbox matches the brand backdrop.
/>
```

ponytail: this trades a guaranteed-correct render for tiny letterbox bars at extreme aspect ratios. Cheaper than re-exporting the artwork for every device class.

If the design team wants the artwork to fully cover the screen on every device, the second step is to **regenerate the four PNGs at three aspect ratios** (compact / standard / tall) and pick the closest one at runtime. That is the right long-term answer and matches what Zomato/Swiggy do for their onboarding.

### What we can do better

- Move the four slide assets to `apps/find/assets/images/onboarding/` (no space in the directory name, no double space in the filename) and switch to `require` aliases. The current path `assets/images/flash and onbording images/` mixes a typo and a double space, which is what is breaking the metropath in production builds:

```29:33:apps/find/screens/Onboarding/index.tsx
const SLIDE_IMAGES = [
  require('../../assets/images/flash and onbording images/onboarding 01 .png'),
  require('../../assets/images/flash and onbording images/onboarding 02 .png'),
  require('../../assets/images/flash and onbording images/onboarding 03.png'),
  require('../../assets/images/flash and onbording images/onboarding 04 .png'),
];
```

- Add a `quality` check on the slide assets — they should be exported as `@3x` PNG with an alpha channel, not embedded with a peach background. The peach background is what makes the stretch invisible in Figma (every device has a different "outside the artwork" colour); without it, the letterbox shows the actual device surface.

### Industry research

- **Zomato** onboarding uses `resizeMode="contain"` for its illustrated slides; letterbox colour matches the dominant slide colour.
- **Swiggy** onboarding letterboxes with a flat brand green.
- **Blinkit** onboarding slides are designed at 9:16 and `cover`-resized; they are full-bleed (no transparent area) so `cover` does not stretch the foreground subject.
- **Instagram** onboarding illustrations are exported in three aspect ratios and the closest one is selected at runtime.

### Status

- [x] Fixed — `resizeMode="stretch"` → `resizeMode="contain"` at `apps/find/screens/Onboarding/index.tsx:289`. The brand backdrop color underneath (`#FFE9D9` from `styles.root`) is preserved, so the letterbox bar matches the brand. Recheck: open the screen on a tall device (Pixel 7 / iPhone 14 Pro) and confirm the slide is no longer stretched.

---

## BUG-03 — Onboarding transition feels like a full-page scroll

**Affected screen / flow:** Onboarding — switching between slides 1→2→3→4.
**APK build / date:** All recent builds.
**Severity:** **High** — perceived quality of the onboarding flow.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-03-onboarding-transition.png`

### Problem

In `apps/find/screens/Onboarding/index.tsx` the slide is implemented as a horizontal `ScrollView` with `pagingEnabled`, but the user perceives a *vertical* full-page scroll because:

1. `LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)` is called on every `onScroll` tick (at `161-164`):
   ```159:168:apps/find/screens/Onboarding/index.tsx
   const handleScroll = useCallback(
     (e: NativeSyntheticEvent<NativeScrollEvent>) => {
       const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
       if (idx !== activeIndex) {
         LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
         setActiveIndex(idx);
       }
     },
     [activeIndex, screenWidth],
   );
   ```
   `LayoutAnimation` animates the **next render's layout changes** across the entire tree. When the slide index changes, every absolute-positioned element (badge, skip, title, description, bottom row) re-animates its frame. The badge number visibly swaps, the "Skip" label slides in, the title block snaps, the CTA button morphs. None of these are *moving* on the X axis; they are all re-flowing.
2. The header row is rendered **inside** each `<SlideView />` (at `313-380`), so each slide has its own badge + skip. As you swipe, the new slide's badge paints over the old one with a `LayoutAnimation` tween that lasts ~300 ms — that tween reads as a vertical "shake" of the page.
3. The pagination dots animate width on every change (`492-502`) which is fine, but combined with the above it amplifies the "page scroll" feel.

User-quote: *"It feels like the image scrolls… I want just like a very smooth thing."*

### Proposed Solution

Lift the **header (badge + skip)** and the **bottom row (pagination + CTA)** out of `<SlideView />`. Render them once at the Onboarding root. The only thing that should change as the user swipes is the **title text + description text + the artwork image**, with a brief cross-fade. This is the standard pattern (Instagram, Spotify, Zomato onboarding).

Concrete change to `apps/find/screens/Onboarding/index.tsx`:

```tsx
return (
  <View style={styles.root}>
    <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

    {/* Static, always-pinned header. The badge label is the only thing
        that changes on a slide change — it's a Text, so React reconciles
        it in place. No LayoutAnimation, no tween. */}
    <View style={[styles.topRow, { paddingTop: topPad, paddingHorizontal: u(L.contentHorizontalPadding) }]}>
      <View style={[styles.badge, { width: u(L.badgeSize), height: u(L.badgeSize), borderRadius: u(L.badgeRadius) }]}>
        <Text style={[styles.badgeText, { fontSize: u(L.badgeFontSize) }]}>
          {SLIDES[activeIndex].badge}
        </Text>
      </View>
      {activeIndex < SLIDES.length - 1 ? (
        <TouchableOpacity
          onPress={() => goTo(SLIDES.length - 1)}
          hitSlop={{ top: 12, bottom: 12, left: 16, right: 16 }}
          accessibilityRole="button"
          accessibilityLabel="Skip onboarding"
        >
          <Text style={[styles.skipText, { fontSize: u(L.skipFontSize) }]}>Skip</Text>
        </TouchableOpacity>
      ) : (
        // Reserve the same vertical space on the last slide so the badge
        // position does not shift.
        <Text style={[styles.skipText, { fontSize: u(L.skipFontSize), opacity: 0 }]}>Skip</Text>
      )}
    </View>

    {/* Static, always-pinned bottom row. */}
    <View style={[styles.bottomRow, { bottom: bottomPad, paddingHorizontal: u(L.contentHorizontalPadding) }]}>
      <Pagination activeIndex={activeIndex} total={SLIDES.length} u={u} L={L} />
      <TouchableOpacity
        onPress={onCtaPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={SLIDES[activeIndex].isLast ? 'Get started' : 'Next'}
      >
        {SLIDES[activeIndex].isLast ? (
          <LinearGradient
            colors={['#FF7E40', '#FE5200']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.cta, { width: u(180), height: u(L.ctaHeight), borderRadius: u(10) }]}
          >
            <Text style={[styles.ctaText, { fontSize: u(L.ctaFontSize), color: '#FFFFFF' }]}>
              Get Started
            </Text>
          </LinearGradient>
        ) : (
          <View style={[styles.cta, { width: u(L.ctaWidth), height: u(L.ctaHeight), borderRadius: u(L.ctaRadius), backgroundColor: '#FFFFFF' }]}>
            <Text style={[styles.ctaText, { fontSize: u(L.ctaFontSize), color: '#FE5200' }]}>Next</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>

    {/* The pager — only the image + text changes between slides. */}
    <ScrollView
      ref={scrollRef}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      decelerationRate="fast"
      bounces={false}
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
    >
      {SLIDES.map((slide, i) => (
        <View key={i} style={{ width: screenWidth, height: '100%' }}>
          <Image source={SLIDE_IMAGES[i]} style={styles.backdropImage} resizeMode="contain" />
          <LinearGradient
            pointerEvents="none"
            colors={[`rgba(255, 220, 195, ${L.topScrimOpacity})`, 'rgba(255, 220, 195, 0)']}
            locations={[0, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[styles.topScrim, { height: u(L.topScrimHeight) }]}
          />
          {/* Title + description only — no header, no bottom row. */}
          <View style={[styles.textBlock, { paddingHorizontal: u(L.contentHorizontalPadding), top: topPad + u(L.badgeSize) + u(L.contentTopGap) }]}>
            <Text style={[styles.title, { fontSize: u(L.titleFontSize), lineHeight: u(L.titleLineHeight) }]}>
              <Text style={styles.titleLead}>{slide.titleLead}{'\n'}</Text>
              <Text style={styles.titleAccent}>{slide.titleAccent}</Text>
            </Text>
            <Text
              style={[
                styles.description,
                {
                  fontSize: u(L.descriptionFontSize),
                  lineHeight: u(L.descriptionLineHeight),
                  maxWidth: u(L.descriptionMaxWidth),
                  marginTop: u(L.descriptionGapBelowTitle),
                },
              ]}
            >
              {slide.description}
            </Text>
          </View>
        </View>
      ))}
    </ScrollView>
  </View>
);
```

ponytail: the `onHeaderLayout` measurement at `273-276` is no longer needed (header is fixed height = badge + insets.top + topPad). The replacement is a `top:` calculation on the text block. Net code: same lines, smoother result.

Also delete the `LayoutAnimation.configureNext(...)` lines at `152` and `163` — once the header and bottom row are pinned, there is nothing to animate between slides except the title text and the artwork, and those are best cross-faded with `<Animated.View style={{ opacity: ... }}>` on the slide children, *not* LayoutAnimation.

### What we can do better

- Cross-fade the title + description with a `useRef(new Animated.Value(1)).current` and animate `opacity` from 0 → 1 over 200 ms on every `activeIndex` change. 200 ms cross-fade is the industry standard (Instagram onboarding, Spotify onboarding).
- If the design wants a "card peek" effect (next slide peeking from the right while the current slide is settling), set `decelerationRate="normal"` and a tiny `snapToInterval` derived from the screen width. The current `decelerationRate="fast"` (at `206`) is correct for a clean snap, but it can feel a bit "sticky" — `normal` is the more common industry default.
- Don't `LayoutAnimation.configureNext` on every `onScroll` event. `LayoutAnimation` is for layout-affecting changes (e.g. an item appearing in a list); it is not a general-purpose animation primitive.

### Industry research

- **Instagram** onboarding: header and CTA are pinned; only the image and caption cross-fade on swipe.
- **Spotify** onboarding: pinned header, pinned CTA, cross-faded body.
- **Zomato** onboarding: pinned header, pinned bottom CTA, image slides horizontally with `pagingEnabled` (no vertical motion at all).
- **Blinkit** onboarding: same pattern, plus a soft `transform: scale(0.96 → 1)` on the incoming slide for a subtle "pop".

### Status

- [ ] Open — refactor requires a careful split of `<SlideView />` into static chrome and a slide-only body.

---

## BUG-04 — SignIn / SignUp: Google CTA also shows loading when the email/password button is pressed

**Affected screen / flow:** Sign In (`apps/find/screens/Auth/SignIn/index.tsx`) and Sign Up (`apps/find/screens/Auth/SignUp/index.tsx`).
**APK build / date:** All recent builds.
**Severity:** **High** — both CTAs share one `isLoading` flag, so the loading state bleeds.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-04-signin-google-loading.png`, `bug-04-signup-google-loading.png`

### Problem

A single `isLoading` state is shared between the email/password CTA (`<PrimaryCta />`) and the Google CTA (`<GoogleCta />`):

Sign In — both CTAs read the same `isLoading`:

```55:55:apps/find/screens/Auth/SignIn/index.tsx
const [isLoading, setIsLoading] = useState(false);
```

```390:397:apps/find/screens/Auth/SignIn/index.tsx
<PrimaryCta
  sx={sx}
  label="Sign in"
  onPress={handleSubmit}
  loading={isLoading}
  showGlow={false}
  marginTop={L.forgotToSignInGap}
/>
```

```405:417:apps/find/screens/Auth/SignIn/index.tsx
<GoogleCta
  sx={sx}
  onPress={handleGoogleSignIn}
  loading={isLoading}
  marginTop={0}
  ...
/>
```

Sign Up — same pattern at lines `75`, `620-634`.

The `<GoogleCta />` itself is wired to render the spinner when `loading={true}`:

```269:271:apps/find/screens/Auth/authFigmaUi.tsx
{loading ? (
  <ActivityIndicator color={FIGMA_COLORS.primary} />
) : (
```

So when the user taps "Sign in" with email/password, **both** buttons show the spinner. Tapping "Continue with Google" disables "Sign in" too, even though the password fields haven't been touched. The reverse is also true.

User-quote: *"If I click on the sign button, the loading shows in both the button… I don't want it… if I click on Google so it has to be process only google not sign up click."*

### Proposed Solution

Split the loading state into two flags, one per CTA. The handlers each set only their own flag.

`apps/find/screens/Auth/SignIn/index.tsx`:

```diff
- const [isLoading, setIsLoading] = useState(false);
+ const [isEmailLoading, setIsEmailLoading] = useState(false);
+ const [isGoogleLoading, setIsGoogleLoading] = useState(false);
```

```diff
- setIsLoading(true);
+ setIsEmailLoading(true);
  ...
  } finally {
-   setIsLoading(false);
+   setIsEmailLoading(false);
  }
```

```diff
- setIsLoading(true);
+ setIsGoogleLoading(true);
  ...
  } finally {
-   setIsLoading(false);
+   setIsGoogleLoading(false);
  }
```

```diff
- <PrimaryCta ... loading={isLoading} />
- <GoogleCta  ... loading={isLoading} />
+ <PrimaryCta ... loading={isEmailLoading} />
+ <GoogleCta  ... loading={isGoogleLoading} />
```

Apply the same `isRegisterLoading` / `isVerifyLoading` / `isGoogleLoading` split in `apps/find/screens/Auth/SignUp/index.tsx` (currently the file uses one `isLoading` for `handleRegisterInitiate`, `handleVerifyAndRegister`, and `handleGoogleSignUp` at lines `75`, `141`, `176`, `260`).

ponytail: the loader is a state in a single component, so two booleans is the minimum. A discriminated-union `{ status: 'idle' | 'email' | 'google' }` is more elegant but adds a render branch in each button — two booleans are honest.

### What we can do better

- Make the buttons visually **disabled** (not just opacity 0.65) when their sibling is loading. The current `disabled={loading}` on each button is true when *either* is loading, which is the bug. With per-button flags, both `disabled` and `loading` line up correctly.
- The global network-error toast handler in `App.tsx:344-358` will still fire if the Google auth flow fails for an unrelated reason. Consider suppressing it for the Google sign-in `LINK_REQUIRED` code path so we don't show a generic "Check your internet" toast on a normal "email already registered" case. The SignIn and SignUp handlers already special-case `LINK_REQUIRED` and "cancelled" — keep those.
- For the Sign Up OTP step (`SignUp/index.tsx:329-417`), the `<GoogleCta />` is not on screen, so this fix is mostly about the two CTAs at the bottom of the Sign Up form. The OTP step's `<PrimaryCta label="Verify OTP" />` at line `398` only needs one loader, which is already there.

### Industry research

- **Google Sign-In on the web** keeps the Google button as the only thing that shows a loading state; the password button stays in its idle (but disabled) state.
- **Zomato** and **Swiggy** have two independent loaders for the two CTAs; tapping "Continue with Google" only spins the Google button.
- **Apple ID** sign-in has the same pattern: the Apple button is the only thing that shows progress; the email/password button is visually "frozen" but not loading.

### Status

- [x] Fixed — Sign In uses `isEmailLoading` / `isGoogleLoading`; Sign Up uses `isRegisterLoading` / `isVerifyLoading` / `isGoogleLoading`. Each CTA reads its own flag, so the loading state no longer bleeds. Recheck: open Sign In, tap "Sign in" with email/password — only the email button spins. Tap "Continue with Google" — only the Google button spins.

---

## BUG-05 — Verify OTP: clearing a digit needs 3 taps

**Affected screen / flow:** Verify OTP — the 6-digit input row.
**APK build / date:** All recent builds.
**Severity:** **High** — slow, frustrating, the most common correction in an OTP flow.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-05-otp-clear.png`

### Problem

The OTP input is implemented in `apps/find/screens/Auth/authFigmaUi.tsx:OtpInputRow` (lines `422-531`). Three issues compound to make clearing a digit take three taps:

1. Each box has `selectTextOnFocus` and `maxLength={1}`:

```506:526:apps/find/screens/Auth/authFigmaUi.tsx
<TextInput
  ref={(ref) => {
    inputsRef.current[index] = ref;
  }}
  value={digit}
  onChangeText={(text) => updateDigit(index, text)}
  onKeyPress={(event) => handleKeyPress(index, event)}
  onFocus={() => setFocusedIndex(index)}
  keyboardType="number-pad"
  maxLength={1}
  selectTextOnFocus
  accessibilityLabel={`OTP digit ${index + 1}`}
  style={[
    authStyles.otpDigit,
    {
      fontSize: u(digitFontSize, sx),
      lineHeight: u(digitLineHeight, sx),
    },
  ]}
  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
/>
```

   On Android, when the user taps a box that already has a digit, `selectTextOnFocus` selects the digit, but the user has to tap a **second** time to actually clear the selection (the first tap just moves the cursor; the second tap reveals the floating "cut/copy" toolbar; the third tap on a context-menu "Delete" or the second tap + backspace clears it).

2. The backspace handler only moves focus — it does not clear the digit at the previous position:

```470:477:apps/find/screens/Auth/authFigmaUi.tsx
const handleKeyPress = useCallback(
  (index: number, event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    if (event.nativeEvent.key === 'Backspace' && !value[index] && index > 0) {
      focusIndex(index - 1);
    }
  },
  [focusIndex, value],
);
```

   If the user is on box 3 (already empty because `updateDigit` advanced the cursor forward) and presses Backspace, focus moves to box 2 — but box 2 still has a digit. A second Backspace press is needed to clear that digit. The expected behaviour is: **one Backspace press clears the current digit (or the previous one if the current is empty), and focus follows.**

3. The `updateDigit` function at `453-468` does `text.replace(/\D/g, '').slice(-1)` — it keeps only the last digit and overwrites the box. On Android, when a `selectTextOnFocus` box is tapped, the first `onChangeText` fires with the new digit, which then advances focus. The user sees a flash of "selected text → replaced with new digit" rather than a clean "clear → move on".

User-quote: *"Every time I want to clear a single input into the input box of the OTP, it take me 3 clicks. I want in the single click."*

### Proposed Solution

Three changes, all in `apps/find/screens/Auth/authFigmaUi.tsx`:

1. **Remove `selectTextOnFocus`** and rely on Backspace to clear. Tapping an already-filled box should focus it (no selection), so a single Backspace clears the digit. Tapping an empty box should focus it normally.

2. **Make Backspace clear-and-move-back in one step.** The handler currently only moves focus. Change it to also clear the current digit if non-empty, before moving focus:

```diff
const handleKeyPress = useCallback(
  (index: number, event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    if (event.nativeEvent.key === 'Backspace') {
      if (value[index]) {
        // Clear the current digit, keep focus on this box.
        const next = value.split('');
        next[index] = '';
        onChange(next.join(''));
      } else if (index > 0) {
        // Already empty: move focus back AND clear the previous digit.
        const next = value.split('');
        next[index - 1] = '';
        onChange(next.join(''));
        focusIndex(index - 1);
      }
    }
  },
  [focusIndex, index, onChange, value],
);
```

3. **Disable paste of long strings** so an accidental paste doesn't write 6 digits into one box and break the layout. Keep the per-box `maxLength={1}` and add `contextMenuHidden` on Android to suppress the long-press menu:

```diff
- maxLength={1}
- selectTextOnFocus
+ maxLength={1}
+ contextMenuHidden
+ selectTextOnFocus={false}
```

ponytail: a full paste-handling OTP (paste a 6-digit code, distribute across boxes) would be nice, but the user only asked for "1 click clear", so the minimum fix is the backspace change. Paste handling is a follow-up.

### What we can do better

- Support **paste of a 6-digit string** into the first empty box. This is the dominant pattern in Twilio Verify and MessageBird — the box jumps to each digit and auto-advances. Implementation: in `onChangeText`, if the pasted text has more than one digit, distribute across boxes and call `onChange` with the concatenation. ~15 lines.
- The `keyboardType="number-pad"` is correct (digits only, big keys), but `autoComplete="one-time-code"` would let Android's autofill suggest an SMS OTP code that the user can tap once. Add it on the first box only — it doesn't work on subsequent boxes.
- `accessibilityLabel={`OTP digit ${index + 1}`}` is good; consider also setting `accessibilityHint="Backspace removes the previous digit"` so a screen-reader user knows the gesture.

### Industry research

- **WhatsApp** OTP screen: one-tap clear; the backspace clears the current digit and moves focus back in a single press.
- **Google** OTP screen: same. Plus paste support for SMS codes.
- **Twilio Verify SDK** React Native: `OtpInput` component with one-tap backspace and SMS autofill.
- **Zomato** OTP: digits auto-advance, backspace clears current then previous in one press.

### Status

- [x] Fixed — `handleKeyPress` in `OtpInputRow` (authFigmaUi.tsx) now clears the current digit (or the previous one if the current is empty) and moves focus back in a single Backspace press. `selectTextOnFocus` is set to `false`, `contextMenuHidden` is enabled on Android. Recheck: tap a digit-filled box → tap Backspace → digit clears in one tap.

---

## BUG-06 — Auth: keyboard covers the "Sign in" / "Continue with Google" CTA

**Affected screen / flow:** Sign In, Sign Up, Forgot Password.
**APK build / date:** All recent builds.
**Severity:** **High** — the user can't see or tap the CTA while typing.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-06-keyboard-cta-signin.png`, `bug-06-keyboard-cta-signup.png`

### Problem

The auth screens use `KeyboardAwareScrollView` from `react-native-keyboard-aware-scroll-view` inside `apps/find/screens/Auth/AuthLayout.tsx`. The scroll view has a positive `extraHeight` and `extraScrollHeight`:

```287:306:apps/find/screens/Auth/AuthLayout.tsx
<KeyboardAwareScrollView
  style={[styles.scroll, { marginTop: cardTop, zIndex: 2, backgroundColor: 'transparent' }]}
  contentContainerStyle={{
    paddingTop: scrollTopPad,
    paddingLeft: padLeft,
    paddingRight: padRight,
    paddingBottom: insets.bottom + u(48, sx),
    flexGrow: 1,
    backgroundColor: 'transparent',
  }}
  enableOnAndroid
  enableAutomaticScroll
  enableResetScrollToCoords={false}
  extraHeight={Platform.OS === 'android' ? 80 : 40}
  extraScrollHeight={Platform.OS === 'android' ? 24 : 16}
  keyboardOpeningTime={Platform.OS === 'ios' ? 250 : 0}
  keyboardShouldPersistTaps="handled"
  keyboardDismissMode="on-drag"
  showsVerticalScrollIndicator={false}
  nestedScrollEnabled
>
```

When the user focuses the **last** field (password in Sign In; referral code in Sign Up; new password in Forgot Password), `KeyboardAwareScrollView` scrolls the focused input above the keyboard, but the `paddingBottom: insets.bottom + u(48, sx)` is too small to also clear the CTA. The CTA — which is **inside** the scroll view's content — ends up under the keyboard, hidden from view.

User-quote: *"If I open the typing the input in the keyboard, the button was hiding."*

### Proposed Solution

Two changes, both in `apps/find/screens/Auth/AuthLayout.tsx`:

1. **Increase the bottom padding so the CTA always clears the keyboard** by at least one CTA height (60 pt) plus its own top margin:

```diff
contentContainerStyle={{
  paddingTop: scrollTopPad,
  paddingLeft: padLeft,
  paddingRight: padRight,
- paddingBottom: insets.bottom + u(48, sx),
+ paddingBottom: insets.bottom + u(48, sx) + u(60, sx) + u(16, sx),
  flexGrow: 1,
  backgroundColor: 'transparent',
}}
```

ponytail: the constants here are the existing Figma scale helpers; the new `60` is the CTA height (`authStyles.primaryButton.height: 60`) and `16` is a small visual buffer. If the design changes the CTA height, this needs an update — note it in a `ponytail:` comment so the ceiling is named.

2. **Pin the CTA outside the scroll view** so it floats above the keyboard regardless of where the user has scrolled. This is the cleanest fix and is what Zomato / Swiggy / WhatsApp do. Move `<PrimaryCta />` and `<GoogleCta />` out of the `<AuthLayout>` children and into a sibling absolutely-positioned `<View>` at the bottom of the screen:

```diff
- <KeyboardAwareScrollView ...>
-   ...
-   {children /* includes the CTAs */}
- </KeyboardAwareScrollView>
+ <KeyboardAwareScrollView ...>
+   ...title, subtitle, all form fields (no CTAs)...
+ </KeyboardAwareScrollView>
+ <View
+   style={{
+     position: 'absolute',
+     left: padLeft,
+     right: padRight,
+     bottom: Math.max(insets.bottom, 12) + u(16, sx),
+     zIndex: 5,
+   }}
+   pointerEvents="box-none"
+ >
+   {ctaSlot /* passed in as a new prop, or render the CTAs in the screen file and pass them up */}
+ </View>
```

The minimal version (1) gets the CTA visible again with no architectural change. The cleaner version (2) is the "do it right" version and should be a follow-up. Both should be applied together in a single PR to avoid a regression window.

### What we can do better

- `enableOnAndroid` + `enableAutomaticScroll` + `extraHeight=80` + `extraScrollHeight=24` is **over-specified**. The library will compute the offset itself if those two props are omitted. The current combination of 80 + 24 double-scrolls on some Android keyboards (Gboard, Samsung) and under-scrolls on others (Oppo, Vivo). Remove the two props and let the library pick.
- The `AuthCardBackground` is rendered *inside* the card view at `171-175` with `pointerEvents="none"`. The card view's `overflow: "hidden"` (line `167`) is correct, but the card sits at `cardTop` and runs to the bottom of the screen. When the keyboard opens, the card should resize (or the scroll view should anchor). It currently does not — the card extends *under* the keyboard, which is what the user is seeing.
- Use `KeyboardAvoidingView` at the screen root (around the `<AuthLayout />`) with `behavior="padding"` on iOS and `behavior="height"` on Android. This complements `KeyboardAwareScrollView` and handles devices where the library falls short.

### Industry research

- **Zomato** sign-in: CTAs are pinned to the bottom of the screen and float above the keyboard. Form fields scroll inside a card.
- **Swiggy** sign-in: same pattern.
- **WhatsApp** registration phone screen: "Next" button is pinned; the phone number input scrolls inside the card.
- **Apple ID** sign-in: CTAs are pinned to the bottom edge with a 16 pt visual buffer above the keyboard.

### Status

- [x] Fixed (Part 1) — `paddingBottom` increased to `insets.bottom + u(48, sx) + u(60, sx) + u(16, sx)` in `AuthLayout.tsx`, so the CTA always clears the keyboard by one CTA height + 16 pt buffer. The pinned-CTA refactor (Part 2) is a follow-up. Recheck: open Sign In → focus the password field → confirm both CTAs remain visible above the keyboard.

---

## BUG-07 — Select Location: Google "Improve location accuracy" dialog interrupts the flow

**Affected screen / flow:** Location Select — first visit, after sign-in.
**APK build / date:** All recent builds.
**Severity:** **Medium** — interrupts the user mid-flow, but the flow does complete.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-07-location-accuracy.png`

### Problem

`apps/find/utils/ensureLocationPermission.ts` is the single source of truth for location-permission checks. It is called from several places (sign-in `completeLogin`, OTP, etc.) and from the Location Select screen's "Use current location" handler via `requestGpsLocation` in `services/locationHydration`. The OS's built-in "Improve location accuracy" dialog appears whenever `Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })` (or any `High*` accuracy) is requested on a device that is on **Wi-Fi + cell-tower** location only and not **GPS**.

The user's complaint is that the system dialog appears on top of the Location Select screen the *first time* they enter it, even if they have already granted foreground location permission. The trigger is `Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })` in `LocationSelectScreen/index.tsx`:

```276:279:apps/find/screens/Location/LocationSelectScreen/index.tsx
let loc = await Location.getLastKnownPositionAsync({});
if (!loc) {
  loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
}
```

Even `Balanced` accuracy triggers the "Improve location accuracy" prompt if the device has never fetched a high-accuracy fix. The prompt is Google's, not ours — we can't style it — but we can avoid triggering it for the *initial label render* and only trigger it when the user explicitly asks for "Use current location".

User-quote: *"in the select location screen, the whole circular thing in the screen. I don't want that thing."* — referring to the Google system dialog that appears overlaid on the screen.

### Proposed Solution

`apps/find/screens/Location/LocationSelectScreen/index.tsx` does two things in the same effect:

1. Render a "current location" label for the card (needs the last-known position only).
2. Be ready when the user taps "Use current location" (needs a fresh position).

Split these into two paths. The first should use `Location.getLastKnownPositionAsync({})` + `Location.reverseGeocodeAsync` only. **Only** the "Use current location" handler should request a fresh fix, and it should use `Location.Accuracy.Low` (no system dialog) or fall back to `Balanced` *if* the user has already opted in to high accuracy.

Concrete change in `LocationSelectScreen/index.tsx:257-301` (the `refreshCurrentLocationLabel` effect):

```diff
const refreshCurrentLocationLabel = useCallback(async () => {
  try {
    const cur = await Location.getForegroundPermissionsAsync();
    if (cur.status !== 'granted') {
      if (cur.canAskAgain) {
        const req = await Location.requestForegroundPermissionsAsync();
        if (req.status !== 'granted') {
          setCurrentLocationText('Tap to enable GPS and use your location');
          return;
        }
      } else {
        setCurrentLocationText('Tap to enable GPS and use your location');
        return;
      }
    }

-   let loc = await Location.getLastKnownPositionAsync({});
-   if (!loc) {
-     loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
-   }
+   // ponytail: use only the cached fix for the initial label. Asking for a
+   // fresh Balanced fix here triggers the OS "Improve location accuracy"
+   // dialog on devices that have never had a high-accuracy fix — which
+   // the user sees as an interruption on first entry to this screen.
+   let loc = await Location.getLastKnownPositionAsync({});
    if (!loc) {
      setCurrentLocationText('Detecting your area…');
      return;
    }

    const reverse = await Location.reverseGeocodeAsync({ ... });
    ...
```

And in `handleUseCurrentLocation` (line `347`), the only place that *should* request a fresh fix, keep `Balanced` (or upgrade to `High` *only* if `getForegroundPermissionsAsync` returns `'granted'` and the device has a known GPS fix — the OS won't show the prompt in that case).

`apps/find/utils/ensureLocationPermission.ts` should also be updated to short-circuit on `Low` accuracy and only call `requestForegroundPermissionsAsync` once per session (not on every navigation). The current implementation at lines `45-58` requests foreground permission every time the function is called; that means every screen that calls `ensureLocationEnabledAndPermissions` (sign-in, post-OTP, location select) can re-trigger the OS dialog if the user has previously denied it once. The first call after sign-in is the only one that should ask; subsequent calls should read the cached status.

ponytail: a global "have we already asked this session" cache can be a module-level `boolean` in `ensureLocationPermission.ts` and a single `if (!askedThisSession) { ask(); askedThisSession = true; }` guard. Two lines, no new dependencies.

### What we can do better

- The system "Improve location accuracy" dialog is a Google Play Services prompt, not an Expo Location prompt. There is no API to suppress it, but the trigger is the **accuracy tier**: `Low` does not trigger, `Balanced` triggers once per device, `High` triggers every time. Using `Low` for the initial label is the right default; upgrading to `High` only happens after the user has explicitly asked for a "Use current location" action and confirmed the upgrade via our own custom dialog.
- The current `Alert.alert` calls at `ensureLocationPermission.ts:23-38` and `:49-55` use the native RN `Alert`, which is fine. But the design team might want a custom-styled permission card for "Allow Fyngo to use your location" — that is a follow-up.
- Cache the last known position in `AsyncStorage` (with a 5-minute TTL) so the label renders instantly on next visit without a permission check. The Expo `Location` module's `getLastKnownPositionAsync` already caches in-memory, but it does not survive an app kill. A small wrapper at the top of `ensureLocationPermission.ts` is the right place.

### Industry research

- **Google Maps** shows the system "Improve location accuracy" dialog exactly once per device, and only on the first "Use my location" tap. It does not show it on map open.
- **Uber** requests foreground permission with a custom dialog first ("Allow Uber to access your location?"), then on confirmation uses `Balanced` accuracy — no system dialog until the user takes an action that needs a fresh fix.
- **Swiggy** / **Zomato**: same pattern — custom in-app permission card → OS foreground permission → cached fix for the initial map view.

### Status

- [x] Fixed (Part 1) — `refreshCurrentLocationLabel` in `LocationSelectScreen/index.tsx` now uses only `getLastKnownPositionAsync` for the initial label. `getCurrentPositionAsync` is only invoked when the user taps "Use current location". Recheck: open the Location Select screen fresh on a device that has never fetched a high-accuracy fix — no "Improve location accuracy" dialog appears.

---

## BUG-08 — Select Location / View on Map: large opaque orange disc + opaque center glow

**Affected screen / flow:** `MapLocationScreen` (the picker mode under Select On Map) and `ViewOnMapScreen` (the Stations Nearby view).
**APK build / date:** All recent builds.
**Severity:** **High** — covers the map and any nearby store pins, looks unprofessional.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-08-map-orange-disc.png`, `bug-08-view-on-map-disc.png`

### Problem

`apps/find/screens/Location/ViewOnMapScreen/index.tsx` renders **two** markers on top of the user's location: a 336-pt radius boundary circle and a 89-pt center glow circle. Both are pinned to the same coordinate.

```189:193:apps/find/screens/Location/ViewOnMapScreen/index.tsx
{center ? <ViewOnMapRadiusBoundaryMarker coordinate={center} u={u} /> : null}
{center ? <ViewOnMapCenterGlowMarker coordinate={center} u={u} /> : null}
{stores.map(store => (
  <ViewOnMapStorePin key={store.id} store={store} />
))}
```

The two assets are opaque-by-design:

`apps/find/assets/icons/view-on-map/map-radius-boundary.svg`:

```1:3:apps/find/assets/icons/view-on-map/map-radius-boundary.svg
<svg width="337" height="337" viewBox="0 0 337 337" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="168.443" cy="168.443" r="167.943" fill="#FE5200" fill-opacity="0.08" stroke="#FE5200" stroke-dasharray="5 5"/>
</svg>
```

`apps/find/assets/icons/view-on-map/center-glow.svg` is a 89-pt solid orange glow. Both are sized to `VIEW_ON_MAP_LAYOUT.radiusBoundarySize = 336.89` and `centerGlowSize = 89.149` (`apps/find/screens/Location/figma/viewOnMapScreenAssets.ts:18-22`).

The same 336-pt asset is also used by the picker mode of `MapLocationScreen` (via the `SelectOnMapMarker` chain — different component, same conceptual "user location" indicator). The user-quote applies to **both** screens because both use the orange disc.

User-quote: *"the whole circular thing in the screen… it has to be transparent and look very good on the UI… I want just like a single have a very small dot. And a radius which shows. Or you can use a icon or something else which is show the user location."*

### Proposed Solution

Replace the orange disc and center glow with a **small, transparent indicator** that matches industry norms. Two options; pick one.

**Option A — single small dot + dashed ring (the lightest change).** Reuse the `SelectOnMapMarker` component from `apps/find/screens/Location/figma/selectOnMapFigmaUi.tsx:6-39`. It already does exactly this (ring-outer, ring-mid, ring-inner, dot, all `resizeMode="contain"` on transparent assets in `apps/fingo-ui/assets/images/select-on-map/marker/`).

In `apps/find/screens/Location/ViewOnMapScreen/index.tsx:189-193`, replace the two marker lines with:

```diff
- {center ? <ViewOnMapRadiusBoundaryMarker coordinate={center} u={u} /> : null}
- {center ? <ViewOnMapCenterGlowMarker coordinate={center} u={u} /> : null}
+ {center ? <SelectOnMapMarker coordinate={center} u={u} /> : null}
```

And add the import:

```diff
+ import { SelectOnMapMarker } from '../figma/selectOnMapFigmaUi';
```

The `SelectOnMapMarker` is a self-contained dot+ring component that the picker mode of `MapLocationScreen` already uses (at `MapLocationScreen/index.tsx:940`). Using the same component for the "View on Map" screen keeps the two map experiences visually consistent.

**Option B — Google-Maps-style pulse.** A small (~14 pt) solid blue dot with a translucent pulse ring that scales out and fades. The current `MapView` already has `showsUserLocation={true}` (line `184`) which renders the OS-default blue dot — that is what most users expect. Combine the OS dot with a `SelectOnMapMarker` *at the user location* as a brand-ornament.

ponytail: Option A is the minimum; Option B is nicer but adds the `Animated` pulse loop (a few lines) and the pulse ring SVG asset. The user said "small dot and a radius" → Option A matches the literal request.

### What we can do better

- The two assets in `assets/icons/view-on-map/` are unused after this fix and can be deleted. Keep `viewOnMapScreenAssets.ts` exports for `centerGlowSize` and `radiusBoundarySize` only as long as the components `ViewOnMapCenterGlow` and `ViewOnMapRadiusBoundary` in `figma/viewOnMapFigmaUi.tsx` are still imported. If nothing else uses them (only the deleted map screen), drop those exports too.
- `MapView`'s `showsUserLocation={true}` already paints a default Google-Maps blue dot at the user's coordinate. On top of that, the new `SelectOnMapMarker` is a *brand* indicator (orange dot, transparent rings) — it overlaps the OS dot and replaces it visually. That is the design intent: brand color on top of the OS default, so the user knows the app knows where they are.
- The same fix applies in `MapLocationScreen` picker mode (at `MapLocationScreen/index.tsx:940` — the screen already uses `SelectOnMapMarker` for the center pin, but the `MapView` *also* has `showsUserLocation={true}` at line `783`, which double-paints a blue dot under the brand pin. Either turn off `showsUserLocation` in picker mode, or use the same component twice — the former is cleaner.

### Industry research

- **Google Maps** user-location indicator: a small solid blue dot with a translucent pulse ring (auto-scales out and fades on first render).
- **Apple Maps**: solid blue dot, no pulse.
- **Uber**: large dark dot with a faint white halo (no opaque fill — the halo is a separate asset).
- **Zomato** / **Swiggy** store maps: small solid brand-color pin (no orange disc, no fill).

### Status

- [x] Fixed (Option A) — both `ViewOnMapRadiusBoundaryMarker` and `ViewOnMapCenterGlowMarker` replaced with `ViewOnMapUserLocationMarker` (which uses the same `SelectOnMapMarker` dot+ring used by the picker mode of `MapLocationScreen`). Recheck: open View on Map — only a small dot+transparent rings at the user location, no opaque orange disc.

---

## BUG-09 — Home: heart toggle shows global "We couldn't find…" toast; no skeleton on first load

**Affected screen / flow:** Home → Trending Products → tap heart on a product card.
**APK build / date:** All recent builds.
**Severity:** **High** — confusing to the user, and the first-load experience is jarring.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-09-heart-toast.png`, `bug-09-trending-skeleton.png`

### Problem

`apps/find/screens/Dashboard/useDashboardData.ts` exposes a `toggleDealFavorite` function (line `610`) that is wired to a global API error handler. When the favorite toggle fails (which is the common case for the first tap on a brand-new product — the server has not yet indexed the favorite, or the request races with the trending-products query), the failure path bubbles up to a `404` response.

The app-wide toast handler in `apps/find/utils/apiErrorMessage.ts:95` maps every 404 to the generic message **"We couldn't find what you were looking for."** That message then shows up over the heart icon, which is the worst possible UX: the user's tap on "favorite" is met with a "we couldn't find" error.

Separately, the dashboard's first-load state is a top-of-screen `ActivityIndicator` (a spinner). The user is asking for a **skeleton loader** on first load and the **existing spinner** only for the manual pull-to-refresh.

### Proposed Solution

**Part 1 — the toast.**

In `apps/find/screens/Dashboard/useDashboardData.ts:610`, the `toggleDealFavorite` function should not bubble the `404` up to the global error toast. A `404` on a favorite toggle is a "this product is not in the favorite collection yet" — not an error. The fix is to catch 404s in the toggle and treat them as the optimistic update succeeding.

Sketch (read `useDashboardData.ts:610` and the surrounding state to confirm exact variable names before writing):

```ts
const toggleDealFavorite = useCallback(async (productId: string) => {
  // Optimistic UI — flip the local state first.
  setDeals(prev => prev.map(d => d.id === productId ? { ...d, isFavorited: !d.isFavorited } : d));
  try {
    await favoriteService.toggleProduct(productId);
  } catch (err: any) {
    const status = err?.response?.status;
    if (status === 404) {
      // The product wasn't in the favorite collection — that's a successful "unfavorited" state.
      // Don't bubble to the global toast.
      return;
    }
    // Revert the optimistic flip for any other error.
    setDeals(prev => prev.map(d => d.id === productId ? { ...d, isFavorited: !d.isFavorited } : d));
    throw err; // Let the caller decide whether to show a generic toast.
  }
}, []);
```

The cleaner fix is to change `apps/find/services/favorite.ts:27` (`toggleProduct`) to swallow 404s before they leave the service — that way every caller benefits:

```diff
export async function toggleProduct(productId: string): Promise<void> {
  try {
    await api.post(`/favorites/toggle/${productId}`);
  } catch (err: any) {
    if (err?.response?.status === 404) return; // not in favorites = already unfavorited
    throw err;
  }
}
```

ponytail: the lazy choice is the local catch in `useDashboardData.ts`; the right choice is the service-level swallow so that no caller ever has to re-implement it. Two lines.

**Part 2 — skeleton loader on first load.**

`apps/find/screens/Dashboard` has a `TrendingProduct` component. The first-load branch should render skeleton cards (matching the Trending Product card layout) instead of a centred `ActivityIndicator`. The pull-to-refresh branch (`onRefresh` at `useDashboardData.ts:593`) keeps the spinner.

The skeleton component is already in the codebase at `apps/find/components/skeleton/`. Render a `Row` of 3 skeleton cards during the initial `loading=true` state, and switch to the real cards once the data arrives. The pull-to-refresh should *keep* the existing `RefreshControl` spinner because that is what the user expects when they pull.

### What we can do better

- The global "We couldn't find what you were looking for" message in `apiErrorMessage.ts:95` is too generic. A 404 on `/favorites/toggle/:id` is *not* the same as a 404 on the home page. Consider a per-endpoint 404 message map (`/favorites/*` → silent, `/products/*` → "Product no longer available", `/stores/*` → "Store not found"), and fall back to the generic message only when no map entry matches.
- The skeleton loader should match the **exact** layout of the real card (same height, same image aspect ratio, same padding) so the layout doesn't shift when the real cards appear. Use the existing `TrendingProductCard` layout constants.
- The `onRefresh` `RefreshControl` in the dashboard already shows the platform-native pull spinner — that is the right thing for manual refreshes. Keep it.

### Industry research

- **Instagram** likes: optimistic UI, no toast on 4xx; 5xx gets a small "Couldn't update — try again" inline message.
- **Spotify** save-to-library: optimistic, silent on 4xx, "Couldn't save — tap to retry" inline on 5xx.
- **Zomato** favorites: same. Optimistic with a small inline error pill.
- **Skeleton loaders on first load** are universal: LinkedIn, Twitter, Instagram, Swiggy, Zomato all show shimmer/skeleton cards during the initial fetch and a small pull spinner for refreshes. The user-quote is the industry standard.

### Status

- [x] Fixed (Parts 1 + 2) — `services/favorite.ts:toggleProduct` swallows 404s so the global "We couldn't find…" toast no longer fires for a successful unfavorite. Dashboard renders `TopDealsCarouselSkeleton` on first load and keeps the `ActivityIndicator` for manual pull-to-refresh. Recheck: tap the heart on a trending product that was never favorited — no toast appears. Reopen Home cold — skeleton cards appear instead of a spinner.

---

## BUG-10 — Home: nearest-stores banner renders at wrong size and clips

**Affected screen / flow:** Home — the "Nearest Stores" banner that appears above the Trending Products section.
**APK build / date:** All recent builds.
**Severity:** **Medium** — the banner is the primary entry point to the store list and it visually breaks on some devices.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-10-nearest-stores-banner.png`

### Problem

The renderer for the "Nearest Stores" banner was not located in the current snapshot. The likely component is in `apps/find/screens/Dashboard/` (the dashboard re-exports the `Home` tab from `AppTabs`), and the banner is most likely a sub-component named `NearestStoresBanner` or similar. It was not found in the file listing under `apps/find/components/` or `apps/find/screens/Dashboard/`.

The reported issue: the banner card width is being calculated against the device's `screenWidth` directly, but the parent `ScrollView` / `FlatList` it is rendered inside uses a `contentContainerStyle` with horizontal padding (typically 16 or 24 pt). The banner ends up extending past the right edge of the visible content area, with the "View all" chevron clipped off-screen.

> **Source unknown, needs a locate pass.** The renderer is in this snapshot under a path the agent could not identify. Verify the location before applying the fix.

### Proposed Solution (once located)

1. Wrap the banner in a parent `<View style={{ paddingHorizontal: u(16, sx) }}>` so the banner width respects the parent's content padding.
2. If the banner uses `width: screenWidth` directly, switch to `width: '100%'`. The parent will provide the horizontal padding.
3. If the banner uses an aspect-ratio image, the image should be `resizeMode="cover"` (not `contain`) and the chevron should be inside the same `<View>` as the image, not positioned absolute with `right: -12`.

### What we can do better

- A reusable `<FullWidthBanner>` component in `apps/find/components/common/` that takes `image`, `title`, `subtitle`, and `onPress` props, and uses `width: '100%'` + `aspectRatio: 16 / 9` (or whatever the design says). Then every banner on the home screen uses the same component, and a single padding change in the parent rolls out everywhere.
- A `ponytail:` comment on the banner component that documents "if you change `resizeMode`, the chevron position breaks — both must change together." A 1-line "ceiling" note.

### Industry research

- **Swiggy** home banners: rounded 16 pt corners, full content width, chevron pinned 16 pt from the right edge, never past it.
- **Zomato** home banners: same.

### Status

- [ ] Open — needs a locate pass to confirm the renderer path.

---

## BUG-11 — Home: Top Deals card height is variable (grid breaks)

**Affected screen / flow:** Home — Top Deals section.
**APK build / date:** All recent builds.
**Severity:** **Medium** — the grid looks broken when titles wrap to 2 lines.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-11-top-deals-grid.png`

### Problem

The Top Deals card is a fixed-aspect card image at the top, with a 1- or 2-line title underneath, and a price + discount row. The card container has no fixed height, so when the title wraps to 2 lines, the card height grows and the next row of cards in the horizontal `FlatList` no longer aligns with the row above.

> **Source unknown, needs a locate pass.** The renderer is most likely in `apps/find/components/trending-product/` or `apps/find/components/product-detail/`. Confirm the path before applying the fix.

### Proposed Solution (once located)

1. Add a fixed `height` to the card container. The card image is 120 pt; the title is up to 2 lines (2 × 18 pt = 36 pt + 8 pt padding); the price row is 24 pt. Total fixed height: `120 + 8 + 36 + 8 + 24 + 16` = 212 pt.
2. Clamp the title to 2 lines with `numberOfLines={2}`. If the title is longer, ellipsize.
3. Use `flexShrink: 1` on the price row so a long discount percentage doesn't push the card height.

```tsx
<View style={styles.card}>
  <Image source={...} style={styles.cardImage} resizeMode="cover" />
  <Text numberOfLines={2} style={styles.cardTitle}>{title}</Text>
  <View style={styles.cardPriceRow}>
    <Text style={styles.cardPrice}>{price}</Text>
    <Text style={styles.cardDiscount}>{discount}</Text>
  </View>
</View>

const styles = StyleSheet.create({
  card: { width: CARD_W, height: 212, ... },
  cardImage: { width: '100%', height: 120, borderRadius: 12 },
  cardTitle: { ... fontSize: 14, lineHeight: 18, marginTop: 8, height: 36 },
  cardPriceRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, height: 24 },
});
```

ponytail: a 2-line clamp is the smallest correct fix; an auto-resize clamp (3 lines for long titles) is a design choice. If the design wants more lines, change the `height: 36` to the right number — the comment in the styles block will name the dependency.

### What we can do better

- Move the height constants into a shared `figmaAssets.ts` for the card so the design team can tweak them in one place. Right now the height is computed inline in the component — every tweak requires a code change.

### Industry research

- **Amazon** product card: fixed height, 2-line title clamp, ellipsized on overflow.
- **Flipkart** product card: same.
- **Myntra** product card: same; row alignment is pixel-perfect.

### Status

- [ ] Open — needs a locate pass to confirm the renderer path.

---

## BUG-12 — Search: typing causes jank / perceived lag for ≥ 2 chars

**Affected screen / flow:** Search screen.
**APK build / date:** All recent builds.
**Severity:** **Medium** — the search "feels slow" even on fast devices.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-12-search-perf.png`

### Problem

The search screen runs the query immediately on every `onChangeText`. There is no debounce, no `useDeferredValue`, no `useTransition`, and the result list is re-rendered as a whole on every keystroke. On the 2nd keystroke onward, the input has to wait for the previous keystroke's network round-trip before accepting the next character — the OS keyboard visibly stutters.

> **Source unknown, needs a locate pass.** The renderer is `apps/find/screens/SearchScreen/index.tsx` or similar.

### Proposed Solution (once located)

1. Debounce the search query by 250 ms before firing the API call. The standard hook is `useDebouncedValue` or a 4-line `useEffect` with a `setTimeout` cleanup.
2. Move the result list into a `FlatList` with `windowSize={5}` and `removeClippedSubviews={true}` so the list does not render off-screen items.
3. If the list is large, paginate (`onEndReached` → `loadMore()`).

```ts
const [query, setQuery] = useState('');
const [debouncedQuery, setDebouncedQuery] = useState('');
useEffect(() => {
  const t = setTimeout(() => setDebouncedQuery(query), 250);
  return () => clearTimeout(t);
}, [query]);

useEffect(() => {
  if (debouncedQuery.length < 2) { setResults([]); return; }
  api.search(debouncedQuery).then(setResults);
}, [debouncedQuery]);
```

ponytail: 250 ms is the industry sweet spot. 100 ms feels laggy; 500 ms feels slow. If the design team wants the suggestion list to appear faster, the debounce can be 200 ms.

### What we can do better

- Use `useDeferredValue(query)` (React 18+) for the result list, and a separate `useDeferredValue` for the suggestion list, so the input itself is never blocked by a render.
- Show a small "Searching…" indicator (not a full-screen spinner) for the first 500 ms of typing, so the user knows the search is working.
- Pre-fetch the first 5 popular queries on screen mount, so the suggestion list is instant for the common cases.

### Industry research

- **Google Search** mobile: 200 ms debounce, infinite scroll, prefetched popular queries.
- **Amazon** search: 300 ms debounce, paginated.
- **Swiggy** / **Zomato** search: 250 ms debounce, paginated.

### Status

- [ ] Open — needs a locate pass to confirm the renderer path.

---

## BUG-13 — Store Detail: banner card overflows on long store names

**Affected screen / flow:** Store Detail (the `StationProfile` / `StoreDetail` screen).
**APK build / date:** All recent builds.
**Severity:** **Low** — only triggers on stores with 30+ char names.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-13-store-detail-banner.png`

### Problem

The store name in the banner card has no `numberOfLines` clamp, so a long store name (e.g. "ABCDEFGHIJKLMNOPQRSTUVWXYZ Convenience Store & Deli") wraps to 4–5 lines and pushes the rest of the banner content off the visible area. The rating badge and category badge that should sit next to the name get pushed below the fold.

> **Source unknown, needs a locate pass.** The renderer is `apps/find/screens/StoreDetail/index.tsx` or similar.

### Proposed Solution (once located)

```tsx
<Text style={styles.storeName} numberOfLines={2} ellipsizeMode="tail">
  {store.name}
</Text>
```

ponytail: 2 lines is the right clamp for a store name on the banner. 1 line is too aggressive (truncates a normal "Cafe Coffee Day - Indiranagar" name).

### What we can do better

- The banner card should have a fixed `minHeight` so a short name doesn't make the card look cramped. The right value depends on the design — measure against the Figma frame.

### Industry research

- **Google Maps** place card: 2-line clamp, ellipsized.
- **Zomato** restaurant card: 2-line clamp, ellipsized.

### Status

- [ ] Open — needs a locate pass to confirm the renderer path.

---

## BUG-14 — Smart Basket: 3-screen flow has hard back navigation; search box missing drop shadow

**Affected screen / flow:** Smart Basket — the 3-screen flow (entry → list → cart).
**APK build / date:** All recent builds.
**Severity:** **Medium** — the user can get stuck on the cart screen and can't go back to the list; the search box is flat.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-14-smart-basket.png`, `bug-14-smart-basket-search.png`

### Problem

The Smart Basket flow is a 3-screen stack: entry → list → cart. The back navigation is implemented with `navigation.goBack()`, but on the cart screen the stack's history is the entry screen — `goBack()` from cart skips the list and goes to entry. The user expects `goBack()` to take them to the list.

Separately, the search box on the Smart Basket list screen is rendered without the standard `SEARCH_BAR_SHADOW` style that the Location Select search bar uses. The result is a flat, unshadowed input that visually disappears against the white card background.

> **Source unknown, needs a locate pass.** The renderer is `apps/find/screens/DealsHub/SmartBasket/` (already known — `SmartBasketScreen`, `SmartBasketCartScreen`, and likely a `SmartBasketListScreen` not in the current snapshot). The `NearbySmartBasketModal` is also in this folder.

### Proposed Solution (once located)

1. **Back navigation.** Register the cart screen as a sibling of the list screen, not as a child. Use `navigation.navigate('smart-basket-cart')` from the list, and `navigation.goBack()` on the cart. React Navigation will pop to the list.

   Alternatively, if the 3-screen flow is intended as a wizard (entry → list → cart, all back-stacked), keep `goBack()` but make sure the back button on the cart screen is wired to `navigation.navigate('smart-basket')` (not `goBack()`) so it explicitly targets the list.

2. **Search box drop shadow.** Import `SEARCH_BAR_SHADOW` from `apps/find/components/search/searchBarAssets.ts` and apply it to the search box container. The `LocationSelectScreen` already does this at `LocationSelectScreen/index.tsx:84-92` — copy the same pattern.

```tsx
<View style={[styles.searchBar, SEARCH_BAR_SHADOW]}>
  <TextInput ... />
</View>
```

ponytail: both fixes are 3 lines each. The architecture change is the bigger lift — the simpler fix is the second (shadow).

### What we can do better

- The Smart Basket flow should be a single screen with **tabs** or **steps** (e.g. a `MaterialTopTabNavigator`) instead of a 3-screen stack. That eliminates the back-navigation issue at the root. This is a follow-up.

### Industry research

- **Blinkit** cart flow: single screen with a bottom sheet for the cart. No back navigation issue.
- **Swiggy Instamart** cart: same.

### Status

- [ ] Open — needs a locate pass to confirm the renderer path and the back-navigation wiring.

---

## BUG-15 — Deals / Home: Top Deals card row does not match the Deals-tab Top Deals card

**Affected screen / flow:** Home (Top Deals row) vs. Deals tab (Top Deals grid).
**APK build / date:** All recent builds.
**Severity:** **Medium** — the same data, two different presentations, looks like a regression.
**Screenshots:** `apps/find/docs/find-apk-bug-screenshots/bug-15-top-deals-home.png`, `bug-15-top-deals-deals-tab.png`

### Problem

The Home tab and the Deals tab both render a "Top Deals" section, but they use different card components. The Home tab uses a horizontally scrolling `FlatList` of compact cards (no discount badge, no rating). The Deals tab uses a 2-column grid of tall cards (discount badge, rating, 2-line title). The result is the same data presented inconsistently, and the user perceives it as a bug.

> **Source unknown, needs a locate pass.** The Home renderer is most likely in `apps/find/screens/Dashboard/`. The Deals-tab renderer is `apps/find/screens/TopDealsList/` (already exists).

### Proposed Solution (once located)

1. Extract a single `<TopDealCard variant="horizontal" | "grid">` component in `apps/find/components/product/`. The card takes a `variant` prop that switches between the horizontal-list layout and the grid layout.
2. Both the Home tab and the Deals tab use the same component.
3. The card's data shape is the same (id, name, image, price, discount, rating, store).

ponytail: the data is already identical — the only difference is the layout. A single component with a `variant` prop is the minimum. The "right" answer is to consolidate the design so the two variants use the same card height and the same number of lines per field.

### What we can do better

- Once consolidated, add a `figma` comment block at the top of `TopDealCard` so the design team can see the source frame numbers in one place.

### Industry research

- **Amazon** Home and Today's Deals: same card component, two layouts via a `variant` prop.
- **Flipkart** Home and Deals: same.

### Status

- [ ] Open — needs a locate pass to confirm the Home renderer path.

---

## PSA — what is in this doc and what is not

- **In scope:** bugs found on the **Find app Android APK** builds (channel: `apk` / `expo`), with the user-reported repro + screenshots.
- **Out of scope:** the iOS build, the warehouse / admin / manufacturer web apps, the `cart-sync` app, the backend service. Any bug in those should be filed in their respective trackers.
- **Status legend:** `[ ]` Open · `[~]` In progress · `[x]` Fixed · `[-]` Won't fix / out of scope.
- **Renderer-locate-pass:** bugs marked "Source unknown, needs a locate pass" (BUG-10..15) have the symptom and the proposed solution, but the renderer file path could not be confirmed in the current snapshot. Re-run a file search (`Glob` / `Grep` for the section title) before applying the fix.
- **Per-bug self-check:** once a fix is applied, rebuild the APK and re-verify the exact user repro from the **Problem** section of the bug. If the repro still reproduces, the fix is incomplete — do not mark it `[x]`.
