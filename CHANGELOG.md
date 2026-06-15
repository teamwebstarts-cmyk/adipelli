# Changelog

## [Unreleased] — 2026-06-15

### Added — Promotional Products
- New `PromoProduct` entity: admin-defined promotions for individual products.
- Backend: 3 new Mongoose collections (`PromoProduct`, `PromoProductProgress`, `PromoProductClaim`).
- Backend: 1 new field on `Product` (`isPromotional`, default `false`) and 1 on `User` (`promoCoins`, default `0`).
- Backend: new `/api/v1/promo-products/*` admin and public routes.
- Admin: new "PROMOTION MANAGEMENT" sidebar section with List / Create / Edit / Progress pages.
- Admin: `ConditionsBuilder` component with 8 pre-built condition templates.
- Finder: Home "Top Deals" carousel and dedicated TopDealsList page now driven by promo products (fall back to legacy `/home/feed` top deals when no promos exist).
- Finder: product detail screen is gated to promo products only (non-promo products show a "No active promo" empty state).
- Finder: receipt-scan flow auto-matches scanned items to active promos (UPC exact, then fuzzy name), credits coins silently with a toast notification.
- Socket.IO deviation: backend has no socket server, so earnings are surfaced via the existing `/streak/scan` response payload (`promoEarnings`).

### Changed — Breaking
- The product detail screen in Finder is no longer accessible for non-promo products. Any client code that navigated to it for a non-promo product will see a "No active promo" empty state with a back button.
- `dealsHub.ts` got a comment-only change documenting the deliberate split between store-owner deals (unchanged) and the new promo products.
- `IDealCard` gained optional `kind`, `isPromo?`, `promoProductId?` fields. Backward compatible.
- `IRewardsSummary` gained a `promoCoins` field. The visible home coin badge = `basePoints + promoCoins`. The tier (bronze/silver/gold) is **not** affected by `promoCoins` and reads only from `rewardsCashbackByTier`.
