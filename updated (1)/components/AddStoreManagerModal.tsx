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

/** Figma: Manage Store → Add Manager sheet — frame "add store manager" 101:13613. */

const FIGMA_W = 428;

const M = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  subtitle: '#2a2929',
  label: '#282727',
  asterisk: '#f51414',
  placeholder: '#c7c7c7',
  inputBorder: '#dddddd',
  inputText: 'rgba(0,0,0,0.8)',
  green: '#083b30',
  accentIcon: '#ffc508',
  cancelBorder: 'rgba(8,59,48,0.17)',
  handle: '#d9d9d9',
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
};

export default function AddStoreManagerModal({ visible, onRequestClose }: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('designer.linkstores@gmail.com');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);

  useEffect(() => {
    if (visible) {
      setFullName('');
      setEmail('designer.linkstores@gmail.com');
      setPassword('');
      setPasswordVisible(false);
    }
  }, [visible]);

  const sheetH = Math.min(screenH * 0.72, Math.max(u(560, sx), screenH * 0.58));
  const btnGap = u(15, sx);
  const btnW = (contentW - btnGap) / 2;
  const iconBox = u(24, sx);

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
          accessibilityLabel="Dismiss add manager"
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
                  width: u(52, sx),
                  height: u(3.5, sx),
                  borderRadius: u(100, sx),
                },
              ]}
            />
          </View>

          <Text
            style={[
              styles.heroTitle,
              {
                marginTop: u(18, sx),
                fontSize: u(22, sx),
                lineHeight: u(33, sx),
                paddingHorizontal: insetX,
              },
            ]}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          >
            Add Manager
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
          >
            Smart Team Management Access
          </Text>

          <ScrollView
            style={{ flex: 1, alignSelf: 'stretch' }}
            contentContainerStyle={{
              paddingHorizontal: insetX,
              paddingTop: u(20, sx),
              paddingBottom: u(12, sx),
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Label sx={sx}>
              Full Name<Text style={styles.asterisk}>*</Text>
            </Label>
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
              <Ionicons name="person-outline" size={iconBox} color={M.accentIcon} />
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="enter name"
                placeholderTextColor={M.placeholder}
                autoCapitalize="words"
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
            </View>

            <Label sx={sx} style={{ marginTop: u(22, sx) }}>
              Email Address<Text style={styles.asterisk}>*</Text>
            </Label>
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

            <Label sx={sx} style={{ marginTop: u(22, sx) }}>
              Password<Text style={styles.asterisk}>*</Text>
            </Label>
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
                value={password}
                onChangeText={setPassword}
                placeholder="enter password"
                placeholderTextColor={M.placeholder}
                secureTextEntry={!passwordVisible}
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
                accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
                hitSlop={10}
                onPress={() => setPasswordVisible((v) => !v)}
                style={{ padding: u(4, sx) }}
              >
                <Ionicons
                  name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
                  size={iconBox}
                  color={M.green}
                />
              </Pressable>
            </View>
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
              accessibilityLabel="Add manager"
              onPress={onRequestClose}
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
                ADD MANAGER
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
        { fontSize: u(16, sx), letterSpacing: u(0.16, sx) },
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
    alignSelf: 'flex-start',
  },
  asterisk: {
    color: M.asterisk,
    fontFamily: 'Parkinsans_400Regular',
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
