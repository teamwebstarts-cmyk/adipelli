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
  "sign-in": undefined;
  "sign-up": { emailVerified?: boolean; email?: string } | undefined;
  "email-verification": { email: string };
  "forget-password": undefined;
  "reset-password": { email: string };
  "AgeVerification": undefined;
  "InterestSelection": undefined;
  AppTabs: {
    screen?: keyof AppTabParamList;
    params?: object;
  };
};
