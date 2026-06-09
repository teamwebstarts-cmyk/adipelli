export type AuthStackParamList = {
  Splash: undefined;
  SignIn: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  VerifyOTP: undefined;
  CreatePassword: undefined;
  PasswordResetSuccess: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
  SelectLocation:
  | {
    address?: string;
    latitude?: number;
    longitude?: number;
  }
  | undefined;
  SelectOnMap: undefined;
  SelectLocationMap:
  | {
    address?: string;
    latitude?: number;
    longitude?: number;
  }
  | undefined;
  ShopDetail: { storeId?: string } | undefined;
  Search: { initialQuery?: string } | undefined;
  TopDealsList: undefined;
  TopDealsGrid: undefined;
  TopDealsDetail: { dealId?: string } | undefined;
  SelectFilter: undefined;
  Notifications: undefined;
  RatingsReviews: undefined;
  RouteNavigation:
  | {
    latitude?: number;
    longitude?: number;
    storeId?: string;
    travelMode?: 'vehicle' | 'walking';
    destinationName?: string;
    primaryTitle?: string;
    primaryDistance?: string;
    secondaryPrefix?: string;
    secondaryAction?: string;
    estimatedTime?: string;
    remainingDistance?: string;
  }
  | undefined;
  CoffeeStreak: { storeId?: string } | undefined;
};

export type DealsStackParamList = {
  DealsMain: undefined;
  DealsEmpty: undefined;
  DealsLoading: undefined;
  DealsPopulated: undefined;
  SmartDeals: undefined;
  SmartBasketBestPrice: undefined;
  DealsModal: undefined;
};

export type RewardsStackParamList = {
  Rewards: undefined;
  SavedReceipts: { showProcessing?: boolean; showEmptyState?: boolean } | undefined;
  HowRewardsWork: undefined;
  ScanReceipt: { detected?: boolean } | undefined;
  RewardsSilver: undefined;
  RewardsGold: undefined;
  RewardsDetail: { type?: 'task' | 'receipt'; receiptId?: string } | undefined;
  ReceiptDetails: { receiptId: string };
};

export type ScanStackParamList = {
  ScanMain: undefined;
  ScanSuccess: { upc?: string } | undefined;
  ScanError: { upc?: string } | undefined;
};

export type ProfileStackParamList = {
  Profile: undefined;
  Referral: undefined;
  ReferralHistory: undefined;
  MyWallet: undefined;
  Withdraw: undefined;
  MyFavourites: undefined;
  Terms: undefined;
  Privacy: undefined;
  HelpCenter: undefined;
  ContactUs: undefined;
  Rating: undefined;
  RatingSubmitted: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  DealsTab: undefined;
  ScanTab: undefined;
  RewardsTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList { }
  }
}
