export type AppTabParamList = {
  home: undefined;
  inventory: undefined;
  cart: undefined;
  alerts: undefined;
  profile: undefined;
  'store-setup': undefined;
  'purchase-history': undefined;
};

export type RootStackParamList = {
  "sign-in": undefined;
  "sign-up": undefined;
  "forget-password": undefined;
  AppTabs: {
    screen?: keyof AppTabParamList;
    params?: object;
  };
};
