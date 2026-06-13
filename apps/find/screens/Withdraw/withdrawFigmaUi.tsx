import React from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';
import { FIGMA_FONT } from '@/theme/fonts';
import { FIGMA_SHADOWS } from '@/theme/figmaTheme';
import { FyngoShimmerBone } from '@/components/skeleton/FyngoShimmer';

import {
  WITHDRAW_COPY,
  WITHDRAW_ICONS,
  WITHDRAW_IMAGES,
  WITHDRAW_LAYOUT,
  WITHDRAW_PAYMENT_METHODS,
  displayWithdrawAmount,
  type WithdrawPaymentMethod,
} from './withdrawScreenAssets';

type ScaleProps = { u: (n: number) => number };

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

export function WithdrawBalanceCard({
  u,
  balanceAmount,
  loading,
}: ScaleProps & { balanceAmount?: string; loading?: boolean }) {
  const L = WITHDRAW_LAYOUT;
  const copy = WITHDRAW_COPY;
  const displayAmount = balanceAmount !== undefined ? balanceAmount : copy.balanceAmount;

  return (
    <View
      style={{
        width: u(L.contentWidth),
        height: u(L.balanceCardHeight),
        borderRadius: u(L.balanceCardRadius),
        marginBottom: u(16),
        overflow: 'hidden',
      }}
    >
      <LinearGradient
        colors={['#000000', '#FE5200']}
        start={{ x: 0.27, y: 0.5 }}
        end={{ x: 1.17, y: 0.5 }}
        style={[StyleSheet.absoluteFillObject, { borderRadius: u(L.balanceCardRadius) }]}
      />

      <View
        style={{
          position: 'absolute',
          left: u(L.balanceInnerInsetH),
          right: u(L.balanceInnerInsetH),
          top: u(L.balanceInnerInsetV),
          bottom: u(L.balanceInnerInsetV),
          borderRadius: u(L.balanceCardRadius),
          borderWidth: 1,
          borderColor: L.balanceInnerBorderColor,
        }}
        pointerEvents="none"
      />

      <View style={{ paddingLeft: u(30), paddingTop: u(32), flex: 1 }}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(L.balanceLabelSize),
            lineHeight: u(35),
            color: '#ffffff',
            textTransform: 'capitalize',
            ...androidFont,
          }}
        >
          {copy.balanceLabel}
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.balanceAmountSize),
            lineHeight: u(35),
            color: '#ffffff',
            marginTop: u(4),
            ...androidFont,
          }}
        >
          {displayAmount}
        </Text>
      </View>

      <Image
        source={WITHDRAW_IMAGES.mascot}
        style={{
          position: 'absolute',
          right: u(20),
          top: u(24),
          width: u(L.balanceMascotWidth),
          height: u(L.balanceMascotHeight),
        }}
        resizeMode="contain"
        accessibilityLabel="Fyngo mascot"
      />

      {loading ? (
        <View
          style={{
            position: 'absolute',
            left: u(30),
            top: u(68),
            right: u(96),
          }}
          pointerEvents="none"
          accessibilityLabel="Loading balance"
        >
          <FyngoShimmerBone width="60%" height={u(28)} borderRadius={u(6)} />
        </View>
      ) : null}
    </View>
  );
}

function PaymentMethodIcon({
  u,
  method,
}: ScaleProps & { method: WithdrawPaymentMethod }) {
  switch (method) {
    case 'mastercard':
      return (
        <WITHDRAW_ICONS.mastercard
          width={u(WITHDRAW_LAYOUT.paymentIconMastercardW)}
          height={u(WITHDRAW_LAYOUT.paymentIconMastercardH)}
        />
      );
    case 'paypal':
      return (
        <WITHDRAW_ICONS.paypal
          width={u(WITHDRAW_LAYOUT.paymentIconPaypalW)}
          height={u(WITHDRAW_LAYOUT.paymentIconPaypalH)}
        />
      );
    case 'visa':
      return (
        <WITHDRAW_ICONS.visa
          width={u(WITHDRAW_LAYOUT.paymentIconVisaW)}
          height={u(WITHDRAW_LAYOUT.paymentIconVisaH)}
        />
      );
    default:
      return null;
  }
}

export function WithdrawFormCard({
  u,
  amount,
  onAmountChange,
  quickAmounts,
  onQuickAmountPress,
  selectedPayment,
  onSelectPayment,
}: ScaleProps & {
  amount: string;
  onAmountChange: (value: string) => void;
  quickAmounts: readonly number[];
  onQuickAmountPress: (value: number) => void;
  selectedPayment: WithdrawPaymentMethod;
  onSelectPayment: (method: WithdrawPaymentMethod) => void;
}) {
  const L = WITHDRAW_LAYOUT;
  const copy = WITHDRAW_COPY;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.formCardRadius}
      shadowBackgroundColor="#fefefe"
      style={{
        width: u(L.contentWidth),
        marginBottom: u(16),
      }}
    >
      <View
        style={{
          width: u(L.contentWidth),
          minHeight: u(L.formCardHeight),
          borderWidth: 1,
          borderColor: L.formCardBorderColor,
          borderRadius: u(L.formCardRadius),
          backgroundColor: '#fefefe',
          overflow: 'visible',
        }}
      >
        <LinearGradient
          colors={['#ffffff', 'rgba(255, 233, 223, 0.6)']}
          start={{ x: 0.85, y: 0.5 }}
          end={{ x: 0.15, y: 0.5 }}
          style={{
            height: u(L.formPeachSectionHeight),
            borderTopLeftRadius: u(L.formPeachTopRadius),
            borderTopRightRadius: u(L.formPeachTopRadius),
            borderWidth: 1,
            borderColor: L.formPeachBorderColor,
            paddingTop: u(18),
            paddingHorizontal: u(20),
          }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.setAmountTitleSize),
              lineHeight: u(L.setAmountTitleLineHeight),
              color: '#191818',
              textAlign: 'center',
              textTransform: 'capitalize',
              minHeight: u(L.setAmountTitleLineHeight),
              ...androidFont,
            }}
          >
            {copy.setAmountTitle}
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.setAmountSubtitleSize),
              lineHeight: u(20),
              color: L.setAmountSubtitleColor,
              textAlign: 'center',
              marginTop: u(10),
              ...androidFont,
            }}
          >
            {copy.setAmountSubtitle}
          </Text>

          <View
            style={{
              alignSelf: 'center',
              width: u(L.amountInputWidth),
              height: u(L.amountInputHeight),
              borderRadius: u(L.amountInputRadius),
              borderWidth: 1,
              borderColor: L.amountInputBorderColor,
              backgroundColor: '#ffffff',
              marginTop: u(14),
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <TextInput
              value={displayWithdrawAmount(amount)}
              onChangeText={(text) => onAmountChange(text.replace(/[$,]/g, ''))}
              keyboardType="decimal-pad"
              accessibilityLabel="Withdraw amount"
              style={{
                width: '100%',
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(L.amountDisplaySize),
                lineHeight: u(L.amountDisplaySize),
                color: '#191818',
                textAlign: 'center',
                paddingVertical: 0,
                ...androidFont,
              }}
            />
          </View>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              gap: u(L.quickAmountGap),
              marginTop: u(10),
            }}
          >
            {quickAmounts.map((value) => (
              <Pressable
                key={value}
                onPress={() => onQuickAmountPress(value)}
                accessibilityRole="button"
                accessibilityLabel={`Set amount to ${value} dollars`}
                style={{
                  width: u(L.quickAmountWidth),
                  height: u(L.quickAmountHeight),
                  borderRadius: u(L.quickAmountRadius),
                  borderWidth: 1,
                  borderColor: L.quickAmountBorderColor,
                  backgroundColor: '#ffffff',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={{
                    fontFamily: FIGMA_FONT.medium,
                    fontSize: u(14),
                    lineHeight: u(14),
                    color: '#191818',
                    textTransform: 'capitalize',
                    ...androidFont,
                  }}
                >
                  ${value}
                </Text>
              </Pressable>
            ))}
          </View>
        </LinearGradient>

        <View style={{ paddingHorizontal: u(26), paddingTop: u(18), paddingBottom: u(24) }}>
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.paymentTitleSize),
              lineHeight: u(L.paymentTitleLineHeight),
              color: '#191818',
              marginBottom: u(14),
              minHeight: u(L.paymentTitleLineHeight),
              ...androidFont,
            }}
          >
            {copy.paymentTitle}
          </Text>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {WITHDRAW_PAYMENT_METHODS.map((method) => {
              const selected = selectedPayment === method.id;
              return (
                <Pressable
                  key={method.id}
                  onPress={() => onSelectPayment(method.id)}
                  accessibilityRole="button"
                  accessibilityLabel={method.accessibilityLabel}
                  accessibilityState={{ selected }}
                  style={[
                    styles.paymentTile,
                    {
                      width: u(L.paymentTileWidth),
                      height: u(L.paymentTileHeight),
                      borderRadius: u(L.paymentTileRadius),
                      borderColor: selected
                        ? L.paymentTileBorderSelected
                        : L.paymentTileBorderDefault,
                      backgroundColor: '#ffffff',
                    },
                    selected ? styles.paymentTileSelected : styles.paymentTileDefault,
                  ]}
                >
                  <PaymentMethodIcon u={u} method={method.id} />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </ProductCardShadowShell>
  );
}

export function WithdrawSubmitButton({
  u,
  onPress,
  loading,
}: ScaleProps & { onPress?: () => void; loading?: boolean }) {
  const L = WITHDRAW_LAYOUT;
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel="Withdraw funds"
      style={({ pressed }) => [
        styles.submitButton,
        FIGMA_SHADOWS.primaryButtonGlow,
        {
          width: u(L.contentWidth),
          height: u(L.submitHeight),
          borderRadius: u(L.submitRadius),
          opacity: (pressed || loading) ? 0.8 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#ffffff" size="small" />
      ) : (
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(16),
            lineHeight: u(23),
            color: '#ffffff',
            letterSpacing: u(1),
            textTransform: 'uppercase',
            ...androidFont,
          }}
        >
          {WITHDRAW_COPY.submitLabel}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  paymentTile: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  paymentTileDefault: {
    shadowColor: '#D3D1D8',
    shadowOffset: { width: 15, height: 15 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 4,
  },
  paymentTileSelected: {
    shadowColor: '#D3D1D8',
    shadowOffset: { width: 25, height: 25 },
    shadowOpacity: 0.5,
    shadowRadius: 50,
    elevation: 8,
  },
  submitButton: {
    backgroundColor: '#fe5200',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
