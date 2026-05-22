import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dashboardFigmaImages } from './dashboardFigmaImages';
import { FigmaPrimaryButtonFill } from './FigmaPrimaryButtonFill';
import InventoryEmptyIcon from '../assets/images/inventory empty/inventory empty scree icon.svg';
import { AppScreenHeader, useAppScreenHeaderMetrics } from '../screens/components/AppScreenHeader';
import { bottomNavContentInset } from '../screens/constants/bottomNav';

const FIGMA_W = 428;
const SCREEN_BG = '#ffffff';
const BODY_MUTED = '#9f9e9e';
const BODY_TITLE = '#070606';

const DEFAULT_HEADER_BG = dashboardFigmaImages.headerBg;
const DEFAULT_BODY_GRAD = dashboardFigmaImages.bodyGradientBg;
const DEFAULT_BACK_CHEVRON = dashboardFigmaImages.backChevronFigma;

function u(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};

export type StoreNotSetupScreenProps = {
  /** Green header title (e.g. Dashboard, Inventory). */
  headerTitle: string;
  /** Green header subtitle (e.g. Store setup required). */
  headerSubtitle: string;
  /** Centered empty-state title. */
  emptyTitle: string;
  /** Centered empty-state subtitle. */
  emptySubtitle: string;
  /** Primary CTA handler; omit when `showCta` is false. */
  onPressSetUpStore?: () => void;
  /** Show SET UP STORE button (default true). */
  showCta?: boolean;
  ctaLabel?: string;
  /** Decorative back chevron; does not navigate unless `onBack` is provided. */
  showBack?: boolean;
  onBack?: () => void;
  headerBgSource?: ImageSourcePropType;
  backChevronSource?: ImageSourcePropType;
  bodyGradientSource?: ImageSourcePropType;
};

function StoreNotSetupEmptyBody({
  sx,
  emptyTitle,
  emptySubtitle,
  showCta,
  ctaLabel,
  onPressSetUpStore,
}: {
  sx: number;
  emptyTitle: string;
  emptySubtitle: string;
  showCta: boolean;
  ctaLabel: string;
  onPressSetUpStore?: () => void;
}) {
  const iconSize = u(80, sx);
  const contentW = u(385, sx);

  return (
    <View style={[emptyStyles.root, { width: contentW, maxWidth: '100%' }]}>
      <InventoryEmptyIcon width={iconSize} height={iconSize} />

      <Text
        style={[
          emptyStyles.title,
          { fontSize: u(24, sx), lineHeight: u(32, sx), marginTop: u(24, sx) },
        ]}
        {...androidNoFontPadding}
      >
        {emptyTitle}
      </Text>

      <Text
        style={[
          emptyStyles.subtitle,
          {
            width: contentW,
            maxWidth: '100%',
            fontSize: u(16, sx),
            lineHeight: u(24, sx),
            marginTop: u(8, sx),
            marginBottom: showCta ? u(32, sx) : 0,
          },
        ]}
        {...androidNoFontPadding}
      >
        {emptySubtitle}
      </Text>

      {showCta && onPressSetUpStore ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Set up store"
          onPress={onPressSetUpStore}
          style={({ pressed }) => [
            emptyStyles.primaryBtn,
            {
              paddingHorizontal: u(24, sx),
              paddingVertical: u(10, sx),
              borderRadius: u(10, sx),
              opacity: pressed ? 0.88 : 1,
            },
          ]}
        >
          <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
          <Text
            style={[
              emptyStyles.primaryBtnLabel,
              { fontSize: u(16, sx), letterSpacing: u(1, sx), lineHeight: u(23, sx) },
            ]}
            {...androidNoFontPadding}
          >
            {ctaLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Figma Webstart 438:3219 — shared “no store” / auth-required gate for tab screens.
 */
export function StoreNotSetupScreen({
  headerTitle,
  headerSubtitle,
  emptyTitle,
  emptySubtitle,
  onPressSetUpStore,
  showCta = true,
  ctaLabel = 'SET UP STORE',
  showBack = true,
  onBack,
  headerBgSource = DEFAULT_HEADER_BG,
  backChevronSource = DEFAULT_BACK_CHEVRON,
  bodyGradientSource = DEFAULT_BODY_GRAD,
}: StoreNotSetupScreenProps) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const { insetX } = useAppScreenHeaderMetrics(screenW, insets.top);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const bodyGradH = screenW * (1040 / FIGMA_W);
  const handleBack = onBack ?? (() => {});

  return (
    <View style={[styles.root, { backgroundColor: SCREEN_BG }]}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <AppScreenHeader
          title={headerTitle}
          subtitle={headerSubtitle}
          hideBack={!showBack}
          onBack={showBack ? handleBack : undefined}
          headerBgSource={headerBgSource}
          backChevronSource={backChevronSource}
        />
      </View>

      <View style={styles.emptyBody}>
        <Image
          source={bodyGradientSource}
          style={[StyleSheet.absoluteFillObject, { minHeight: bodyGradH }]}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <View
          style={[
            styles.emptyBodyCenter,
            { paddingBottom: navInset + u(16, sx), paddingHorizontal: insetX },
          ]}
        >
          <StoreNotSetupEmptyBody
            sx={sx}
            emptyTitle={emptyTitle}
            emptySubtitle={emptySubtitle}
            showCta={showCta}
            ctaLabel={ctaLabel}
            onPressSetUpStore={onPressSetUpStore}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stickyHeaderWrap: { zIndex: 10, elevation: 10 },
  emptyBody: { flex: 1, backgroundColor: SCREEN_BG },
  emptyBodyCenter: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});

const emptyStyles = StyleSheet.create({
  root: { alignItems: 'center', width: '100%', alignSelf: 'center' },
  title: {
    fontFamily: 'Parkinsans_700Bold',
    color: BODY_TITLE,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: BODY_MUTED,
    textAlign: 'center',
  },
  primaryBtn: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  primaryBtnLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
    zIndex: 1,
  },
});
