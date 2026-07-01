/**
 * Deals (Find app) — Fyngo UI screen assets.
 * Mirrors `apps/fingo-ui/screens/Deals/dealsScreenAssets.ts` but is wired to
 * the existing Find app data sources (IDealCard) instead of mock data.
 *
 * Source of truth for visuals: Figma node 527:1774 (428×926) — orange FYNGO brand.
 */
import BasketIcon from '../../assets/icons/deals/basket-icon.svg';
import ForYouTabIcon from '../../assets/icons/deals/for-you-icon.svg';
import StoredDealsTabIcon from '../../assets/icons/deals/stored-deals-icon.svg';
import { SEARCH_BAR_BORDER } from '../../components/search/searchBarAssets';

export const DEALS_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  /** Taller Deals chrome (tabs + search) — extend gradient like Search Store. */
  headerGradientExtra: 140,
  titleSize: 24,
  titleColor: '#101010',
  subtitleSize: 16,
  subtitleColor: '#020202',
  subtitleOpacity: 0.7,
  tabSwitcherHeight: 60,
  tabSwitcherRadius: 10,
  tabSwitcherBorder: '#ebebeb',
  tabActiveHeight: 50,
  tabActiveBg: '#fe5200',
  searchHeight: 60,
  searchRadius: 15,
  searchBorder: SEARCH_BAR_BORDER,
  bannerHeight: 160,
  bannerWidth: 315,
  bannerRadius: 18,
  bannerGap: 12.52,
  /**
   * Coffee Streak banner carousel — uses the same 385 width as the
   * `ShopDetailRewardsBanner` from the Store Detail screen, with a
   * 12px gap between banners. 385 is the content width inside the
   * screen padding (428 frame − 21.5 × 2 = 385).
   */
  coffeeStreakBannerWidth: 385,
  coffeeStreakBannerGap: 12,
  sectionMarginBottom: 8,
  /** Vertical gap between category sections (Apparel Deals, Bakery Deals, …) */
  sectionGap: 4,
  sectionHeaderMarginTop: 2,
  sectionHeaderMarginBottom: 6,
  sectionBlockMarginBottom: 2,
  /** Card shadow room inside horizontal carousel + gap to next section */
  carouselShadowPad: 14,
  carouselSectionGap: 4,
  dealsRowHeight: 190,
  /** Coin project is currently undefined; force the displayed value to 0. */
  coinAmount: '0',
  /** Top tab: "Stored Deals". Bottom tab: "For You". */
  tabStored: 'Store Deals',
  tabForYou: 'For You',
} as const;

/** Shared carousel spacing for Store Deals + For You category rows */
export const DEALS_CAROUSEL_SPACING = {
  paddingBottom: DEALS_LAYOUT.carouselShadowPad,
  marginBottom: DEALS_LAYOUT.carouselShadowPad + DEALS_LAYOUT.carouselSectionGap,
} as const;

export const DEALS_ICONS = {
  forYou: ForYouTabIcon,
  stored: StoredDealsTabIcon,
  basket: BasketIcon,
} as const;

export const DEALS_BANNERS = [
  require('../../assets/images/deals/banner-1.png'),
  require('../../assets/images/deals/banner-2.png'),
  require('../../assets/images/deals/banner-3.png'),
] as const;

export const DEALS_COPY = {
  title: 'Deals',
  subtitle: 'Handpicked Exclusive Deals',
  searchPlaceholder: 'search stores, products...',
  storeSubtitle: 'Nearby stores',
  forYouSubtitle: 'Picked for you',
} as const;
