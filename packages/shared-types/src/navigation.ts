export type AppTabParamList = {
  home: undefined;
  inventory: undefined;
  cart: undefined;
  alerts: undefined;
  profile: undefined;
  'store-setup': undefined;
  'purchase-history': undefined;
  "station-profile": {
    stationId?: string;
    userLat?: number;
    userLng?: number;
  } | undefined;

  "product-details": {
    productId: string;
    stationId?: string;
  } | undefined;
};

export type RootStackParamList = {
  Onboarding: { initialSlide?: number } | undefined;
  "sign-in": undefined;
  "sign-up": { emailVerified?: boolean; email?: string } | undefined;
  "email-verification": { email: string };
  "forget-password": undefined;
  /** Password reset: OTP entry (after forgot-password sends code). */
  "verify-otp": { email: string };
  /** Password reset: set new password (OTP from verify-otp). */
  "create-new-password": { email: string; otp: string };
  /** Password reset success (after create-new-password). */
  "password-changed-success": undefined;
  "AgeVerification": undefined;
  "InterestSelection": undefined;
  "permissions-intro": undefined;
  AppTabs: {
    screen?: keyof AppTabParamList;
    params?: object;
  };
};
