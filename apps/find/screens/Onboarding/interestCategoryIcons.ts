import type { ComponentType } from 'react';
import { Cigarette, Fuel, ShoppingBag, Store, Wine } from 'lucide-react-native';

import IconApparel from '@/assets/icons/interest_categories/apparel.svg';
import IconAutomotive from '@/assets/icons/interest_categories/automotive.svg';
import IconBakery from '@/assets/icons/interest_categories/bakery.svg';
import IconBakingGoods from '@/assets/icons/interest_categories/baking_goods.svg';
import IconBeverages from '@/assets/icons/interest_categories/beverages.svg';
import IconBluntBlast from '@/assets/icons/interest_categories/blunt_blast.svg';
import IconBreakfast from '@/assets/icons/interest_categories/breakfast.svg';
import IconCandy from '@/assets/icons/interest_categories/candy.svg';
import IconCannedPackaged from '@/assets/icons/interest_categories/canned_packaged.svg';
import IconCellPhoneAccessories from '@/assets/icons/interest_categories/cell_phone_accessories.svg';
import IconCigar from '@/assets/icons/interest_categories/cigar.svg';
import IconCigarWraps from '@/assets/icons/interest_categories/cigar_wraps.svg';
import IconCigarette from '@/assets/icons/interest_categories/cigarette.svg';
import IconCondimentsToppings from '@/assets/icons/interest_categories/condiments_toppings.svg';
import IconDairyEgg from '@/assets/icons/interest_categories/dairy_egg.svg';
import IconDigitalScales from '@/assets/icons/interest_categories/digital_scales.svg';
import IconECig from '@/assets/icons/interest_categories/e_cig.svg';
import IconFeeMisc from '@/assets/icons/interest_categories/fee_misc.svg';
import IconFrozenFood from '@/assets/icons/interest_categories/frozen_food.svg';
import IconGrocery from '@/assets/icons/interest_categories/grocery.svg';
import IconHouseholdPets from '@/assets/icons/interest_categories/household_pets.svg';
import IconNovelties from '@/assets/icons/interest_categories/novelties.svg';
import IconPastaSaucesGrains from '@/assets/icons/interest_categories/pasta_sauces_grains.svg';
import IconPharmacyHba from '@/assets/icons/interest_categories/pharmacy_hba.svg';
import IconPipeTobacco from '@/assets/icons/interest_categories/pipe_tobacco.svg';
import IconRestaurantSupplies from '@/assets/icons/interest_categories/restaurant_supplies.svg';
import IconRyoTobacco from '@/assets/icons/interest_categories/ryo_tobacco.svg';
import IconSchoolOffice from '@/assets/icons/interest_categories/school_office.svg';
import IconSmokeAccessories from '@/assets/icons/interest_categories/smoke_accessories.svg';
import IconSmokelessTobacco from '@/assets/icons/interest_categories/smokeless_tobacco.svg';
import IconSnacks from '@/assets/icons/interest_categories/snacks.svg';
import IconStitchDoll from '@/assets/icons/interest_categories/stitch_doll.svg';
import IconStoreSupplies from '@/assets/icons/interest_categories/store_supplies.svg';
import IconTobaccoMisc from '@/assets/icons/interest_categories/tobacco_misc.svg';

export const INTEREST_ORANGE = '#FE5200';

type SvgIcon = ComponentType<{ width?: number; height?: number }>;
type LucideIcon = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export type InterestCategoryIcon =
  | { kind: 'svg'; Icon: SvgIcon }
  | { kind: 'lucide'; Icon: LucideIcon };

const ICON_BY_KEY: Record<string, SvgIcon> = {
  apparel: IconApparel,
  automotive: IconAutomotive,
  bakery: IconBakery,
  'baking goods': IconBakingGoods,
  beverages: IconBeverages,
  'blunt blast': IconBluntBlast,
  breakfast: IconBreakfast,
  candy: IconCandy,
  'canned and packaged': IconCannedPackaged,
  'canned & packaged': IconCannedPackaged,
  'cell phone accessories': IconCellPhoneAccessories,
  cigar: IconCigar,
  'cigar wraps': IconCigarWraps,
  cigarette: IconCigarette,
  'condiments and toppings': IconCondimentsToppings,
  'condiments & toppings': IconCondimentsToppings,
  'dairy and egg': IconDairyEgg,
  'dairy & egg': IconDairyEgg,
  'digital scales': IconDigitalScales,
  'e-cig': IconECig,
  ecig: IconECig,
  'fee misc': IconFeeMisc,
  'free misc': IconFeeMisc,
  'frozen food': IconFrozenFood,
  grocery: IconGrocery,
  'household and pets': IconHouseholdPets,
  'household & pets': IconHouseholdPets,
  novelties: IconNovelties,
  'pasta sauces and grains': IconPastaSaucesGrains,
  'pasta sauces & grains': IconPastaSaucesGrains,
  'pharmacy and hba': IconPharmacyHba,
  'pharmacy & hba': IconPharmacyHba,
  'pipe tobacco': IconPipeTobacco,
  'restaurant supplies': IconRestaurantSupplies,
  'ryo tobacco': IconRyoTobacco,
  'school and office': IconSchoolOffice,
  'school & office': IconSchoolOffice,
  'smoke accessories': IconSmokeAccessories,
  'smoke accesories': IconSmokeAccessories,
  'smoke assessories': IconSmokeAccessories,
  'smokeless tobacco': IconSmokelessTobacco,
  snacks: IconSnacks,
  'stitch doll': IconStitchDoll,
  'store supplies': IconStoreSupplies,
  'tobacco misc': IconTobaccoMisc,
};

const STORE_LUCIDE_BY_KEY: Record<string, LucideIcon> = {
  'gas station': Fuel,
  'convenience store': Store,
  'liquor store': Wine,
  'smoke shop': Cigarette,
  'smoke store': Cigarette,
  dispenser: ShoppingBag,
};

const ALIAS_TO_KEY: Record<string, string> = {
  bakinggoods: 'baking goods',
  'baking-goods': 'baking goods',
  'pharmacy and hba': 'pharmacy & hba',
  pharmacyandhba: 'pharmacy & hba',
  stitchdoll: 'stitch doll',
  bluntblast: 'blunt blast',
  ryotobacco: 'ryo tobacco',
  ecig: 'ecig',
  'e cig': 'e-cig',
  tobaccomisc: 'tobacco misc',
  smokeaccesories: 'smoke accesories',
  smokeassessories: 'smoke accessories',
  smokeaccessories: 'smoke accessories',
  cellphoneaccessories: 'cell phone accessories',
  digitalscales: 'digital scales',
  frozenfood: 'frozen food',
  householdandpets: 'household & pets',
  restaurantsupplies: 'restaurant supplies',
  storesupplies: 'store supplies',
  smokelesstobacco: 'smokeless tobacco',
  pipetobacco: 'pipe tobacco',
  cigarwraps: 'cigar wraps',
  condimentsandtoppings: 'condiments & toppings',
  dairyandegg: 'dairy & egg',
  cannedandpackaged: 'canned & packaged',
  pastasaucesandgrains: 'pasta sauces & grains',
  schoolandoffice: 'school & office',
  feemisc: 'fee misc',
  freemisc: 'free misc',
  gasstation: 'gas station',
  conveniencestore: 'convenience store',
  liquorstore: 'liquor store',
  smokeshop: 'smoke shop',
  smokestore: 'smoke store',
};

function normalizeCategoryKey(category: string): string {
  return category
    .trim()
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*&\s*/g, ' & ')
    .replace(/\s+and\s+/g, ' and ');
}

function compactKey(key: string): string {
  return key.replace(/[^a-z0-9]/g, '');
}

function resolveSvgIcon(category: string): SvgIcon | undefined {
  const normalized = normalizeCategoryKey(category);
  const aliasTarget = ALIAS_TO_KEY[normalized] ?? ALIAS_TO_KEY[compactKey(normalized)];
  const lookup = aliasTarget ?? normalized;

  if (ICON_BY_KEY[lookup]) return ICON_BY_KEY[lookup];
  if (ICON_BY_KEY[normalized]) return ICON_BY_KEY[normalized];

  const compact = compactKey(normalized);
  for (const [key, icon] of Object.entries(ICON_BY_KEY)) {
    if (compactKey(key) === compact) return icon;
  }
  return undefined;
}

function resolveStoreLucide(category: string): LucideIcon | undefined {
  const normalized = normalizeCategoryKey(category);
  const aliasTarget = ALIAS_TO_KEY[normalized] ?? ALIAS_TO_KEY[compactKey(normalized)];
  const lookup = aliasTarget ?? normalized;
  if (STORE_LUCIDE_BY_KEY[lookup]) return STORE_LUCIDE_BY_KEY[lookup];
  const compact = compactKey(normalized);
  for (const [key, icon] of Object.entries(STORE_LUCIDE_BY_KEY)) {
    if (compactKey(key) === compact) return icon;
  }
  return undefined;
}

/** Icons synced from cart-sync quick-add categories; store types use Lucide fallbacks. */
export function getInterestCategoryIcon(category: string, type?: string): InterestCategoryIcon {
  const storeLucide = type === 'store' ? resolveStoreLucide(category) : undefined;
  if (storeLucide) return { kind: 'lucide', Icon: storeLucide };

  const svg = resolveSvgIcon(category);
  if (svg) return { kind: 'svg', Icon: svg };

  const lucide = resolveStoreLucide(category);
  if (lucide) return { kind: 'lucide', Icon: lucide };

  return { kind: 'lucide', Icon: Store };
}

if (__DEV__) {
  console.assert(getInterestCategoryIcon('Beverages').kind === 'svg', '[interest icons] beverages svg');
  console.assert(getInterestCategoryIcon('Gas Station', 'store').kind === 'lucide', '[interest icons] gas lucide');
}
