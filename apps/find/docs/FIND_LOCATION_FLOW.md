# Find App — Location Permission & Home Sync Flow (Reference)

**Last updated:** 2026-06-23 (fixes applied)

> **Status (2026-06-23):** No default city fallback; user must set location; permission asked once per session on explicit action; sign-in no longer prompts location; Select screen label-only until user confirms; saved location used for search/routes/maps.

> **Companion docs:** [`FIND_APK_BUGS.md`](FIND_APK_BUGS.md) BUG-07/08, [`FYNGO_SECURITY_PRODUCTION.md`](FYNGO_SECURITY_PRODUCTION.md) S-17, [`FIND_AUTHENTICATION_FLOW.md`](FIND_AUTHENTICATION_FLOW.md)

---

## APK bug: location selected but Home empty (only banners)

**Symptom (reported):** User picks location on APK; Home header may update but **stores, categories chips, and product cards stay empty** — only banners load.

**Root cause (frontend):** After selecting a location, `useDashboardData` reserved `lastFetchKeyRef` for the new coordinates but often served a **stale React Query cache** or **skipped refetch** when the key matched a prior in-flight reservation. `location_updated` did not invalidate `homeFeed` cache.

**Fix (2026-06-23):** On `location_updated` / `locationService.subscribe`: `invalidateQuery(homeFeed)`, clear `lastFetchKeyRef`, pass `force: true` to `fetchWithCache` when coordinates change. `applyLocation` now `await`s recent-location persistence before navigating Home.

**Note:** If coords are in the US but seed stores are elsewhere, backend `pickRandomStoresForHome` still returns showcase stores — Home should not be empty after fix.

---

| Sawal | Jawab |
|-------|-------|
| Pehli baar permission kab? | **Onboarding par nahi.** Sign-in / Sign-up ke baad (`ensureLocationEnabledAndPermissions`). Location Select khulte hi **dobara** prompt ho sakta hai. |
| Location kahan save hoti hai? | Phone: `AsyncStorage` key `fyngo_current_location`. Server: sirf **recent locations** list — alag “current location” field **nahi hai**. |
| Home location kahan se? | Singleton `locationService` → `useDashboardData` (`locationName`, `coordinates`). |
| Kuch na mile to? | **No default city.** Home shows “Set your location” + modal until user picks (saved recents or GPS/search/map). |
| Select par GPS dikhe par Home update na ho? | **UX gap:** Select screen sirf **label** update karti hai. Home tab tab update hota hai jab **“Use Current Location”** tap karein ya search/recent/map se **select** karein. |

---

## Quick answers (English)

| Question | Answer |
|----------|--------|
| First permission prompt? | After **sign-in/sign-up**, not onboarding. **Again** on Location Select mount. |
| Where is location stored? | **AsyncStorage** locally; backend **recent locations** only. |
| Home data source? | `locationService` singleton + `useDashboardData` React state. |
| Default fallback? | **None** — user-driven only (Zomato/Swiggy-style). |
| GPS label on Select ≠ Home? | Label is **UI-only** until user confirms via tap/select. |

---

## Permission timeline (first-time user)

```mermaid
flowchart LR
  subgraph noPrompt [No OS prompt]
    Splash[Splash cold start]
    Onboard[Onboarding]
    AgeVer[Age verification]
    HomeMount[Home first mount]
  end

  subgraph prompt [OS permission may appear]
    SignIn[Sign-in sign-up success]
    LocSelect[Location Select open]
    UseGPS[Tap Use Current Location]
    MapPick[Map picker]
    Directions[Store directions]
  end

  Splash --> Onboard --> SignIn
  SignIn -->|ensureLocationEnabledAndPermissions| LocSelect
  LocSelect -->|requestForegroundPermissionsAsync| UseGPS
  SignIn --> AgeVer --> HomeMount
  HomeMount -->|hydrateUserLocation no prompt| BhopalFallback[Bhopal fallback]
```

| Step | Screen | OS prompt? | File |
|------|--------|------------|------|
| 1 | Cold start | No | `App.tsx` — reads cached location only |
| 2 | Onboarding | No | `InterestSelection.tsx` — explicitly removed |
| 3 | Sign-in / Sign-up | **Yes** | `ensureLocationPermission.ts`; SignIn L122, SignUp L231/L309 |
| 4 | Home dashboard | No | `hydrateUserLocation({ requestPermission: false })` |
| 5 | Location Select (first visit) | **Yes again** | `LocationSelectScreen/index.tsx` L259–268 |
| 6 | Map picker | Maybe | `MapLocationScreen/index.tsx` L410 |
| 7 | Directions / navigation | Yes | `storeDetailRouteHelpers.ts`, `RouteNavigation` |

**Why multiple popups:** No `askedThisSession` guard in `ensureLocationPermission.ts` (recommended in FIND_APK_BUGS BUG-07, **not implemented**). Sign-in, Location Select, and Map each call `requestForegroundPermissionsAsync` independently.

---

## Location Select / Map — what happens on tap

**Routes:** `location-select` (`LocationSelectScreen`), `map-location` mode `new`/`picker` (`MapLocationPickerScreen` in `MapLocationScreen/index.tsx`).

| User action | Updates Home? | Mechanism |
|-------------|---------------|-----------|
| Screen opens, GPS label shows | **No** — label only | `refreshCurrentLocationLabel` → `setCurrentLocationText` |
| **Use Current Location** | **Yes** | `requestGpsLocation()` → `applyLocation` |
| Search result tap | **Yes** | `fetchPlaceDetailsOnce` → `applyLocation` |
| Recent location tap | **Yes** | `applyLocation` |
| Map confirm / long-press | **Yes** | `savePickedLocation` → `setCurrentLocation` + navigate home |

### `applyLocation` (what actually saves)

1. `locationService.setCurrentLocation(addr)` — memory + `fyngo_current_location` AsyncStorage + pub/sub
2. `locationService.addRecentLocation(addr)` — `POST /users/:id/recent-locations` (max 5, dedupe by address)
3. `DeviceEventEmitter.emit('location_updated')`
4. `navigation.navigate('AppTabs', { screen: 'home' })`

---

## Home screen — read & display

`useDashboardData.ts`:

- **Header pill:** `locationName` (truncated in `Dashboard/index.tsx`)
- **Nearby feed:** `coordinates` → `homeService.getFeed({ lat, lng, radius: 15000 })`
- **Listeners:** `locationService.subscribe`, navigation `focus`, `location_updated` event
- **Mount hydration:** memory → AsyncStorage → recents API → session user recents → **Bhopal fallback** (never prompts)

Tap location pill → `navigation.navigate('location-select')`.

---

## Architecture diagram

```mermaid
flowchart TB
  subgraph client [Find App Client]
    LS[locationService singleton]
    AS["AsyncStorage fyngo_current_location"]
    UD[useDashboardData]
    LSel[LocationSelectScreen]
    Map[MapLocationPicker]
  end

  subgraph backend [Backend]
    Recents["POST users id recent-locations"]
    Feed["POST home feed lat lng"]
    Geo["GET location autocomplete place-details"]
  end

  LSel -->|applyLocation| LS
  Map -->|savePickedLocation| LS
  LS --> AS
  LS -->|addRecentLocation| Recents
  LS -->|subscribe location_updated| UD
  UD -->|getFeed| Feed
  LSel --> Geo
```

---

## Backend APIs (location-related)

| API | Purpose | Persists “current”? |
|-----|---------|---------------------|
| `GET /location/autocomplete` | Search suggestions | No |
| `GET /location/place-details` | Lat/lng for placeId | No |
| `GET /location/directions` | Driving routes | No |
| `GET/POST/DELETE /users/:id/recent-locations` | Recent picks | **Recents only** |
| `POST /home/feed` | Nearby stores/deals | Consumes lat/lng; does not save user location |

Handler: `service-backend/.../controller/src/user.ts` `addRecentLocation`.

**Missing today:** No `PUT /users/:id/current-location` or profile field for live “current location” — device-only via AsyncStorage.

---

## Reported problems — root cause

### A. Multiple location popups

- Sign-in → `ensureLocationEnabledAndPermissions`
- Location Select mount → `requestForegroundPermissionsAsync` again
- Map / directions / UPC scan may prompt again

**Fix:** `askedThisSession` guard; skip re-request on Location Select if already granted at sign-in.

### B. Live GPS on Select but Home doesn’t update

**Not a sync bug — UX gap:** `refreshCurrentLocationLabel` only updates Select screen subtitle. Does **not** call `setCurrentLocation`.

**Fix:** Auto-apply when GPS resolves, or copy: “Tap Use Current Location to set on Home.”

### C. Selection doesn’t save / Home shows wrong city

**Bug C1 — Hydration race (P0):** `useDashboardData` runs `hydrateUserLocation` async on mount. If user picks location **while hydration is in flight**, continuation may call `setCurrentLocation(Bhopal)` or stale recent — **overwriting** the pick.

**Fix:** Re-check `getCurrentLocation()` before any `setCurrentLocation` in hydration; cancel stale async work.

**Bug C2 — Feed cache lag (P2):** React Query may show old stores until new fetch completes. Label updates via `syncLocationState`; store list may lag.

**Bug C3 — `needsLocation` modal dead (P3):** Bhopal fallback always sets coordinates → Home’s 8s/60s location prompt modal almost never fires.

### D. Bhopal default confuses users (P2)

Denied GPS / fresh install → Home shows Bhopal until user changes location. Looks like selection “didn’t work.”

---

## Recommended fixes (not yet implemented)

| Priority | Fix | Files |
|----------|-----|-------|
| P0 | Hydration race: never overwrite if user already set location | `locationHydration.ts`, `useDashboardData.ts` |
| P0 | GPS label on Select: auto-apply or explicit CTA | `LocationSelectScreen/index.tsx` |
| P1 | `askedThisSession` — one permission flow per app session | `ensureLocationPermission.ts` |
| P1 | Skip redundant prompt on Location Select if granted | `LocationSelectScreen/index.tsx` |
| P2 | Invalidate home feed cache on `location_updated` | `useDashboardData.ts` |
| P2 | Show “Default area” when Bhopal fallback used | `Dashboard/index.tsx` |
| P3 | Directions: use saved picker location, not always live GPS | `storeDetailRouteHelpers.ts` |

---

## What works today

- `setCurrentLocation` persists to AsyncStorage and notifies subscribers
- `applyLocation` / map save emit `location_updated` and navigate home
- Home feed re-fetches when `coordinates` change (0ms delay on location change)
- Recent locations sync to backend when logged in
- Onboarding does not pre-prompt location
- BUG-07 Part 1 fixed: Select label uses `getLastKnownPositionAsync` only on mount

---

## Open / missing checklist

| Item | Status |
|------|--------|
| Single permission ask per session | **Fixed** (`askedForegroundThisSession`) |
| Bhopal / hardcoded fallback | **Removed** |
| Hydration race overwrite | **Fixed** (`adoptLocation` guard) |
| Sign-in location prompt | **Removed** (on-demand at Home/Select) |
| Force login / orphan sessions | See [`FIND_AUTHENTICATION_FLOW.md`](FIND_AUTHENTICATION_FLOW.md) |
| Backend “current location” profile field | **Still missing** (device + recents only) |
| Custom pre-prompt before OS dialog | **Open** (S-17) |

---

## Key files

| Area | Path |
|------|------|
| Permission helper | `apps/find/utils/ensureLocationPermission.ts` |
| Location service | `apps/find/services/location.ts` |
| Hydration / Bhopal fallback | `apps/find/services/locationHydration.ts` |
| Location Select | `apps/find/screens/Location/LocationSelectScreen/index.tsx` |
| Map picker | `apps/find/screens/Location/MapLocationScreen/index.tsx` |
| Home data | `apps/find/screens/Dashboard/useDashboardData.ts` |
| Home UI | `apps/find/screens/Dashboard/index.tsx` |
| Backend recents | `service-backend/.../controller/src/user.ts` |
| Geo proxy | `service-backend/.../controller/src/location.ts` |
