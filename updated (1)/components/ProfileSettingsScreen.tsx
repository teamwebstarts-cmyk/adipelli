import React, { useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { bottomNavContentInset } from '../constants/bottomNav';
import { HEADER_BAND_PT, HEADER_BACK_MARGIN_LEFT_PT } from '../constants/screenHeader';
import AccountModal from './AccountModal';
import ChangeEmailModal from './ChangeEmailModal';
import ChangePasswordModal from './ChangePasswordModal';
import HelpCenterScreen from './HelpCenterScreen';
import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import { useMainNav } from '../context/MainNavContext';

/**
 * Figma: frame "setting_profile" 101:13773 — Settings / Profile hub.
 * Reuses Manage Store header chrome + list patterns.
 */
const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  bodyText: '#2a2929',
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
  headerBg: require('../assets/images/header-bg.png'),
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
  backChevronFigma: require('../assets/images/back-chevron-figma.png'),
  chevronRight: require('../assets/images/manage-store-complete/chevron-right.png'),
  avatarManager: require('../assets/images/manage-store-complete/avatar-manager.png'),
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

type Props = {
  onBack: () => void;
  onLogout: () => void;
};

export default function ProfileSettingsScreen({ onBack, onLogout }: Props) {
  const { setTab } = useMainNav();
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const [pushEnabled, setPushEnabled] = useState(true);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [changeEmailOpen, setChangeEmailOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [helpCenterOpen, setHelpCenterOpen] = useState(false);

  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  const HEADER_PX = HEADER_BAND_PT;
  const headerBottom = insets.top + HEADER_PX;
  const bodyGradH = screenW * (1040 / 428);
  const backIconH = u(15, sx);

  const iconGlyph = u(22, sx);
  const tile = u(40, sx);
  const rowPadX = u(14, sx);
  const rowH = u(56, sx);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBottom }]}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[styles.headerImageWell, { width: screenW, height: HEADER_PX }]}>
            <Image
              source={ASSETS.headerBg}
              style={{ width: screenW, height: HEADER_PX }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: u(18, sx),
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
                <Text style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx) }]}>Settings</Text>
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
            <View
              style={[
                styles.avatarSquare,
                {
                  width: u(60, sx),
                  height: u(60, sx),
                  borderRadius: u(10, sx),
                },
              ]}
            >
              <Image source={ASSETS.avatarManager} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
            </View>
            <View style={{ flex: 1, marginLeft: u(12, sx), justifyContent: 'center' }}>
              <View style={styles.nameRow}>
                <Text
                  style={[styles.profileName, { fontSize: u(18, sx) }]}
                  numberOfLines={1}
                >
                  John Williams
                </Text>
                <Ionicons
                  name="checkmark-circle"
                  size={u(16, sx)}
                  color={C.switchTrackOn}
                  style={{ marginLeft: u(4, sx) }}
                />
              </View>
              <Text style={[styles.profileEmail, { fontSize: u(16, sx), marginTop: u(6, sx) }]}>
                johnwilliam@vidzai.com
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open account options"
              hitSlop={12}
              onPress={() => setAccountModalOpen(true)}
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
              icon={<Ionicons name="storefront-outline" size={iconGlyph} color={C.mutedIcon} />}
              label="Manage Store"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider
              onPress={() => setTab('home')}
            />
            <SettingsRow
              icon={<Ionicons name="cafe-outline" size={iconGlyph} color={C.mutedIcon} />}
              label="Coffee Streak Program"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider
              onPress={() => {}}
            />
            <SettingsRow
              icon={<Ionicons name="pricetag-outline" size={iconGlyph} color={C.mutedIcon} />}
              label="Special Deals"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider={false}
              onPress={() => {}}
            />
          </SettingsGroup>

          <SectionLabel sx={sx} style={{ paddingHorizontal: contentInsetX, marginTop: u(22, sx) }}>
            App prefrence
          </SectionLabel>

          <SettingsGroup sx={sx} contentW={contentW} contentInsetX={contentInsetX}>
            <SettingsRow
              icon={<Ionicons name="notifications-outline" size={iconGlyph} color={C.mutedIcon} />}
              label="Notification"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider
              onPress={() => {}}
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
                <Ionicons name="notifications-outline" size={iconGlyph} color={C.mutedIcon} />
              </View>
              <Text style={[styles.rowLabel, { marginLeft: u(12, sx), fontSize: u(16, sx), flex: 1 }]}>
                Push Notification
              </Text>
              <Switch
                value={pushEnabled}
                onValueChange={setPushEnabled}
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
              icon={<Ionicons name="help-circle-outline" size={iconGlyph} color={C.mutedIcon} />}
              label="Help Center"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider
              onPress={() => setHelpCenterOpen(true)}
            />
            <SettingsRow
              icon={<Ionicons name="headset-outline" size={iconGlyph} color={C.mutedIcon} />}
              label="Contact Support"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider
              onPress={() => {}}
            />
            <SettingsRow
              icon={<Ionicons name="star-outline" size={iconGlyph} color={C.mutedIcon} />}
              label="Rate App"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider
              onPress={() => {}}
            />
            <SettingsRow
              icon={<Ionicons name="shield-checkmark-outline" size={iconGlyph} color={C.mutedIcon} />}
              label="Privacy Policy"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider
              onPress={() => {}}
            />
            <SettingsRow
              icon={<Ionicons name="document-text-outline" size={iconGlyph} color={C.mutedIcon} />}
              label="Terms of Service"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider={false}
              onPress={() => {}}
            />
          </SettingsGroup>

          <SectionLabel sx={sx} style={{ paddingHorizontal: contentInsetX, marginTop: u(22, sx) }}>
            Session & data
          </SectionLabel>

          <SettingsGroup sx={sx} contentW={contentW} contentInsetX={contentInsetX}>
            <SettingsRow
              icon={<Ionicons name="trash-outline" size={iconGlyph} color="#c42b2b" />}
              label="Delete Account"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider
              onPress={() => {}}
            />
            <SettingsRow
              icon={<Ionicons name="log-out-outline" size={iconGlyph} color={C.mutedIcon} />}
              label="Logout"
              tileSize={tile}
              rowH={rowH}
              padX={rowPadX}
              sx={sx}
              showDivider={false}
              onPress={onLogout}
            />
          </SettingsGroup>
        </View>
      </ScrollView>
      <AccountModal
        visible={accountModalOpen}
        onRequestClose={() => setAccountModalOpen(false)}
        onChangeEmailPress={() => {
          setAccountModalOpen(false);
          setChangeEmailOpen(true);
        }}
        onChangePasswordPress={() => {
          setAccountModalOpen(false);
          setChangePasswordOpen(true);
        }}
      />
      <ChangeEmailModal
        visible={changeEmailOpen}
        onRequestClose={() => {
          setChangeEmailOpen(false);
          setAccountModalOpen(true);
        }}
        onPrimaryAction={() => setChangeEmailOpen(false)}
      />
      <ChangePasswordModal
        visible={changePasswordOpen}
        onRequestClose={() => {
          setChangePasswordOpen(false);
          setAccountModalOpen(true);
        }}
        onPrimaryAction={() => setChangePasswordOpen(false)}
      />

      <Modal
        visible={helpCenterOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent={Platform.OS === 'android'}
        onRequestClose={() => setHelpCenterOpen(false)}
      >
        <HelpCenterScreen onBack={() => setHelpCenterOpen(false)} />
      </Modal>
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

function SettingsRow({
  icon,
  label,
  tileSize,
  rowH,
  padX,
  sx,
  showDivider,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  tileSize: number;
  rowH: number;
  padX: number;
  sx: number;
  showDivider: boolean;
  onPress: () => void;
}) {
  return (
    <>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.rowInner,
          {
            height: rowH,
            paddingHorizontal: padX,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <View style={[styles.iconTile, { width: tileSize, height: tileSize, borderRadius: u(10, sx) }]}>
          {icon}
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
    backgroundColor: C.screenBg,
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
  headerImageWell: {
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerStatusFill: {
    backgroundColor: '#083b30',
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
  },
  avatarSquare: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.iconTileBorder,
    backgroundColor: '#eee',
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
  rowLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.primaryText,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
});
