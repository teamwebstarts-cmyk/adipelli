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
import { FyngoCoinImage } from '@/components/common/FyngoCoinImage';
import { FIGMA_FONT } from '@/theme/fonts';
import { FIGMA_SHADOWS } from '@/theme/figmaTheme';
import { FyngoShimmerBone } from '@/components/skeleton/FyngoShimmer';

import {
  WITHDRAW_COPY,
  WITHDRAW_ICONS,
  WITHDRAW_IMAGES,
  WITHDRAW_LAYOUT,
  displayWithdrawAmount,
} from './withdrawScreenAssets';

type ScaleProps = { u: (n: number) => number };

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

export function WithdrawBalanceCard({
  u,
  balanceAmount,
  coinCount,
  coinRateLabel,
  loading,
}: ScaleProps & {
  balanceAmount?: string;
  coinCount?: number;
  coinRateLabel?: string;
  loading?: boolean;
}) {
  const L = WITHDRAW_LAYOUT;
  const copy = WITHDRAW_COPY;
  const displayAmount = balanceAmount !== undefined ? balanceAmount : copy.balanceAmount;

  return (
    <View
      style={{
        width: u(L.contentWidth),
        minHeight: u(L.balanceCardHeight),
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

        {!loading && coinRateLabel ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: u(6),
              opacity: 0.92,
            }}
          >
            <FyngoCoinImage size={u(12)} accessibilityLabel="Coin" />
            <Text
              style={{
                fontFamily: FIGMA_FONT.regular,
                fontSize: u(11),
                lineHeight: u(14),
                color: 'rgba(255,255,255,0.92)',
                marginLeft: u(4),
                ...androidFont,
              }}
            >
              {coinCount != null && coinCount > 0
                ? `${coinCount.toLocaleString()} coins · ${coinRateLabel}`
                : coinRateLabel}
            </Text>
          </View>
        ) : null}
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

function WithdrawPayPalCard({
  u,
  emailMasked,
  linked,
}: ScaleProps & { emailMasked?: string; linked: boolean }) {
  const L = WITHDRAW_LAYOUT;
  const copy = WITHDRAW_COPY;
  const PayPalIcon = WITHDRAW_ICONS.paypal;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: linked ? L.paymentTileBorderSelected : L.paymentTileBorderDefault,
        borderRadius: u(L.paymentTileRadius),
        backgroundColor: '#ffffff',
        paddingHorizontal: u(16),
        paddingVertical: u(14),
        gap: u(12),
      }}
    >
      <View
        style={{
          width: u(44),
          height: u(44),
          borderRadius: u(10),
          backgroundColor: '#f8f8f8',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <PayPalIcon width={u(L.paymentIconPaypalW)} height={u(L.paymentIconPaypalH)} />
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(14),
            lineHeight: u(18),
            color: '#191818',
            ...androidFont,
          }}
        >
          PayPal
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(12),
            lineHeight: u(16),
            color: linked ? '#626262' : '#fe5200',
            marginTop: u(2),
            ...androidFont,
          }}
        >
          {linked && emailMasked ? emailMasked : copy.payoutNotLinked}
        </Text>
      </View>
    </View>
  );
}

export function WithdrawFormCard({
  u,
  amount,
  onAmountChange,
  quickAmounts,
  onQuickAmountPress,
  paypalEmailMasked,
  paypalLinked,
  availableUsd,
}: ScaleProps & {
  amount: string;
  onAmountChange: (value: string) => void;
  quickAmounts: readonly number[];
  onQuickAmountPress: (value: number) => void;
  paypalEmailMasked?: string;
  paypalLinked: boolean;
  availableUsd?: number;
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
            {quickAmounts.map((value) => {
              const disabled =
                availableUsd != null && Number.isFinite(availableUsd) && value > availableUsd;
              return (
              <Pressable
                key={value}
                onPress={() => onQuickAmountPress(value)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={`Set amount to ${value} dollars`}
                accessibilityState={{ disabled }}
                style={{
                  width: u(L.quickAmountWidth),
                  height: u(L.quickAmountHeight),
                  borderRadius: u(L.quickAmountRadius),
                  borderWidth: 1,
                  borderColor: L.quickAmountBorderColor,
                  backgroundColor: '#ffffff',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: disabled ? 0.45 : 1,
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
            );
            })}
          </View>
        </LinearGradient>

        <View style={{ paddingHorizontal: u(26), paddingTop: u(18), paddingBottom: u(24) }}>
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.paymentTitleSize),
              lineHeight: u(L.paymentTitleLineHeight),
              color: '#191818',
              marginBottom: u(6),
              minHeight: u(L.paymentTitleLineHeight),
              ...androidFont,
            }}
          >
            {copy.payoutTitle}
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(12),
              lineHeight: u(16),
              color: '#626262',
              marginBottom: u(12),
              ...androidFont,
            }}
          >
            {copy.payoutSubtitle}
          </Text>

          <WithdrawPayPalCard u={u} emailMasked={paypalEmailMasked} linked={paypalLinked} />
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
  submitButton: {
    backgroundColor: '#fe5200',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
