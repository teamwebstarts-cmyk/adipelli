import type { ComponentType } from 'react';
import type { ImageStyle } from 'react-native';

import QuickAddFeatureIcon from '../../assets/images/quick-add/quick-add-feature-icon.svg';

import IconApparel from '../../assets/images/quick add catagires icons copy/Apparel.svg';
import IconAutomotive from '../../assets/images/quick add catagires icons copy/Automotive.svg';
import IconBakery from '../../assets/images/quick add catagires icons copy/Bakery.svg';
import IconBakingGoods from '../../assets/images/quick add catagires icons copy/Baking Goods.svg';
import IconBeverages from '../../assets/images/quick add catagires icons copy/Beverages.svg';
import IconBluntBlast from '../../assets/images/quick add catagires icons copy/BLUNT BLAST.svg';
import IconBreakfast from '../../assets/images/quick add catagires icons copy/Breakfast.svg';
import IconCandy from '../../assets/images/quick add catagires icons copy/Candy.svg';
import IconCannedPackaged from '../../assets/images/quick add catagires icons copy/Canned & Packaged.svg';
import IconCellPhoneAccessories from '../../assets/images/quick add catagires icons copy/Cell Phone Accessories.svg';
import IconCigar from '../../assets/images/quick add catagires icons copy/Cigar.svg';
import IconCigarWraps from '../../assets/images/quick add catagires icons copy/Cigar Wraps.svg';
import IconCigarette from '../../assets/images/quick add catagires icons copy/Cigarette.svg';
import IconCondimentsToppings from '../../assets/images/quick add catagires icons copy/Condiments & Toppings.svg';
import IconDairyEgg from '../../assets/images/quick add catagires icons copy/Dairy & Egg.svg';
import IconDigitalScales from '../../assets/images/quick add catagires icons copy/Digital Scales.svg';
import IconECig from '../../assets/images/quick add catagires icons copy/E-CIG.svg';
import IconFeeMisc from '../../assets/images/quick add catagires icons copy/Fee Misc.svg';
import IconFrozenFood from '../../assets/images/quick add catagires icons copy/Frozen Food.svg';
import IconGrocery from '../../assets/images/quick add catagires icons copy/Grocery.svg';
import IconHouseholdPets from '../../assets/images/quick add catagires icons copy/Household & Pets.svg';
import IconNovelties from '../../assets/images/quick add catagires icons copy/Novelties.svg';
import IconPastaSaucesGrains from '../../assets/images/quick add catagires icons copy/Pasta Sauces & Grains.svg';
import IconPharmacyHba from '../../assets/images/quick add catagires icons copy/Pharmacy & HBA.svg';
import IconPipeTobacco from '../../assets/images/quick add catagires icons copy/Pipe Tobacco.svg';
import IconRestaurantSupplies from '../../assets/images/quick add catagires icons copy/Restaurant Supplies.svg';
import IconRyoTobacco from '../../assets/images/quick add catagires icons copy/Ryo Tobacco.svg';
import IconSchoolOffice from '../../assets/images/quick add catagires icons copy/School & Office.svg';
import IconSmokeAccessories from '../../assets/images/quick add catagires icons copy/Smoke Accessories.svg';
import IconSmokelessTobacco from '../../assets/images/quick add catagires icons copy/Smokeless Tobacco.svg';
import IconSnacks from '../../assets/images/quick add catagires icons copy/Snacks.svg';
import IconStitchDoll from '../../assets/images/quick add catagires icons copy/Stitch Doll.svg';
import IconStoreSupplies from '../../assets/images/quick add catagires icons copy/Store Supplies.svg';
import IconTobaccoMisc from '../../assets/images/quick add catagires icons copy/Tobacco Misc.svg';

type SvgIcon = ComponentType<{ width?: number; height?: number }>;

/** Unknown categories — same add-to-inventory mark as Quick Add header (brand colors). */
const DEFAULT_ICON = QuickAddFeatureIcon;

/** Canonical keys → SVG component (34 product categories). */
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

/** API / legacy spellings → canonical lookup key. */
const ALIAS_TO_KEY: Record<string, string> = {
  bakinggoods: 'baking goods',
  'baking-goods': 'baking goods',
  'pharmacy and hba': 'pharmacy & hba',
  pharmacyandhba: 'pharmacy & hba',
  'pharmacy & hba': 'pharmacy & hba',
  stitchdoll: 'stitch doll',
  'stitch doll': 'stitch doll',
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

function resolveIcon(category: string): SvgIcon | undefined {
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

export type QuickAddCategoryIcon =
  | { Icon: SvgIcon; imageStyle?: ImageStyle }
  | { source: number; imageStyle?: ImageStyle };

/** Product categories with dedicated SVGs in `quick add catagires icons copy`. */
export const QUICK_ADD_SVG_CATEGORY_COUNT = 34;

export function getQuickAddCategoryIcon(category: string): QuickAddCategoryIcon {
  const Icon = resolveIcon(category);
  if (Icon) return { Icon };
  return { Icon: DEFAULT_ICON };
}
