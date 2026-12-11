/**
 * Web stub for `react-native-google-mobile-ads`.
 *
 * The package ships codegen native components (GoogleMobileAdsBannerViewNativeComponent)
 * which Metro refuses to bundle for web. The app only calls the default export's
 * `initialize()` on native startup, so a no-op stub keeps the web preview booting.
 */
const mobileAds = () => ({
  initialize: () => Promise.resolve({}),
});

export default mobileAds;

export const BannerAd = () => null;
export const BannerAdSize = {
  BANNER: "banner",
  ADAPTIVE_BANNER: "adaptive_banner",
};
export const TestIds = {
  BANNER: "ca-app-pub-3940256099942544/6300978111",
};
