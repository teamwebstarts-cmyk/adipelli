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

/** Figma: Checkout Summary + Confirm Order sheet — nodes 101:7496–101:7508 (frame 101:7173). */

const FIGMA_W = 428;

const P = {
  overlay: 'rgba(0,0,0,0.35)',
  sheetBottom: '#f3fff5',
  sheetTop: '#ffffff',
  title: '#070606',
  body: '#2a2929',
  handle: '#d9d9d9',
  noBorder: 'rgba(8,59,48,0.17)',
  green: '#083b30',
};

const ASSETS = {
  ctaBg: require('../../assets/images/cart/cta-bg.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

type Props = {
  visible: boolean;
  onRequestClose: () => void;
  /** Called when user taps YES (after optional future API). */
  onConfirm?: () => void;
};

export default function ReorderConfirmModal({ visible, onRequestClose, onConfirm }: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const sheetMinH = u(260.56, sx);
  const btnH = u(55, sx);

  const handleConfirm = () => {
    onConfirm?.();
    onRequestClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onRequestClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onRequestClose} accessibilityLabel="Dismiss confirm order" />
        <View style={styles.sheetWrap}>
          <LinearGradient
            colors={[P.sheetBottom, P.sheetTop]}
            locations={[0, 0.87]}
            style={[
              styles.sheet,
              {
                width: sheetW,
                minHeight: sheetMinH,
                borderTopLeftRadius: u(20, sx),
                borderTopRightRadius: u(20, sx),
                paddingHorizontal: u(MODAL_SHEET_INNER_PAD_PT, sx),
                paddingTop: u(12, sx),
                paddingBottom: insets.bottom,
              },
            ]}
          >
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { width: u(60, sx), height: u(5, sx), borderRadius: u(100, sx) }]} />
            </View>
            <Text
              style={[
                styles.title,
                {
                  fontSize: u(22, sx),
                  lineHeight: u(33, sx),
                  marginTop: u(18, sx),
                },
              ]}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              Confirm Order
            </Text>
            <Text
              style={[
                styles.body,
                {
                  fontSize: u(15, sx),
                  lineHeight: u(20, sx),
                  marginTop: u(10, sx),
                  paddingHorizontal: u(8, sx),
                },
              ]}
            >
              Are you sure you want to reorder?
            </Text>
            <View
              style={[
                styles.btnRow,
                {
                  marginTop: u(28, sx),
                  gap: u(10, sx),
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="No, cancel reorder"
                onPress={onRequestClose}
                style={({ pressed }) => [
                  styles.btnNo,
                  {
                    flex: 1,
                    minWidth: 0,
                    maxWidth: u(180, sx),
                    height: btnH,
                    borderRadius: u(10, sx),
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.btnNoLabel,
                    {
                      fontSize: u(16, sx),
                      lineHeight: u(23, sx),
                      letterSpacing: u(1, sx),
                    },
                  ]}
                >
                  NO
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Yes, confirm reorder"
                onPress={handleConfirm}
                style={({ pressed }) => [
                  styles.btnYesShell,
                  {
                    flex: 1,
                    minWidth: 0,
                    maxWidth: u(180, sx),
                    height: btnH,
                    borderRadius: u(10, sx),
                    overflow: 'hidden',
                    opacity: pressed ? 0.92 : 1,
                  },
                ]}
              >
                <Image
                  source={ASSETS.ctaBg}
                  style={StyleSheet.absoluteFillObject}
                  resizeMode="stretch"
                  accessibilityIgnoresInvertColors
                />
                <Text
                  style={[
                    styles.btnYesLabel,
                    {
                      fontSize: u(16, sx),
                      lineHeight: u(23, sx),
                      letterSpacing: u(1, sx),
                    },
                  ]}
                >
                  YES
                </Text>
              </Pressable>
            </View>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: P.overlay,
  },
  sheetWrap: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    alignSelf: 'center',
    alignItems: 'center',
  },
  handleWrap: {
    alignItems: 'center',
    width: '100%',
  },
  handle: {
    backgroundColor: P.handle,
  },
  title: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.title,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  body: {
    fontFamily: 'Inter_400Regular',
    color: P.body,
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  btnNo: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.noBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnNoLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.green,
    textTransform: 'uppercase',
  },
  btnYesShell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnYesLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
});
