/**
 * Regression guard for the home Top Deals carousel.
 *
 * Bug: `mapFeedToDashboardState` used to end with
 * `.filter((deal) => !!deal.promoProductId)`. Only
 * `mapPromoDealToProductCard` sets that field, so every ordinary deal card
 * was silently dropped — the carousel rendered empty whenever the backend
 * returned regular deals (the normal case).
 *
 * These tests assert that both promo and regular deal cards survive mapping,
 * and that a card with no offer at all is still dropped.
 */

import { mapDealToProductCard, mapPromoDealToProductCard } from "../screens/Dashboard/homeDataMappers";

const baseDeal = {
  productId: "mock-product-001",
  productName: "Coca-Cola Classic",
  productImage: "https://example.com/cola.png",
  brand: "Coca-Cola",
  category: "Drinks",
  storeId: "mock-store-001",
  storeName: "Victoria Convenience Store",
  originalPrice: 2.2,
  dealPrice: 1.65,
  dealDescription: "Save 25%",
  isFavorited: false,
};

describe("regular deal cards survive mapping", () => {
  it("maps a deal that has a savings percentage", () => {
    const card = mapDealToProductCard(
      { ...baseDeal, savingsPercent: 25 } as never,
      0,
    );
    expect(card).not.toBeNull();
    expect(card?.badge).toBe("25% OFF");
    expect(card?.productId).toBe("mock-product-001");
  });

  it("does NOT set promoProductId on a regular deal", () => {
    const card = mapDealToProductCard(
      { ...baseDeal, savingsPercent: 25 } as never,
      0,
    );
    // This is precisely why the old promoProductId filter broke the carousel.
    expect(card?.promoProductId).toBeUndefined();
  });

  it("still produces a card when only a coupon value is present", () => {
    const card = mapDealToProductCard(
      {
        ...baseDeal,
        savingsPercent: null,
        couponType: "percentage",
        couponValue: 30,
      } as never,
      0,
    );
    expect(card?.badge).toBe("30% OFF");
  });

  it("drops a deal that carries no offer at all", () => {
    const card = mapDealToProductCard(
      { ...baseDeal, savingsPercent: null } as never,
      0,
    );
    expect(card).toBeNull();
  });
});

describe("promo cards still carry their promo id", () => {
  it("maps an active promo with a coin reward", () => {
    const card = mapPromoDealToProductCard(
      {
        ...baseDeal,
        promoProductId: "mock-promo-001",
        coinReward: 50,
        badgeLabel: "Spend $5",
        status: "active",
        startsAt: new Date(Date.now() - 86_400_000).toISOString(),
        endsAt: new Date(Date.now() + 86_400_000).toISOString(),
      } as never,
      0,
    );
    expect(card).not.toBeNull();
    expect(card?.promoProductId).toBe("mock-promo-001");
    expect(card?.badge).toBe("Spend $5");
  });

  it("drops an expired promo", () => {
    const card = mapPromoDealToProductCard(
      {
        ...baseDeal,
        promoProductId: "mock-promo-001",
        coinReward: 50,
        badgeLabel: "Spend $5",
        status: "active",
        startsAt: new Date(Date.now() - 172_800_000).toISOString(),
        endsAt: new Date(Date.now() - 86_400_000).toISOString(),
      } as never,
      0,
    );
    expect(card).toBeNull();
  });
});
