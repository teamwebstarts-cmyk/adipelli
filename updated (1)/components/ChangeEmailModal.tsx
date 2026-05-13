import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../constants/modalSheetLayout';

/** Figma: Change Email sheet — frame 101:14354 */
const FIGMA_W = 428;

const M = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  subtitle: '#2a2929',
  label: '#282727',
  placeholder: '#c7c7c7',
  inputBorder: '#dddddd',
  inputText: 'rgba(0,0,0,0.8)',
  green: '#083b30',
  cancelBorder: 'rgba(8,59,48,0.17)',
  handle: '#d9d9d9',
  iconHalo: 'rgba(4, 193, 41, 0.12)',
};

const ASSETS = {
  ctaBg: require('../assets/images/cta-bg.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function fieldShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

type Props = {
  visible: boolean;
  /** Backdrop, OS back, Cancel — parent usually re-opens Account. */
  onRequestClose: () => void;
  /** SEND CODE — parent usually only closes this sheet. */
  onPrimaryAction?: () => void;
};

export default function ChangeEmailModal({
  visible,
  onRequestClose,
  onPrimaryAction,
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

  const [email, setEmail] = useState('designer.linkstores@gmail.com');

  useEffect(() => {
    if (visible) {
      setEmail('designer.linkstores@gmail.com');
    }
  }, [visible]);

  const btnGap = u(15, sx);
  const btnW = (contentW - btnGap) / 2;
  const iconBox = u(24, sx);
  const heroIconSize = u(64, sx);
  const sheetH = u(420, sx) + insets.bottom;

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
          accessibilityLabel="Dismiss change email"
        />
        <View style={styles.sheetOuter}>
          <LinearGradient
            colors={[M.sheetBgBottom, M.sheetBgTop]}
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
                  {
                    width: u(60, sx),
                    height: u(5, sx),
                    borderRadius: u(100, sx),
                  },
                ]}
              />
            </View>

            <View
              style={[
                styles.heroIconWrap,
                {
                  marginTop: u(12, sx),
                  width: heroIconSize,
                  height: heroIconSize,
                  borderRadius: heroIconSize / 2,
                },
              ]}
            >
              <Ionicons name="mail-outline" size={u(32, sx)} color={M.green} />
            </View>

            <Text
              style={[
                styles.heroTitle,
                {
                  marginTop: u(14, sx),
                  fontSize: u(22, sx),
                  lineHeight: u(33, sx),
                  paddingHorizontal: insetX,
                },
              ]}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              Change Email
            </Text>

            <Text
              style={[
                styles.subtitle,
                {
                  marginTop: u(6, sx),
                  fontSize: u(15, sx),
                  lineHeight: u(20, sx),
                  paddingHorizontal: insetX,
                },
              ]}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              {`Enter your new email and we'll send a verification code to confirm.`}
            </Text>

            <Label sx={sx} style={{ marginTop: u(20, sx), paddingHorizontal: insetX }}>
              Email Address
            </Label>
            <View
              style={[
                styles.inputRow,
                {
                  width: contentW,
                  height: u(55, sx),
                  marginTop: u(8, sx),
                  marginLeft: insetX,
                  borderRadius: u(10, sx),
                  paddingHorizontal: u(14, sx),
                },
                fieldShadow(),
              ]}
            >
              <Ionicons name="mail-outline" size={iconBox} color={M.green} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="email"
                placeholderTextColor={M.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={[
                  styles.input,
                  {
                    marginLeft: u(12, sx),
                    fontSize: u(16, sx),
                    color: M.inputText,
                    paddingVertical: Platform.OS === 'ios' ? u(14, sx) : u(10, sx),
                    textTransform: 'lowercase',
                  },
                ]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              />
            </View>

            <View
              style={{
                flexDirection: 'row',
                width: contentW,
                alignSelf: 'center',
                justifyContent: 'space-between',
                marginTop: u(24, sx),
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                onPress={onRequestClose}
                style={[
                  styles.cancelBtn,
                  {
                    width: btnW,
                    height: u(55, sx),
                    borderRadius: u(10, sx),
                    borderColor: M.cancelBorder,
                  },
                ]}
              >
                <Text style={[styles.cancelLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>
                  CANCEL
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send verification code"
                onPress={onPrimaryAction ?? onRequestClose}
                style={[
                  styles.primaryShell,
                  {
                    width: btnW,
                    height: u(55, sx),
                    borderRadius: u(10, sx),
                    overflow: 'hidden',
                  },
                ]}
              >
                <Image
                  source={ASSETS.ctaBg}
                  style={StyleSheet.absoluteFillObject}
                  resizeMode="stretch"
                  accessibilityIgnoresInvertColors
                />
                <Text style={[styles.primaryLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>
                  SEND CODE
                </Text>
              </Pressable>
            </View>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

function Label({
  sx,
  style,
  children,
}: {
  sx: number;
  style?: object;
  children: React.ReactNode;
}) {
  return (
    <Text
      style={[
        styles.fieldLabel,
        { fontSize: u(16, sx), letterSpacing: u(0.16, sx), alignSelf: 'flex-start' },
        style,
      ]}
      {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: M.overlay,
  },
  sheetOuter: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    overflow: 'hidden',
    alignItems: 'center',
  },
  handleWrap: {
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  handleBar: {
    backgroundColor: M.handle,
    alignSelf: 'center',
  },
  heroIconWrap: {
    backgroundColor: M.iconHalo,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#04c129',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  heroTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: M.title,
    textAlign: 'center',
    alignSelf: 'stretch',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    color: M.subtitle,
    textAlign: 'center',
    alignSelf: 'stretch',
  },
  fieldLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: M.label,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: M.inputBorder,
  },
  input: {
    flex: 1,
    fontFamily: 'Parkinsans_400Regular',
    color: M.inputText,
  },
  cancelBtn: {
    borderWidth: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: M.green,
    lineHeight: 23,
    textTransform: 'uppercase',
  },
  primaryShell: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    lineHeight: 23,
    textTransform: 'uppercase',
  },
});
