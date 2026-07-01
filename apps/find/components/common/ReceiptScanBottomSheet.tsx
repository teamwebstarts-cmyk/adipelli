import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, RefreshCw } from 'lucide-react-native';

import { FIGMA_FONT } from '@/theme/fonts';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const ORANGE = '#FE5200';

export function ReceiptScanBottomSheet({
  children,
  footer,
}: {
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const sheetY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  useEffect(() => {
    Animated.spring(sheetY, {
      toValue: 0,
      friction: 10,
      tension: 68,
      useNativeDriver: true,
    }).start();
  }, [sheetY]);

  return (
    <View style={sheetStyles.overlay} pointerEvents="box-none">
      <Animated.View
        style={[
          sheetStyles.sheet,
          { paddingBottom: Math.max(insets.bottom, 16) + 12, transform: [{ translateY: sheetY }] },
        ]}
      >
        <View style={sheetStyles.handleWrap}>
          <View style={sheetStyles.handle} />
        </View>
        <View style={sheetStyles.body}>{children}</View>
        <View style={sheetStyles.footer}>{footer}</View>
      </Animated.View>
    </View>
  );
}

export function ReceiptScanSheetButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={sheetStyles.primaryBtn}
      onPress={onPress}
      activeOpacity={0.9}
      accessibilityRole="button"
    >
      <Text style={sheetStyles.primaryBtnText}>{label}</Text>
    </TouchableOpacity>
  );
}

export function ReceiptScanProcessingSheet({
  onBackToReceipt,
}: {
  onBackToReceipt: () => void;
}) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <ReceiptScanBottomSheet
      footer={<ReceiptScanSheetButton label="Back to receipt" onPress={onBackToReceipt} />}
    >
      <Animated.View style={[sheetStyles.iconCircle, { transform: [{ rotate }] }]}>
        <RefreshCw size={32} color="#FFFFFF" strokeWidth={2.4} />
      </Animated.View>
      <Text style={sheetStyles.title}>Processing…</Text>
      <Text style={sheetStyles.subtitle}>Usually under a minute.</Text>
      <Text style={sheetStyles.hint}>Keep this screen open</Text>
    </ReceiptScanBottomSheet>
  );
}

export function ReceiptScanSuccessSheet({
  title,
  description,
  creditLabel,
  creditValue,
  onDone,
}: {
  title: string;
  description: React.ReactNode;
  creditLabel?: string;
  creditValue?: string;
  onDone: () => void;
}) {
  return (
    <ReceiptScanBottomSheet footer={<ReceiptScanSheetButton label="Done" onPress={onDone} />}>
      <View style={sheetStyles.iconCircle}>
        <CheckCircle2 size={36} color="#FFFFFF" strokeWidth={2.4} />
      </View>
      <Text style={sheetStyles.title}>{title}</Text>
      <View style={sheetStyles.descriptionWrap}>{description}</View>
      {creditLabel && creditValue ? (
        <View style={sheetStyles.creditBox}>
          <Text style={sheetStyles.creditLabel}>{creditLabel}</Text>
          <Text style={sheetStyles.creditValue}>{creditValue}</Text>
        </View>
      ) : null}
    </ReceiptScanBottomSheet>
  );
}

export const receiptScanSheetStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingBottom: 28,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
  },
  body: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 8,
  },
  footer: {
    paddingTop: 8,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    color: '#111827',
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    color: '#374151',
    fontFamily: FIGMA_FONT.regular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  hint: {
    color: '#9CA3AF',
    fontFamily: FIGMA_FONT.regular,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },
  description: {
    color: '#6B7280',
    fontFamily: FIGMA_FONT.regular,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  descriptionWrap: {
    paddingHorizontal: 8,
    marginBottom: 20,
    alignItems: 'center',
  },
  creditBox: {
    width: '100%',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 8,
  },
  creditLabel: {
    color: '#9CA3AF',
    fontFamily: FIGMA_FONT.medium,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  creditValue: {
    color: '#111827',
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: ORANGE,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});

const sheetStyles = receiptScanSheetStyles;
