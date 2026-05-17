import React from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../constants/modalSheetLayout';
import { AUTH_ASSETS } from '../Auth/authAssets';

/** Figma: Account bottom sheet over Settings — frame Account 101:13957 */
const FIGMA_W = 428;

const Q = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  subtitle: '#2a2929',
  cardBorder: '#f4f4f4',
  divider: '#f0f0f0',
  handle: '#d9d9d9',
};

const ASSETS = {
  chevronRight: require('../../assets/images/manage-store-complete/chevron-right.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

const CHEVRON_RIGHT = { transform: [{ rotate: '180deg' }] as const };

type Props = {
  visible: boolean;
  onRequestClose: () => void;
  onChangeEmailPress: () => void;
  onChangePasswordPress: () => void;
};

export default function AccountModal({
  visible,
  onRequestClose,
  onChangeEmailPress,
  onChangePasswordPress,
}: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;
  const sheetH = u(312, sx) + insets.bottom;

  const tile = u(40, sx);
  const rowIcon = u(22, sx);
  const rowH = u(56, sx);
  const rowPadX = u(12, sx);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onRequestClose}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={onRequestClose}
          accessibilityLabel="Dismiss account sheet"
        />
        <View style={styles.sheetOuter}>
          <LinearGradient
            colors={[Q.sheetBgBottom, Q.sheetBgTop]}
            locations={[0, 0.87]}
            style={[
              styles.sheet,
              {
                width: sheetW,
                height: sheetH,
                borderTopLeftRadius: u(20, sx),
                borderTopRightRadius: u(20, sx),
                paddingBottom: insets.bottom,
              },
            ]}
          >
            <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
              <View
                style={[
                  styles.handleBar,
                  { width: u(60, sx), height: u(5, sx), borderRadius: u(100, sx) },
                ]}
              />
            </View>

            <Text
              style={[
                styles.title,
                {
                  marginTop: u(18, sx),
                  fontSize: u(22, sx),
                  lineHeight: u(33, sx),
                  paddingHorizontal: insetX,
                },
              ]}
            >
              Account
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  marginTop: u(4, sx),
                  fontSize: u(15, sx),
                  lineHeight: u(20, sx),
                  paddingHorizontal: insetX,
                },
              ]}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              Update your email or password
            </Text>

            <View
              style={[
                styles.card,
                {
                  width: contentW,
                  marginTop: u(16, sx),
                  alignSelf: 'center',
                  borderRadius: u(13, sx),
                  borderWidth: 1,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change email"
                onPress={onChangeEmailPress}
                style={({ pressed }) => [
                  styles.row,
                  { height: rowH, paddingHorizontal: rowPadX, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <View
                  style={[
                    styles.iconTile,
                    { width: tile, height: tile, borderRadius: u(10, sx) },
                  ]}
                >
                  <AUTH_ASSETS.iconEnvelope width={rowIcon} height={rowIcon * (21 / 24)} />
                </View>
                <Text style={[styles.rowLabel, { marginLeft: u(12, sx), fontSize: u(16, sx), flex: 1 }]}>
                  Change Email
                </Text>
                <Image
                  source={ASSETS.chevronRight}
                  style={[{ width: u(10, sx), height: u(16, sx) }, CHEVRON_RIGHT]}
                  resizeMode="contain"
                />
              </Pressable>
              <View
                style={[
                  styles.divider,
                  { marginLeft: rowPadX + tile + u(12, sx), backgroundColor: Q.divider },
                ]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change password"
                onPress={onChangePasswordPress}
                style={({ pressed }) => [
                  styles.row,
                  { height: rowH, paddingHorizontal: rowPadX, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <View
                  style={[
                    styles.iconTile,
                    { width: tile, height: tile, borderRadius: u(10, sx) },
                  ]}
                >
                  <AUTH_ASSETS.iconLock width={rowIcon} height={rowIcon} />
                </View>
                <Text style={[styles.rowLabel, { marginLeft: u(12, sx), fontSize: u(16, sx), flex: 1 }]}>
                  Change Password
                </Text>
                <Image
                  source={ASSETS.chevronRight}
                  style={[{ width: u(10, sx), height: u(16, sx) }, CHEVRON_RIGHT]}
                  resizeMode="contain"
                />
              </Pressable>
            </View>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Q.overlay,
  },
  sheetOuter: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
  },
  handleBar: {
    backgroundColor: Q.handle,
  },
  title: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: Q.title,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    color: Q.subtitle,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: Q.cardBorder,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconTile: {
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: 'rgba(218, 218, 218, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rowLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: Q.title,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
