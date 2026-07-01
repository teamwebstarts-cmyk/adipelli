import { isCoffeeStreakPartnerStore } from "../utils/coffeeStreakPartner";

describe("isCoffeeStreakPartnerStore", () => {
  it("requires isStreakPartner true and active status", () => {
    expect(isCoffeeStreakPartnerStore({ isStreakPartner: true, status: "active" })).toBe(true);
    expect(isCoffeeStreakPartnerStore({ isStreakPartner: true })).toBe(true);
    expect(isCoffeeStreakPartnerStore({ isStreakPartner: false })).toBe(false);
    expect(isCoffeeStreakPartnerStore({ isStreakPartner: true, status: "inactive" })).toBe(false);
  });
});
