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
  "sign-up": undefined;
  "forget-password": undefined;
  AppTabs: {
    screen?: keyof AppTabParamList;
    params?: object;
  };
};
