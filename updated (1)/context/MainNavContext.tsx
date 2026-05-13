import React, { createContext, useContext, useMemo, useState } from 'react';

/** Tabs shown in the bottom bar (center FAB is separate). */
export type BottomNavTab = 'home' | 'inventory' | 'purchases' | 'profile';

/** Bottom tabs plus overlay routes opened only from the center FAB. */
export type MainTab = BottomNavTab | 'selfCart';

type MainNavValue = {
  tab: MainTab;
  setTab: (t: MainTab) => void;
};

const MainNavContext = createContext<MainNavValue | null>(null);

export function MainNavProvider({ children }: { children: React.ReactNode }) {
  const [tab, setTab] = useState<MainTab>('home');
  const value = useMemo(() => ({ tab, setTab }), [tab]);
  return <MainNavContext.Provider value={value}>{children}</MainNavContext.Provider>;
}

export function useMainNav(): MainNavValue {
  const ctx = useContext(MainNavContext);
  if (!ctx) {
    throw new Error('useMainNav must be used within MainNavProvider');
  }
  return ctx;
}
