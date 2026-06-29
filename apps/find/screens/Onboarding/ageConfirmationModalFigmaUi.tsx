import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import AgeConfirmCheckIcon from '@/assets/icons/onboarding/icon-age-confirm-check.svg';
import { FIGMA_COLORS, FIGMA_SHADOWS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  AGE_CONFIRMATION_COPY,
  AGE_VERIFICATION_LAYOUT,
} from './ageVerificationScreenAssets';

type ScaleProps = { u: (n: number) => number };

type AgeConfirmationModalProps = ScaleProps & {
  visible: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onGoBack: () => void;
};

export function AgeConfirmationModal({
  u,
  visible,
  loading = false,
  onConfirm,
  onGoBack,
}: AgeConfirmationModalProps) {
  const L = AGE_VERIFICATION_LAYOUT;
  const copy = AGE_CONFIRMATION_COPY;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onGoBack}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFillObject}
          onPress={loading ? undefined : onGoBack}
          accessibilityLabel="Dismiss"
        />
        <View
          onStartShouldSetResponder={() => true}
          style={[
            styles.card,
            {
              width: u(L.modalCardWidth),
              borderRadius: u(L.modalCardRadius),
              paddingHorizontal: u(L.modalPadX),
              paddingBottom: u(28),
            },
          ]}
        >
          <View style={[styles.handleWrap, { paddingTop: u(12), paddingBottom: u(16) }]}>
            <View
              style={[
                styles.handle,
                {
                  width: u(L.modalHandleWidth),
                  height: u(L.modalHandleHeight),
                  borderRadius: u(100),
                },
              ]}
            />
          </View>

          <View style={{ alignItems: 'center', marginBottom: u(16) }}>
            <AgeConfirmCheckIcon width={u(L.modalIconSize)} height={u(L.modalIconSize)} />
          </View>

          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.modalTitleSize),
              lineHeight: u(L.modalTitleLineHeight),
              color: '#101010',
              textAlign: 'center',
              marginBottom: u(12),
            }}
          >
            {copy.title}
          </Text>

          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.modalBodySize),
              lineHeight: u(L.modalBodyLineHeight),
              color: 'rgba(2, 2, 2, 0.7)',
              textAlign: 'center',
              marginBottom: u(24),
            }}
          >
            {copy.body}
          </Text>

          <Pressable
            onPress={onConfirm}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel={copy.confirm}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                height: u(L.modalPrimaryHeight),
                borderRadius: u(L.modalPrimaryRadius),
                opacity: pressed || loading ? 0.92 : 1,
              },
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.primaryLabel}>{copy.confirm}</Text>
            )}
          </Pressable>

          <Pressable
            onPress={onGoBack}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel={copy.back}
            style={({ pressed }) => [
              styles.backButton,
              { marginTop: u(16), opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={styles.backLabel}>{copy.back}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    alignItems: 'stretch',
    ...FIGMA_SHADOWS.primaryButtonGlow,
  },
  handleWrap: {
    alignItems: 'center',
  },
  handle: {
    backgroundColor: '#E8E8E8',
  },
  primaryButton: {
    backgroundColor: FIGMA_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 14,
    letterSpacing: 0.8,
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  backButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  backLabel: {
    fontFamily: FIGMA_FONT.medium,
    fontSize: 14,
    letterSpacing: 0.8,
    color: '#101010',
    textTransform: 'uppercase',
  },
});
