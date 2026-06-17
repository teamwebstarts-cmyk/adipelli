/**
 * Mock ad banners for the home page. Each banner is a wide image
 * with a title, a link, and a position slot so the carousel can
 * order them correctly.
 */

import { pickBannerImage } from "./images";
import { newId } from "./helpers";

export interface MockBanner {
  id: string;
  imageUrl: string;
  link: string;
  title: string;
  position: number;
}

export const MOCK_BANNERS: MockBanner[] = [
  {
    id: newId("ad_"),
    imageUrl: pickBannerImage(0),
    link: "fyngo://promo/fall-deals",
    title: "Fall Deals — Up to 30% Off",
    position: 1,
  },
  {
    id: newId("ad_"),
    imageUrl: pickBannerImage(1),
    link: "fyngo://promo/coffee-streak",
    title: "Coffee Streak: Free 7th Cup",
    position: 2,
  },
  {
    id: newId("ad_"),
    imageUrl: pickBannerImage(2),
    link: "fyngo://promo/smart-basket",
    title: "Smart Basket — Save up to $25",
    position: 3,
  },
  {
    id: newId("ad_"),
    imageUrl: pickBannerImage(3),
    link: "fyngo://promo/referral",
    title: "Refer a Friend, Get $5",
    position: 4,
  },
  {
    id: newId("ad_"),
    imageUrl: pickBannerImage(4),
    link: "fyngo://promo/gas-discount",
    title: "10¢ Off Per Gallon This Week",
    position: 5,
  },
  {
    id: newId("ad_"),
    imageUrl: pickBannerImage(5),
    link: "fyngo://promo/rewards",
    title: "Unlock Gold Tier Rewards",
    position: 6,
  },
  {
    id: newId("ad_"),
    imageUrl: pickBannerImage(6),
    link: "fyngo://promo/new-user",
    title: "New User Special: 20% Off",
    position: 7,
  },
  {
    id: newId("ad_"),
    imageUrl: pickBannerImage(7),
    link: "fyngo://promo/weekend",
    title: "Weekend Brunch Deals",
    position: 8,
  },
];
