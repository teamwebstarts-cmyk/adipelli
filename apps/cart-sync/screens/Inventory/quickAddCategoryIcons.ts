import type { ImageStyle } from 'react-native';

const ASSETS = {
  default: require('../../assets/images/quick-add/quick-add-header-icon.png'),
  apparel: require('../../assets/images/quick-add/cat-apparel.png'),
  automotive: require('../../assets/images/quick-add/cat-automotive.png'),
  candy: require('../../assets/images/quick-add/cat-candy.png'),
  bakery: require('../../assets/images/quick-add/cat-bakery.png'),
  bakingGoods: require('../../assets/images/quick-add/cat-baking-goods.png'),
  beverages: require('../../assets/images/quick-add/cat-beverages.png'),
};

const ICON_BY_KEY: Record<string, { source: number; imageStyle?: ImageStyle }> = {
  apparel: { source: ASSETS.apparel },
  automotive: { source: ASSETS.automotive },
  candy: { source: ASSETS.candy },
  bakery: { source: ASSETS.bakery },
  'baking goods': { source: ASSETS.bakingGoods, imageStyle: { transform: [{ scaleX: -1 }] } },
  beverages: { source: ASSETS.beverages },
};

function normalizeCategoryKey(category: string): string {
  return category.trim().toLowerCase().replace(/_/g, ' ');
}

export function getQuickAddCategoryIcon(category: string): { source: number; imageStyle?: ImageStyle } {
  const key = normalizeCategoryKey(category);
  return ICON_BY_KEY[key] ?? { source: ASSETS.default };
}
