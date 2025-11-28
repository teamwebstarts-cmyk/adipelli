export type AppTabParamList = {
  home: undefined;
  profile: undefined;
  settings: undefined;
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
