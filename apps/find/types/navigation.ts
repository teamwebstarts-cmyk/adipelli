export type RootStackParamList = {
  onboarding: undefined;
  auth: undefined;
  storeSetup: undefined;
  storeVerification: undefined;
  main: undefined;
  "navigation-screen": {
    origin: { lat: number; lng: number };
    destination: { lat: number; lng: number; name?: string; address?: string };
  };
};

export type AuthStackParamList = {
  login: undefined;
  signup: undefined;
  forgot: undefined;
  otp: { email: string; from?: 'signup' | 'forgot' };
  success: undefined;
};

export type MainTabParamList = {
  home: undefined;
  inventory: undefined;
  cart: undefined;
  notifications: undefined;
  settings: undefined;
};

export type InventoryStackParamList = {
  productList: undefined;
  productForm: { product?: any };
  productDetail: { product: any };
};

