/**
 * Dashboard / margin Figma layout images (`newUIScreensLinkStores` → `assets/images/dashboard` + `store-dashboard`).
 * `require` from `components/` uses same `../assets/...` pattern as `SplashScreen.tsx`.
 */
export const dashboardFigmaImages = {
  headerBg: require('../assets/images/dashboard/header-bg.png'),
  bodyGradientBg: require('../assets/images/dashboard/body-gradient-bg.png'),
  backChevronFigma: require('../assets/images/dashboard/back-chevron-figma.png'),
  bodyHeaderCurve: require('../assets/images/store-dashboard/body-header-curve.png'),
  bulkOrdersBanner: require('../assets/images/store-dashboard/bulk-orders-banner.png'),
  bellNotification: require('../assets/images/store-dashboard/bell-notification.png'),
  avatarRingInner: require('../assets/images/store-dashboard/avatar-ring-inner.png'),
  statIconInventory: require('../assets/images/store-dashboard/stat-icon-inventory.png'),
  statIconOutStock: require('../assets/images/store-dashboard/stat-icon-out-stock.png'),
  statIconLowStock: require('../assets/images/store-dashboard/stat-icon-low-stock.png'),
  productsDividerLine: require('../assets/images/store-dashboard/products-divider-line.png'),
  productCartPlusLayer: require('../assets/images/store-dashboard/product-cart-plus-layer.png'),
  productCartBadge: require('../assets/images/store-dashboard/product-cart-badge.png'),
} as const;
