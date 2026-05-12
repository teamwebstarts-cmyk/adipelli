import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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

/** Figma: Change Password sheet — frame 101:14752 */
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
  onRequestClose: () => void;
  onPrimaryAction?: () => void;
};

export default function ChangePasswordModal({
  visible,
  onRequestClose,
  onPrimaryAction,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (visible) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
    }
  }, [visible]);

  const btnGap = u(15, sx);
  const btnW = (contentW - btnGap) / 2;
  const iconBox = u(24, sx);
  const heroIconSize = u(64, sx);
  const sheetH = Math.min(screenH * 0.88, Math.max(u(540, sx), screenH * 0.62));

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
          accessibilityLabel="Dismiss change password"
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
              <Ionicons name="lock-closed-outline" size={u(32, sx)} color={M.green} />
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
              Change Password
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
              Enter your password and choose a new one.
            </Text>

            <ScrollView
              style={{ flex: 1, alignSelf: 'stretch' }}
              contentContainerStyle={{
                paddingHorizontal: insetX,
                paddingTop: u(18, sx),
                paddingBottom: u(12, sx),
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Label sx={sx}>Current Password</Label>
              <PasswordRow
                sx={sx}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                visible={showCurrent}
                onToggleVisible={() => setShowCurrent((v) => !v)}
                iconBox={iconBox}
                contentW={contentW}
              />

              <Label sx={sx} style={{ marginTop: u(20, sx) }}>
                New Password (min 6 character)
              </Label>
              <PasswordRow
                sx={sx}
                value={newPassword}
                onChangeText={setNewPassword}
                visible={showNew}
                onToggleVisible={() => setShowNew((v) => !v)}
                iconBox={iconBox}
                contentW={contentW}
              />

              <Label sx={sx} style={{ marginTop: u(20, sx) }}>
                Confirm Password
              </Label>
              <PasswordRow
                sx={sx}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                visible={showConfirm}
                onToggleVisible={() => setShowConfirm((v) => !v)}
                iconBox={iconBox}
                contentW={contentW}
              />
            </ScrollView>

            <View
              style={{
                flexDirection: 'row',
                width: contentW,
                alignSelf: 'center',
                justifyContent: 'space-between',
                marginTop: u(8, sx),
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
                accessibilityLabel="Update password"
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
                  UPDATE
                </Text>
              </Pressable>
            </View>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

function PasswordRow({
  sx,
  value,
  onChangeText,
  visible,
  onToggleVisible,
  iconBox,
  contentW,
}: {
  sx: number;
  value: string;
  onChangeText: (t: string) => void;
  visible: boolean;
  onToggleVisible: () => void;
  iconBox: number;
  contentW: number;
}) {
  return (
    <View
      style={[
        styles.inputRow,
        {
          width: contentW,
          height: u(55, sx),
          marginTop: u(8, sx),
          borderRadius: u(10, sx),
          paddingHorizontal: u(14, sx),
        },
        fieldShadow(),
      ]}
    >
      <Ionicons name="lock-closed-outline" size={iconBox} color={M.green} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="enter password"
        placeholderTextColor={M.placeholder}
        secureTextEntry={!visible}
        style={[
          styles.input,
          {
            marginLeft: u(12, sx),
            fontSize: u(16, sx),
            paddingVertical: Platform.OS === 'ios' ? u(14, sx) : u(10, sx),
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Hide password' : 'Show password'}
        hitSlop={10}
        onPress={onToggleVisible}
        style={{ padding: u(4, sx) }}
      >
        <Ionicons
          name={visible ? 'eye-off-outline' : 'eye-outline'}
          size={iconBox}
          color={M.green}
        />
      </Pressable>
    </View>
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
