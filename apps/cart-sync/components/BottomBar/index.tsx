import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
  Dimensions,
  AppState,
  AppStateStatus,
} from "react-native";
import Svg, { Path, Defs, Filter, FeDropShadow } from "react-native-svg";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../../hooks/useAuth";
import { cartService } from "../../services";
import { isBottomTabBarVisible } from "../../screens/constants/bottomNav";
import { canAccessTabRoute, MANAGE_STORE_TAB } from "../../utils/storeAccessNavigation";
import {
  styles,
  BAR_HEIGHT,
  BAR_FIGMA_WIDTH,
  BAR_PATH,
  FAB_SHADOW_H,
  FAB_RING_SIZE,
  FAB_BG2_LEFT,
  FAB_BG2_TOP,
  FAB_ICON_W,
  FAB_ICON_H,
  FAB_ICON_LEFT,
  FAB_ICON_TOP,
  FAB_SIZE,
} from "./styles";

// ── Tab icons ─────────────────────────────────────────────────────────────────
import HomeIcon from "../../assets/images/bottem nave bar/Group-3.svg";
import InventoryIcon from "../../assets/images/bottem nave bar/Group-2.svg";
import PurchasesIcon from "../../assets/images/bottem nave bar/Group-4.svg";
import ProfileIcon from "../../assets/images/bottem nave bar/Group-1.svg";

// ── FAB layers (bottom → top) ─────────────────────────────────────────────────
// Layer 1 – white disc + Figma drop shadow (native; SVG filter unreliable in RN)
// Layer 2 – green halo ring             (secon bg of middle buttoe of nav.svg, 57×57)
import FabBg2 from "../../assets/images/bottem nave bar/secon bg of middle buttoe of nav.svg";
// Layer 3 – cart bag icon               (Group.svg, 26×36)
import CartIcon from "../../assets/images/bottem nave bar/Group.svg";

// ── Home-indicator pill ───────────────────────────────────────────────────────
import HomeIndicator from "../../assets/images/bottem nave bar/Rectangle 24.svg";

type TabId = "home" | "inventory" | "cart" | "purchase-history" | "profile";

interface NavItem {
  id: TabId;
  label: string;
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  badge?: number;
}

const TAB_IDS: TabId[] = ["home", "inventory", "cart", "purchase-history", "profile"];

// ── Animation helpers ─────────────────────────────────────────────────────────
// Smooth press: scale gently to 0.94 then ease back to 1 — no spring, no bounce.
const pressIn = (anim: Animated.Value) =>
  Animated.timing(anim, {
    toValue: 0.94,
    duration: 90,
    easing: Easing.out(Easing.quad),
    useNativeDriver: true,
  });

const pressOut = (anim: Animated.Value) =>
  Animated.timing(anim, {
    toValue: 1,
    duration: 260,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: true,
  });

// ─────────────────────────────────────────────────────────────────────────────
const BottomBar = ({ state, navigation }: BottomTabBarProps) => {
  const [screenWidth, setScreenWidth] = useState(() => Dimensions.get("window").width);
  const [activeTab, setActiveTab] = useState<string>(state.routes[state.index].name);
  const [cartCount, setCartCount] = useState(0);

  const lastAppStateRef = useRef<AppStateStatus>(AppState.currentState);
  const isLoadingRef = useRef(false);
  const lastCountRef = useRef<number | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // One Animated.Value per tab — only the pressed tab is animated each time
  const scaleAnims = useRef<Record<TabId, Animated.Value>>(
    TAB_IDS.reduce((acc, id) => ({ ...acc, [id]: new Animated.Value(1) }), {} as Record<TabId, Animated.Value>)
  ).current;

  const { user, store, isAuthReady } = useAuth();
  const userStoreRef = useRef<{ userId?: string; storeId?: string }>({});
  const currentRoute = state.routes[state.index]?.name;

  // Screen resize (orientation)
  useEffect(() => {
    const sub = Dimensions.addEventListener("change", ({ window }) => setScreenWidth(window.width));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    userStoreRef.current = { userId: user?._id, storeId: store?._id };
  }, [user?._id, store?._id]);

  // ── Cart badge ────────────────────────────────────────────────────────────
  const loadCartCount = useCallback(async () => {
    if (isLoadingRef.current) return;
    const { userId, storeId } = userStoreRef.current;
    if (!userId || !storeId) {
      if (lastCountRef.current !== 0) { lastCountRef.current = 0; setCartCount(0); }
      return;
    }
    try {
      isLoadingRef.current = true;
      let total = 0;
      try {
        const cart = await cartService.getByStoreAndOwner(storeId, userId);
        if (cart?.items) total = cart.items.reduce((s: number, i: any) => s + (Number(i?.qty ?? i?.quantity) || 0), 0);
      } catch (_) { /* fall-through to storage */ }
      if (total === 0) {
        const raw = await AsyncStorage.getItem(`cart_${userId}_${storeId}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          const items = parsed.cartItems || parsed.items || [];
          total = items.reduce((s: number, i: any) => s + (Number(i?.quantity ?? i?.qty) || 0), 0);
        }
      }
      const safe = Number.isFinite(total) ? total : 0;
      if (lastCountRef.current !== safe) {
        lastCountRef.current = safe;
        setCartCount(safe);
        try { (navigation as any).setParams({ badgeCount: safe }); } catch (_) { /* ignore */ }
      }
    } catch (e) {
      console.log("[BottomBar] cart count error:", e);
    } finally {
      isLoadingRef.current = false;
    }
  }, []);

  useEffect(() => { setActiveTab(state.routes[state.index].name); }, [state.index]);

  const cartRoute = state.routes.find((r: any) => r.name === "cart");
  const badgeParam = cartRoute?.params ? (cartRoute.params as any).badgeCount : undefined;
  useEffect(() => {
    const safe = Number.isFinite(badgeParam) ? badgeParam : 0;
    if (badgeParam !== undefined && lastCountRef.current !== safe) {
      lastCountRef.current = safe;
      setCartCount(safe);
    }
  }, [badgeParam]);

  useEffect(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    const { userId, storeId } = userStoreRef.current;
    if (userId && storeId && !isLoadingRef.current)
      timeoutRef.current = setTimeout(loadCartCount, 300);
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, [user?._id, store?._id, loadCartCount]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next: AppStateStatus) => {
      const { userId, storeId } = userStoreRef.current;
      if (next === "active" && lastAppStateRef.current !== "active" && userId && storeId && !isLoadingRef.current) {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(loadCartCount, 500);
      }
      lastAppStateRef.current = next;
    });
    return () => { sub.remove(); if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, [loadCartCount]);

  // ── Nav items ─────────────────────────────────────────────────────────────
  const navItems: NavItem[] = useMemo(() => [
    { id: "home", label: "Home", Icon: HomeIcon },
    { id: "inventory", label: "Inventory", Icon: InventoryIcon },
    {
      id: "cart", label: "Cart", Icon: CartIcon,
      badge: Number.isFinite(cartCount) && cartCount > 0 ? cartCount : undefined
    },
    { id: "purchase-history", label: "Purchases", Icon: PurchasesIcon },
    { id: "profile", label: "Profile", Icon: ProfileIcon },
  ], [cartCount]);

  // ── Tab press — smooth, no-bounce animation on the pressed tab only ───────
  const handlePress = useCallback((tabId: TabId) => {
    if (isAuthReady && !canAccessTabRoute(tabId, store, { authReady: true })) {
      setActiveTab(MANAGE_STORE_TAB);
      (navigation as any).navigate(MANAGE_STORE_TAB);
      return;
    }

    const isActive = state.routes[state.index]?.name === tabId;
    setActiveTab(tabId);

    const event = navigation.emit({
      type: "tabPress",
      target: state.routes.find((r: any) => r.name === tabId)?.key,
      canPreventDefault: true,
    });

    if (!event.defaultPrevented) {
      requestAnimationFrame(() => {
        (navigation as any).navigate(
          tabId,
          isActive ? { reset: Date.now(), forceList: true, navToken: Date.now() } : undefined
        );
      });
    }

    // Animate ONLY the pressed tab — gentle scale in → smooth ease out
    const anim = scaleAnims[tabId];
    Animated.sequence([pressIn(anim), pressOut(anim)]).start();
  }, [state.index, navigation, scaleAnims, isAuthReady, store?._id, store?.verified, store]);

  if (!isBottomTabBarVisible(currentRoute)) return null;

  // ── Regular tab item ──────────────────────────────────────────────────────
  const renderItem = (item: NavItem) => {
    const isActive = activeTab === item.id;
    return (
      <TouchableOpacity
        key={item.id}
        style={styles.item}
        activeOpacity={1}                        // we drive feedback via scaleAnim only
        onPress={() => handlePress(item.id)}
      >
        <Animated.View
          style={{ alignItems: "center", transform: [{ scale: scaleAnims[item.id] }] }}
        >
          <View style={styles.iconWrap}>
            <item.Icon width={24} height={24} />
            {item.badge ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.badge > 99 ? "99+" : item.badge}</Text>
              </View>
            ) : null}
          </View>
          <Text style={[styles.label, isActive && styles.labelActive]}>{item.label}</Text>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  const cartItem = navItems[2];

  return (
    <View style={styles.wrapper} pointerEvents="box-none">

      {/* ── Curved white bar + soft upward shadow (lift above screen content) ── */}
      <View style={styles.barShadowHost} pointerEvents="none">
        <Svg
          width={screenWidth}
          height={BAR_HEIGHT}
          viewBox={`0 0 ${BAR_FIGMA_WIDTH} ${BAR_HEIGHT}`}
          preserveAspectRatio="none"
          style={styles.barSvg}
        >
          <Defs>
            <Filter
              id="barTopShadow"
              x="-10%"
              y="-30%"
              width="120%"
              height="160%"
              filterUnits="objectBoundingBox"
            >
              <FeDropShadow
                dx={0}
                dy={-4}
                stdDeviation={6}
                floodColor="#000000"
                floodOpacity={0.06}
              />
            </Filter>
          </Defs>
          <Path d={BAR_PATH} fill="#FFFFFF" filter="url(#barTopShadow)" />
        </Svg>
      </View>

      {/* ── 4 outer tab items ─────────────────────────────────────────────── */}
      <View style={styles.itemsRow} pointerEvents="box-none">
        {renderItem(navItems[0])}
        {renderItem(navItems[1])}
        <View style={styles.itemCenter} pointerEvents="none" />
        {renderItem(navItems[3])}
        {renderItem(navItems[4])}
      </View>

      {/* ── Home-indicator pill ───────────────────────────────────────────── */}
      <View style={styles.homeIndicatorWrap} pointerEvents="none">
        <HomeIndicator width={134} height={5} />
      </View>

      {/* ── Center Cart FAB — 65×65 Figma button, three layers ─────────────
           Layer 1: white disc + Ellipse 2317 shadow (dilate 4, dy 2, blur 2, 7%)
           Layer 2: green halo ring (57×57)
           Layer 3: cart bag icon (26×36)
      ─────────────────────────────────────────────────────────────────────── */}
      <View style={styles.fabShell} pointerEvents="box-none">
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => handlePress("cart")}
          style={styles.fabTouchable}
        >
          <Animated.View
            style={[styles.fabAnimatedInner, { transform: [{ scale: scaleAnims["cart"] }] }]}
          >
            {/* Layer 1: white circle + Figma drop shadow behind the button */}
            <View style={styles.fabWhiteDisc} />

            {/* Layer 2: green halo ring */}
            <View style={{ position: "absolute", top: FAB_BG2_TOP, left: FAB_BG2_LEFT }}>
              <FabBg2 width={FAB_RING_SIZE} height={FAB_RING_SIZE} />
            </View>

            {/* Layer 3: cart bag icon */}
            <View style={{ position: "absolute", top: FAB_ICON_TOP, left: FAB_ICON_LEFT }}>
              <CartIcon width={FAB_ICON_W} height={FAB_ICON_H} />
            </View>
          </Animated.View>

          {/* Cart count badge */}
          {cartItem.badge ? (
            <View style={styles.fabBadge}>
              <Text style={styles.fabBadgeText}>{cartItem.badge > 99 ? "99+" : cartItem.badge}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

    </View>
  );
};

export default BottomBar;
