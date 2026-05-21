import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { bottomNavContentInset } from '../constants/bottomNav';
import { HEADER_BAND_PT, HEADER_BACK_MARGIN_LEFT_PT } from '../constants/screenHeader';
import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import { Skeleton, SkeletonCard } from '../../components/SkeletonLoader';
import { useInitialSkeleton } from '../../hooks/useInitialSkeleton';
import { DiceBearAvatarSquare } from '../../components/DiceBearAvatar';
import {
  SETTINGS_PROFILE_ICONS,
  SETTINGS_PROFILE_ICON_USES_TILE_ARTBOARD,
  type SettingsProfileIconKey,
} from './settingsProfileIcons';

/** Figma: frame "setting_profile" 101:13773 — Settings / Profile hub. */
const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  primaryText: '#070606',
  sectionLabel: '#000000',
  subtitleEmail: '#070606',
  cardBorder: '#f4f4f4',
  iconTileBg: '#f9f9f9',
  iconTileBorder: 'rgba(218, 218, 218, 0.08)',
  divider: '#f0f0f0',
  screenBg: '#ffffff',
  switchTrackOn: '#04c129',
  switchThumb: '#ffffff',
  mutedIcon: '#083b30',
};

const ASSETS = {
  headerBg: require('../../assets/images/cart/header-bg.png'),
  bodyGradientBg: require('../../assets/images/cart/body-gradient-bg.png'),
  backChevronFigma: require('../../assets/images/cart/back-chevron-figma.png'),
  chevronRight: require('../../assets/images/manage-store-complete/chevron-right.png'),
  avatarManager: require('../../assets/images/manage-store-complete/avatar-manager.png'),
  verifiedCheckmark: require('../../assets/images/manage-store-complete/verified-checkmark.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

const CHEVRON_RIGHT = { transform: [{ rotate: '180deg' }] as const };

function cardShell(radius: number, sx: number) {
  return {
    borderRadius: u(radius, sx),
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.cardBorder,
  };
}

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  };
}

export type SettingsFigmaViewProps = {
  authLoading: boolean;
  userName: string;
  userEmail: string;
  pushEnabled: boolean;
  isUpdatingPush: boolean;
  isLoggingOut: boolean;
  isDeletingAccount: boolean;
  isUpdatingEmail: boolean;
  onBack: () => void;
  onAccountPress: () => void;
  onManageStore: () => void;
  onCoffeeStreak: () => void;
  onSpecialDeals: () => void;
  onNotifications: () => void;
  onPushToggle: (enabled: boolean) => void;
  onHelpCenter: () => void;
  onContactSupport: () => void;
  onRateApp: () => void;
  onPrivacyPolicy: () => void;
  onTermsOfService: () => void;
  onDeleteAccount: () => void;
  onLogout: () => void;
};

export default function SettingsFigmaView({
  authLoading,
  userName,
  userEmail,
  pushEnabled,
  isUpdatingPush,
  isLoggingOut,
  isDeletingAccount,
  isUpdatingEmail,
  onBack,
  onAccountPress,
  onManageStore,
  onCoffeeStreak,
  onSpecialDeals,
  onNotifications,
  onPushToggle,
  onHelpCenter,
  onContactSupport,
  onRateApp,
  onPrivacyPolicy,
  onTermsOfService,
  onDeleteAccount,
  onLogout,
}: SettingsFigmaViewProps) {
  const hasUserProfile = Boolean(userName?.trim() || userEmail?.trim());
  const showProfileSkeleton = useInitialSkeleton(authLoading, hasUserProfile);

  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  const headerImgH = u(HEADER_BAND_PT, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(18, sx);
  const bodyGradH = screenW * (1040 / 428);
  const backIconH = u(15, sx);

  const iconGlyph = u(22, sx);
  const tile = u(40, sx);
  const rowPadX = u(14, sx);
  const rowH = u(56, sx);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBlockH, width: screenW }]}>
          <Image
            source={ASSETS.headerBg}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: screenW,
              height: headerBlockH,
            }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: headerOverlayBottomPad,
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={[styles.headerInner, { paddingHorizontal: u(21, sx) }]}>
              <Pressable
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={onBack}
                style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
              >
                <Image
                  source={ASSETS.backChevronFigma}
                  style={{ height: backIconH, aspectRatio: 23 / 18 }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              </Pressable>
              <View style={[styles.headerTitleRow, { marginTop: u(18, sx) }]}>
                <Text style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx) }]}>
                  Settings
                </Text>
              </View>
              <Text
                style={[
                  styles.subtitleNeue,
                  {
                    marginTop: u(2, sx),
                    fontSize: u(16, sx),
                    lineHeight: u(25, sx),
                    letterSpacing: 0.32,
                    maxWidth: u(320, sx),
                    color: '#ffffff',
                  },
                ]}
              >
                Account, store & preferences
              </Text>
            </View>
          </View>
        </View>

        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: u(28, sx) + bottomNavContentInset(sx, insets.bottom),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        {showProfileSkeleton ? (
          <View style={{ width: screenW, zIndex: 1, paddingTop: u(18, sx), paddingHorizontal: contentInsetX }}>
            <Skeleton width={60} height={14} borderRadius={4} style={{ marginBottom: 12 }} />
            <SkeletonCard style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }}>
              <Skeleton width={60} height={60} borderRadius={10} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Skeleton width={120} height={16} borderRadius={4} />
                <Skeleton width={160} height={12} borderRadius={4} style={{ marginTop: 6 }} />
              </View>
            </SkeletonCard>
          </View>
        ) : (
          <View style={{ width: screenW, zIndex: 1, paddingTop: u(18, sx) }}>
            <SectionLabel sx={sx} style={{ paddingHorizontal: contentInsetX }}>
              Profile
            </SectionLabel>

            <View
              style={[
                styles.profileCard,
                cardShell(13, sx),
                cardShadow(),
                {
                  width: contentW,
                  marginLeft: contentInsetX,
                  marginTop: u(10, sx),
                  paddingVertical: u(14, sx),
                  paddingHorizontal: rowPadX,
                  minHeight: u(92, sx),
                },
              ]}
            >
              <DiceBearAvatarSquare
                seed={userName || userEmail || 'User'}
                size={u(60, sx)}
                borderRadius={u(10, sx)}
              />
              <View style={{ flex: 1, marginLeft: u(12, sx), justifyContent: 'center' }}>
                <View style={styles.nameRow}>
                  <Text
                    style={[styles.profileName, { fontSize: u(18, sx) }]}
                    numberOfLines={1}
                  >
                    {userName}
                  </Text>
                  <Image
                    source={ASSETS.verifiedCheckmark}
                    style={{
                      width: u(16, sx),
                      height: u(16, sx),
                      marginLeft: u(4, sx),
                    }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </View>
                <Text style={[styles.profileEmail, { fontSize: u(16, sx), marginTop: u(6, sx) }]} numberOfLines={1}>
                  {userEmail}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open account options"
                hitSlop={12}
                onPress={onAccountPress}
                disabled={isUpdatingEmail}
                style={({ pressed }) => [{ opacity: pressed ? 0.75 : 1 }]}
              >
                <Image
                  source={ASSETS.chevronRight}
                  style={[{ width: u(10, sx), height: u(16, sx) }, CHEVRON_RIGHT]}
                  resizeMode="contain"
                />
              </Pressable>
            </View>

            <SectionLabel sx={sx} style={{ paddingHorizontal: contentInsetX, marginTop: u(22, sx) }}>
              Store setup
            </SectionLabel>

            <SettingsGroup sx={sx} contentW={contentW} contentInsetX={contentInsetX}>
              <SettingsRow
                iconKey="manageStore"
                iconSize={iconGlyph}
                label="Manage Store"
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider
                onPress={onManageStore}
              />
              <SettingsRow
                iconKey="coffeeStreak"
                iconSize={iconGlyph}
                label="Coffee Streak Program"
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider
                onPress={onCoffeeStreak}
              />
              <SettingsRow
                iconKey="specialDeals"
                iconSize={iconGlyph}
                label="Special Deals"
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider={false}
                onPress={onSpecialDeals}
              />
            </SettingsGroup>

            <SectionLabel sx={sx} style={{ paddingHorizontal: contentInsetX, marginTop: u(22, sx) }}>
              App prefrence
            </SectionLabel>

            <SettingsGroup sx={sx} contentW={contentW} contentInsetX={contentInsetX}>
              <SettingsRow
                iconKey="notifications"
                iconSize={iconGlyph}
                label="Notification"
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider
                onPress={onNotifications}
              />
              <View
                style={[
                  styles.rowInner,
                  {
                    height: rowH,
                    paddingHorizontal: rowPadX,
                  },
                ]}
              >
                <View style={[styles.iconTile, { width: tile, height: tile, borderRadius: u(10, sx) }]}>
                  <SettingsProfileIcon iconKey="notifications" glyphSize={iconGlyph} tileSize={tile} />
                </View>
                <Text style={[styles.rowLabel, { marginLeft: u(12, sx), fontSize: u(16, sx), flex: 1 }]}>
                  Push Notification
                </Text>
                <Switch
                  value={pushEnabled}
                  onValueChange={onPushToggle}
                  disabled={isUpdatingPush}
                  trackColor={{ false: '#d4d4d4', true: C.switchTrackOn }}
                  thumbColor={C.switchThumb}
                  ios_backgroundColor="#d4d4d4"
                />
              </View>
            </SettingsGroup>

            <SectionLabel sx={sx} style={{ paddingHorizontal: contentInsetX, marginTop: u(22, sx) }}>
              Support
            </SectionLabel>

            <SettingsGroup sx={sx} contentW={contentW} contentInsetX={contentInsetX}>
              <SettingsRow
                iconKey="helpCenter"
                iconSize={iconGlyph}
                label="Help Center"
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider
                onPress={onHelpCenter}
              />
              <SettingsRow
                iconKey="contactSupport"
                iconSize={iconGlyph}
                label="Contact Support"
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider
                onPress={onContactSupport}
              />
              <SettingsRow
                iconKey="rateApp"
                iconSize={iconGlyph}
                label="Rate App"
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider
                onPress={onRateApp}
              />
              <SettingsRow
                iconKey="privacyPolicy"
                iconSize={iconGlyph}
                label="Privacy Policy"
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider
                onPress={onPrivacyPolicy}
              />
              <SettingsRow
                iconKey="termsOfService"
                iconSize={iconGlyph}
                label="Terms of Service"
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider={false}
                onPress={onTermsOfService}
              />
            </SettingsGroup>

            <SectionLabel sx={sx} style={{ paddingHorizontal: contentInsetX, marginTop: u(22, sx) }}>
              Session & data
            </SectionLabel>

            <SettingsGroup sx={sx} contentW={contentW} contentInsetX={contentInsetX}>
              <SettingsRow
                iconKey="deleteAccount"
                iconSize={iconGlyph}
                label={isDeletingAccount ? 'Deleting account...' : 'Delete Account'}
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider
                onPress={onDeleteAccount}
                disabled={isDeletingAccount || isLoggingOut || isUpdatingEmail}
              />
              <SettingsRow
                iconKey="logout"
                iconSize={iconGlyph}
                label={isLoggingOut ? 'Logging out...' : 'Logout'}
                tileSize={tile}
                rowH={rowH}
                padX={rowPadX}
                sx={sx}
                showDivider={false}
                onPress={onLogout}
                disabled={isLoggingOut || isDeletingAccount}
              />
            </SettingsGroup>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function SectionLabel({
  children,
  sx,
  style,
}: {
  children: string;
  sx: number;
  style?: object;
}) {
  return (
    <Text
      style={[
        styles.sectionLabel,
        {
          fontSize: u(14, sx),
          marginBottom: u(4, sx),
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

function SettingsGroup({
  children,
  sx,
  contentW,
  contentInsetX,
}: {
  children: React.ReactNode;
  sx: number;
  contentW: number;
  contentInsetX: number;
}) {
  return (
    <View
      style={[
        cardShell(13, sx),
        cardShadow(),
        {
          width: contentW,
          marginLeft: contentInsetX,
          marginTop: u(6, sx),
          overflow: 'hidden',
        },
      ]}
    >
      {children}
    </View>
  );
}

function SettingsProfileIcon({
  iconKey,
  glyphSize,
  tileSize,
}: {
  iconKey: SettingsProfileIconKey;
  glyphSize: number;
  tileSize: number;
}) {
  const Icon = SETTINGS_PROFILE_ICONS[iconKey];
  const dim = SETTINGS_PROFILE_ICON_USES_TILE_ARTBOARD[iconKey] ? tileSize : glyphSize;
  return <Icon width={dim} height={dim} />;
}

function SettingsRow({
  iconKey,
  iconSize,
  label,
  tileSize,
  rowH,
  padX,
  sx,
  showDivider,
  onPress,
  disabled,
}: {
  iconKey: SettingsProfileIconKey;
  iconSize: number;
  label: string;
  tileSize: number;
  rowH: number;
  padX: number;
  sx: number;
  showDivider: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [
          styles.rowInner,
          {
            height: rowH,
            paddingHorizontal: padX,
            opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          },
        ]}
      >
        <View
          style={[
            styles.iconTile,
            { width: tileSize, height: tileSize, borderRadius: u(10, sx) },
            SETTINGS_PROFILE_ICON_USES_TILE_ARTBOARD[iconKey] && styles.iconTileArtboard,
          ]}
        >
          <SettingsProfileIcon iconKey={iconKey} glyphSize={iconSize} tileSize={tileSize} />
        </View>
        <Text style={[styles.rowLabel, { marginLeft: u(12, sx), fontSize: u(16, sx), flex: 1 }]}>{label}</Text>
        <Image
          source={ASSETS.chevronRight}
          style={[{ width: u(10, sx), height: u(16, sx) }, CHEVRON_RIGHT]}
          resizeMode="contain"
        />
      </Pressable>
      {showDivider ? (
        <View
          style={{
            height: StyleSheet.hairlineWidth,
            backgroundColor: C.divider,
            marginLeft: padX + tileSize + u(12, sx),
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stickyHeaderWrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: 'transparent',
  },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  headerBlock: {
    width: '100%',
    zIndex: 1,
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    justifyContent: 'flex-end',
  },
  headerInner: { width: '100%' },
  headerTitleRow: { flexDirection: 'row', alignItems: 'baseline', width: '100%' },
  backHit: { alignSelf: 'flex-start', paddingVertical: 2, paddingRight: 12 },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  subtitleNeue: { fontFamily: 'Inter_400Regular' },
  sectionLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.sectionLabel,
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarSquare: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.iconTileBorder,
    backgroundColor: '#eee',
    alignSelf: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  profileName: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.primaryText,
    flexShrink: 1,
  },
  profileEmail: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.subtitleEmail,
  },
  rowInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconTile: {
    backgroundColor: C.iconTileBg,
    borderWidth: 1,
    borderColor: C.iconTileBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTileArtboard: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  rowLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
});
