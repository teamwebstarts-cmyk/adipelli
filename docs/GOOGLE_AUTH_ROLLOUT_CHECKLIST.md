# Google Auth Rollout Checklist

## Phase 0: Configuration
- Set backend envs:
  - `GOOGLE_ALLOWED_AUDIENCES`
  - `GOOGLE_WEB_CLIENT_ID` (optional for web callback routes)
  - `GOOGLE_WEB_CLIENT_SECRET` (optional for web callback routes)
  - `GOOGLE_ANDROID_CLIENT_ID_FIND`, `GOOGLE_IOS_CLIENT_ID_FIND`
  - `GOOGLE_ANDROID_CLIENT_ID_CARTSYNC`, `GOOGLE_IOS_CLIENT_ID_CARTSYNC`
- Set app envs:
  - Find:
    - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_FIND`
    - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_FIND`
    - optional `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_FIND`
  - Cart-Sync:
    - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_CARTSYNC`
    - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_CARTSYNC`
    - optional `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_CARTSYNC`

## Phase 1: Backend-first deployment
- Deploy backend changes without enabling app UI in production first.
- Verify `/auth` accepts Google tokens for configured audiences.
- Verify local+same-email account returns `409 LINK_REQUIRED`.
- Verify role safety:
  - Find app only customer accounts.
  - Cart-Sync blocks customer-only accounts.

## Phase 2: Cart-Sync rollout
- Release Cart-Sync with updated Google env vars.
- Test:
  - Existing Google owner login.
  - Local account with same email gets link-required message.
  - Customer account blocked on Cart-Sync.

## Phase 3: Find rollout
- Release Find with Google sign-in handler and env vars.
- Test:
  - New Google customer account creation.
  - Existing local account receives `LINK_REQUIRED`.
  - Onboarding routing still works after Google login.

## Phase 4: Linking flow validation
- Test `/users/me/link/google` from an authenticated local account.
- Confirm email mismatch and subject conflict return safe errors.

## Monitoring
- Watch backend logs:
  - `[Auth][Google]`
  - `[Auth][GoogleLink]`
- Monitor 4xx rates for `LINK_REQUIRED` and auth failures.
- Track successful Google sign-ins by app over 24-48 hours.
