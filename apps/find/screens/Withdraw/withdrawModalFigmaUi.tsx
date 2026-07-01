import React, { useCallback } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import { FIGMA_SHADOWS } from '@/theme/figmaTheme';

import {
  WITHDRAW_MODAL_COPY,
  WITHDRAW_MODAL_ICONS,
  WITHDRAW_MODAL_LAYOUT,
} from './withdrawModalAssets';

type ScaleProps = { u: (n: number) => number };

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

function WithdrawModalIconBadge({ u }: ScaleProps) {
  const L = WITHDRAW_MODAL_LAYOUT;
  const LockIcon = WITHDRAW_MODAL_ICONS.verificationLock;

  return (
    <View
      style={{
        alignSelf: 'center',
        width: u(L.iconOuterSize),
        height: u(L.iconOuterSize),
        borderRadius: u(L.iconOuterSize / 2),
        borderWidth: 1,
        borderColor: L.iconBorderColor,
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: u(L.iconMarginTop),
      }}
    >
      <View
        style={{
          width: u(L.iconInnerSize),
          height: u(L.iconInnerSize),
          borderRadius: u(L.iconInnerSize / 2),
          backgroundColor: '#fe5200',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <LockIcon width={u(L.iconLockWidth)} height={u(L.iconLockHeight)} />
      </View>
    </View>
  );
}

function WithdrawModalHandle({ u }: ScaleProps) {
  const L = WITHDRAW_MODAL_LAYOUT;
  return (
    <View
      style={{
        alignSelf: 'center',
        width: u(L.handleWidth),
        height: u(L.handleHeight),
        borderRadius: u(100),
        backgroundColor: L.handleColor,
        marginTop: u(L.handleMarginTop),
      }}
    />
  );
}

function WithdrawModalPrimaryButton({
  u,
  label,
  onPress,
}: ScaleProps & { label: string; onPress?: () => void }) {
  const L = WITHDRAW_MODAL_LAYOUT;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.primaryButton,
        {
          width: u(L.buttonWidth),
          height: u(L.buttonHeight),
          borderRadius: u(L.buttonRadius),
          opacity: pressed || !onPress ? 0.92 : 1,
        },
      ]}
    >
      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          lineHeight: u(23),
          color: '#ffffff',
          letterSpacing: u(L.buttonLetterSpacing),
          textTransform: 'uppercase',
          ...androidFont,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

type WithdrawBottomSheetProps = ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  minHeight: number;
  onClose: () => void;
  children: React.ReactNode;
};

function WithdrawBottomSheet({
  u,
  visible,
  screenWidth,
  bottomInset,
  minHeight,
  onClose,
  children,
}: WithdrawBottomSheetProps) {
  const L = WITHDRAW_MODAL_LAYOUT;
  const sheetWidth = u(L.sheetWidth);
  const sheetLeft = (screenWidth - sheetWidth) / 2;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close modal">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetHost}
        >
          <Pressable onPress={(event) => event.stopPropagation()}>
            <View
              style={{
                position: 'absolute',
                left: sheetLeft,
                bottom: u(L.sheetBottom) + bottomInset,
                width: sheetWidth,
              }}
            >
              <View
                style={[
                  styles.sheet,
                  {
                    borderRadius: u(L.sheetRadius),
                    borderColor: L.sheetBorderColor,
                    minHeight: u(minHeight),
                    paddingBottom: bottomInset > 0 ? bottomInset : u(12),
                  },
                ]}
              >
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: u(L.contentPadX) }}
                >
                  {children}
                </ScrollView>
              </View>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

function modalRowLabel(u: (n: number) => number) {
  return {
    fontFamily: FIGMA_FONT.regular,
    fontSize: u(14),
    lineHeight: u(18),
    color: '#626262',
    ...androidFont,
  };
}

function modalRowValue(u: (n: number) => number) {
  return {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: u(14),
    lineHeight: u(18),
    color: '#191818',
    ...androidFont,
  };
}

export function WithdrawConfirmModal({
  u,
  visible,
  screenWidth,
  bottomInset,
  onClose,
  onConfirm,
  amountUsd,
  coinsDebited,
  coinRateLabel,
  paypalEmailMasked,
  confirming,
}: ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  onClose: () => void;
  onConfirm?: () => void;
  amountUsd: string;
  coinsDebited: number;
  coinRateLabel: string;
  paypalEmailMasked?: string;
  confirming?: boolean;
}) {
  const L = WITHDRAW_MODAL_LAYOUT;
  const copy = WITHDRAW_MODAL_COPY;

  return (
    <WithdrawBottomSheet
      u={u}
      visible={visible}
      screenWidth={screenWidth}
      bottomInset={bottomInset}
      minHeight={L.verificationSheetMinHeight - 120}
      onClose={onClose}
    >
      <WithdrawModalHandle u={u} />
      <WithdrawModalIconBadge u={u} />

      <Text
        style={{
          marginTop: u(L.titleMarginTop),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
          textAlign: 'center',
          textTransform: 'capitalize',
          ...androidFont,
        }}
      >
        {copy.confirmTitle}
      </Text>

      <View
        style={{
          marginTop: u(20),
          borderWidth: 1,
          borderColor: '#ffecdf',
          borderRadius: u(12),
          backgroundColor: '#fffaf7',
          paddingHorizontal: u(16),
          paddingVertical: u(14),
          gap: u(10),
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={modalRowLabel(u)}>Amount</Text>
          <Text style={modalRowValue(u)}>{amountUsd}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={modalRowLabel(u)}>Coins</Text>
          <Text style={modalRowValue(u)}>{coinsDebited.toLocaleString()}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={modalRowLabel(u)}>Rate</Text>
          <Text style={modalRowValue(u)}>{coinRateLabel}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={modalRowLabel(u)}>PayPal</Text>
          <Text style={[modalRowValue(u), { maxWidth: u(200), textAlign: 'right' }]}>
            {paypalEmailMasked || 'Linked account'}
          </Text>
        </View>
      </View>

      <Text
        style={{
          marginTop: u(14),
          alignSelf: 'center',
          maxWidth: u(L.verificationSubtitleMaxWidth),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          lineHeight: u(20),
          color: L.subtitleColor,
          opacity: L.subtitleOpacity,
          textAlign: 'center',
          ...androidFont,
        }}
      >
        Funds will be sent to your linked PayPal account. This cannot be undone once submitted.
      </Text>

      <View style={{ alignItems: 'center', marginTop: u(L.buttonMarginTop) }}>
        <WithdrawModalPrimaryButton
          u={u}
          label={confirming ? 'PROCESSING…' : copy.confirmButton}
          onPress={confirming ? undefined : onConfirm}
        />
      </View>
    </WithdrawBottomSheet>
  );
}

/** Alias for existing imports. */
export const WithdrawVerificationModal = WithdrawConfirmModal;

export function WithdrawSuccessModal({
  u,
  visible,
  screenWidth,
  bottomInset,
  onClose,
  onBackToWallet,
  amountUsd,
  coinsDebited,
}: ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  onClose: () => void;
  onBackToWallet?: () => void;
  amountUsd?: string;
  coinsDebited?: number;
}) {
  const L = WITHDRAW_MODAL_LAYOUT;
  const copy = WITHDRAW_MODAL_COPY;

  const handleBackToWallet = useCallback(() => {
    onBackToWallet?.();
    onClose();
  }, [onBackToWallet, onClose]);

  const detailLine =
    amountUsd && coinsDebited != null && coinsDebited > 0
      ? `${amountUsd} (${coinsDebited.toLocaleString()} coins) is on its way to PayPal.`
      : copy.successSubtitle;

  return (
    <WithdrawBottomSheet
      u={u}
      visible={visible}
      screenWidth={screenWidth}
      bottomInset={bottomInset}
      minHeight={L.successSheetMinHeight}
      onClose={onClose}
    >
      <WithdrawModalHandle u={u} />
      <WithdrawModalIconBadge u={u} />

      <Text
        style={{
          marginTop: u(L.titleMarginTop),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
          textAlign: 'center',
          textTransform: 'capitalize',
          ...androidFont,
        }}
      >
        {copy.successTitle}
      </Text>

      <Text
        numberOfLines={3}
        style={{
          marginTop: u(12),
          alignSelf: 'center',
          maxWidth: u(L.subtitleMaxWidth),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.subtitleSize),
          lineHeight: u(L.subtitleLineHeight),
          color: L.subtitleColor,
          opacity: L.subtitleOpacity,
          textAlign: 'center',
          ...androidFont,
        }}
      >
        {detailLine}
      </Text>

      <View style={{ alignItems: 'center', marginTop: u(L.buttonMarginTop) }}>
        <WithdrawModalPrimaryButton
          u={u}
          label={copy.backToWalletButton}
          onPress={handleBackToWallet}
        />
      </View>
    </WithdrawBottomSheet>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheetHost: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    overflow: 'hidden',
  },
  primaryButton: {
    backgroundColor: '#fe5200',
    alignItems: 'center',
    justifyContent: 'center',
    ...FIGMA_SHADOWS.primaryButtonGlow,
  },
});
