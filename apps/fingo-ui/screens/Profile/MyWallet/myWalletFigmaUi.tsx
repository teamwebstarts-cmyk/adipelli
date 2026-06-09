import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';
import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';

import {
  WALLET_COPY,
  WALLET_ICONS,
  WALLET_IMAGES,
  WALLET_LAYOUT,
  WALLET_LIMITS,
  WALLET_TRANSACTIONS,
  type WalletTransaction,
} from './myWalletScreenAssets';

type ScaleProps = { u: (n: number) => number };

export function WalletHelpButton({ u, onPress }: ScaleProps & { onPress: () => void }) {
  const L = WALLET_LAYOUT;
  const HelpIcon = WALLET_ICONS.help;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Help"
      style={[
        styles.helpButton,
        {
          width: u(L.helpButtonSize),
          height: u(L.helpButtonSize),
          borderRadius: u(L.helpButtonSize / 2),
        },
      ]}
    >
      <HelpIcon width={u(L.helpButtonSize)} height={u(L.helpButtonSize)} />
    </Pressable>
  );
}

export function WalletBalanceCard({ u }: ScaleProps) {
  const L = WALLET_LAYOUT;
  const copy = WALLET_COPY;
  const WalletIcon = WALLET_ICONS.balanceWallet;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.balanceCardRadius}
      style={{
        width: u(L.contentWidth),
        height: u(L.balanceCardHeight),
        marginBottom: u(16),
      }}
    >
      <View
        style={{
          width: '100%',
          height: '100%',
          overflow: 'hidden',
        }}
      >
        <LinearGradient
          colors={['#000000', '#FE5200']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[StyleSheet.absoluteFillObject]}
        />
        <View style={[styles.balanceTopRow, { paddingLeft: u(20), paddingTop: u(20) }]}>
          <WalletIcon width={u(L.cardIconTileSize)} height={u(L.cardIconTileSize)} />
          <View style={{ marginLeft: u(12), flex: 1 }}>
            <Text style={[styles.balanceLabel, { fontSize: u(18), lineHeight: u(19) }]}>
              {copy.balanceLabel}
            </Text>
            <Text
              style={[
                styles.balanceSubtitle,
                { fontSize: u(14), lineHeight: u(19), marginTop: u(4) },
              ]}
            >
              {copy.balanceSubtitle}
            </Text>
          </View>
        </View>
        <View style={[styles.balanceCoinsRow, { paddingLeft: u(20), marginTop: u(8) }]}>
          <Image
            source={WALLET_IMAGES.coin}
            style={{ width: u(28.374), height: u(29.72) }}
            resizeMode="contain"
            accessibilityLabel="Coins"
          />
          <Text style={[styles.coinAmount, { fontSize: u(35), lineHeight: u(35), marginLeft: u(8) }]}>
            {copy.coinAmount}
          </Text>
          <Text
            style={[
              styles.coinLabel,
              { fontSize: u(15), lineHeight: u(35), marginLeft: u(6), marginTop: u(8) },
            ]}
          >
            {copy.coinLabel}
          </Text>
        </View>
        <Image
          source={WALLET_IMAGES.mascot}
          style={[
            styles.balanceMascot,
            {
              width: u(119),
              height: u(121.619),
              right: u(28),
              top: u(11),
            },
          ]}
          resizeMode="contain"
          accessibilityLabel="Fyngo mascot"
        />
      </View>
    </ProductCardShadowShell>
  );
}

function WalletActionCard({
  u,
  label,
  Icon,
  onPress,
}: ScaleProps & {
  label: string;
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  onPress?: () => void;
}) {
  const L = WALLET_LAYOUT;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.actionCard,
        {
          width: u(L.actionCardWidth),
          height: u(L.actionCardHeight),
          borderRadius: u(L.actionCardRadius),
          borderColor: L.actionCardBorderColor,
        },
      ]}
    >
      <LinearGradient
        colors={['rgba(255, 255, 255, 0.6)', 'rgba(255, 248, 243, 0.6)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFillObject, { borderRadius: u(L.actionCardRadius) }]}
      />
      <Icon width={u(40)} height={u(37)} />
      <Text style={[styles.actionLabel, { fontSize: u(16), lineHeight: u(19), marginTop: u(12) }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function WalletQuickActions({
  u,
  onWithdraw,
  onInviteEarn,
}: ScaleProps & {
  onWithdraw?: () => void;
  onInviteEarn?: () => void;
}) {
  const copy = WALLET_COPY;
  return (
    <View style={[styles.actionsRow, { marginBottom: u(22), gap: u(25) }]}>
      <WalletActionCard
        u={u}
        label={copy.withdrawFunds}
        Icon={WALLET_ICONS.withdraw}
        onPress={onWithdraw}
      />
      <WalletActionCard
        u={u}
        label={copy.inviteEarn}
        Icon={WALLET_ICONS.inviteEarn}
        onPress={onInviteEarn}
      />
    </View>
  );
}

export function WalletPayoutAccountCard({
  u,
  email,
  onEmailChange,
  onSaveEmail,
}: ScaleProps & {
  email: string;
  onEmailChange: (value: string) => void;
  onSaveEmail: () => void;
}) {
  const L = WALLET_LAYOUT;
  const copy = WALLET_COPY;
  const SaveIcon = WALLET_ICONS.saveEmail;
  const Chevron = WALLET_ICONS.chevronRight;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.cardRadius}
      style={{
        width: u(L.contentWidth),
        marginBottom: u(16),
      }}
    >
      <View
        style={[
          styles.surfaceCard,
          {
            width: '100%',
            borderColor: L.cardBorderColor,
            paddingBottom: u(16),
          },
        ]}
      >
        <LinearGradient
        colors={['#FFFFFF', 'rgba(255, 233, 223, 0.6)']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[
          styles.payoutHeader,
          {
            height: u(L.cardHeaderHeight),
            borderTopLeftRadius: u(L.cardRadius),
            borderTopRightRadius: u(L.cardRadius),
            borderColor: L.peachCardBorder,
            paddingHorizontal: u(18),
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { fontSize: u(L.sectionTitleSize), lineHeight: u(20) }]}>
          {copy.payoutTitle}
        </Text>
        <Text
          style={[
            styles.sectionDescription,
            {
              fontSize: u(L.sectionSubtitleSize),
              lineHeight: u(20),
              marginTop: u(10),
            },
          ]}
        >
          {copy.payoutDescription}
        </Text>
      </LinearGradient>

      <View
        style={[
          styles.payoutInner,
          {
            marginHorizontal: u(15),
            marginTop: u(14),
            borderRadius: u(L.innerCardRadius),
            borderColor: L.peachCardBorder,
            padding: u(16),
          },
        ]}
      >
        <Text
          style={[
            styles.paypalLabel,
            {
              fontSize: u(L.sectionTitleSize),
              lineHeight: u(20),
              marginBottom: u(12),
              marginLeft: u(4),
            },
          ]}
        >
          {copy.paypalEmailLabel}
        </Text>
        <TextInput
          value={email}
          onChangeText={onEmailChange}
          placeholder={copy.paypalPlaceholder}
          placeholderTextColor="rgba(42, 42, 42, 0.5)"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            styles.emailInput,
            {
              height: u(L.inputHeight),
              borderRadius: u(L.innerCardRadius),
              borderColor: L.inputBorderColor,
              paddingHorizontal: u(16),
              fontSize: u(13),
              marginBottom: u(14),
            },
          ]}
        />

        <Pressable
          onPress={onSaveEmail}
          accessibilityRole="button"
          accessibilityLabel={copy.saveEmailTitle}
          style={[
            styles.saveEmailBox,
            {
              borderRadius: u(L.innerCardRadius),
              borderColor: L.codeBoxBorderColor,
              padding: u(12),
            },
          ]}
        >
          <View
            style={[
              styles.saveEmailIconTile,
              {
                width: u(L.cardIconTileSize),
                height: u(L.cardIconTileSize),
                borderRadius: u(L.innerCardRadius),
                backgroundColor: L.saveEmailTileBg,
              },
            ]}
          >
            <SaveIcon width={u(L.cardIconTileSize)} height={u(L.cardIconTileSize)} />
          </View>
          <View style={[styles.saveEmailText, { marginLeft: u(12), flex: 1 }]}>
            <Text style={[styles.sectionTitle, { fontSize: u(L.sectionTitleSize), lineHeight: u(18) }]}>
              {copy.saveEmailTitle}
            </Text>
            <Text
              style={[
                styles.sectionDescription,
                { fontSize: u(L.sectionSubtitleSize), lineHeight: u(18), marginTop: u(6) },
              ]}
            >
              {copy.saveEmailSubtitle}
            </Text>
          </View>
          <View style={{ transform: [{ rotate: '-90deg' }] }}>
            <Chevron width={u(7)} height={u(12)} />
          </View>
        </Pressable>
      </View>
      </View>
    </ProductCardShadowShell>
  );
}

function WalletTransactionIcon({ u, tx }: ScaleProps & { tx: WalletTransaction }) {
  const L = WALLET_LAYOUT;
  if (tx.icon === 'withdrawal') {
    return (
      <WALLET_ICONS.transactionWithdrawal
        width={u(L.transactionIconSize)}
        height={u(L.transactionIconSize)}
      />
    );
  }
  if (tx.icon === 'cashback') {
    return (
      <View style={{ width: u(L.transactionIconSize), height: u(L.transactionIconSize) }}>
        <WALLET_ICONS.transactionBgGreen
          width={u(L.transactionIconSize)}
          height={u(L.transactionIconSize)}
        />
        <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <WALLET_ICONS.transactionCashback width={u(18)} height={u(18)} />
          </View>
        </View>
      </View>
    );
  }
  return (
    <View style={{ width: u(L.transactionIconSize), height: u(L.transactionIconSize) }}>
      <WALLET_ICONS.transactionBgPeach
        width={u(L.transactionIconSize)}
        height={u(L.transactionIconSize)}
      />
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <WALLET_ICONS.transactionGift width={u(15)} height={u(17)} />
        </View>
      </View>
    </View>
  );
}

function WalletTransactionRow({ u, tx }: ScaleProps & { tx: WalletTransaction }) {
  const L = WALLET_LAYOUT;
  const amountColor = tx.kind === 'credit' ? '#04c129' : '#f30f13';

  return (
    <View
      style={[
        styles.transactionRow,
        {
          height: u(L.transactionRowHeight),
          borderRadius: u(L.innerCardRadius),
          borderColor: '#e6e6e6',
          paddingHorizontal: u(12),
          marginBottom: u(12),
        },
      ]}
    >
      <WalletTransactionIcon u={u} tx={tx} />
      <View style={[styles.transactionText, { marginLeft: u(12), flex: 1, minWidth: 0 }]}>
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[styles.transactionTitle, { fontSize: u(14), lineHeight: u(20) }]}
        >
          {tx.title}
        </Text>
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[styles.transactionSubtitle, { fontSize: u(12), lineHeight: u(20), marginTop: u(2) }]}
        >
          {tx.subtitle}
        </Text>
        <Text style={[styles.transactionDate, { fontSize: u(12), lineHeight: u(22), marginTop: u(2) }]}>
          {tx.date}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.transactionAmount,
          {
            fontSize: u(14),
            lineHeight: u(20),
            color: amountColor,
            marginLeft: u(8),
            flexShrink: 0,
          },
        ]}
      >
        {tx.amount}
      </Text>
    </View>
  );
}

export function WalletRecentTransactionsCard({
  u,
  transactions,
}: ScaleProps & { transactions: readonly WalletTransaction[] }) {
  const L = WALLET_LAYOUT;
  const copy = WALLET_COPY;
  const hasTransactions = transactions.length > 0;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.cardRadius}
      style={{
        width: u(L.contentWidth),
        marginBottom: u(16),
      }}
    >
      <View
        style={[
          styles.surfaceCard,
          {
            width: '100%',
            borderColor: L.cardBorderColor,
            paddingHorizontal: u(18),
            paddingTop: u(18),
            paddingBottom: u(18),
          },
        ]}
      >
      <Text
        style={[
          styles.sectionTitle,
          {
            fontSize: u(L.sectionTitleSize),
            lineHeight: u(20),
            marginBottom: u(hasTransactions ? 16 : 0),
            textTransform: 'capitalize',
          },
        ]}
      >
        {copy.recentTransactionsTitle}
      </Text>

      {hasTransactions ? (
        transactions.map((tx) => <WalletTransactionRow key={tx.id} u={u} tx={tx} />)
      ) : (
        <View style={{ alignItems: 'center', paddingVertical: u(24) }}>
          <WALLET_ICONS.emptyTransactions width={u(50)} height={u(50)} />
          <Text
            style={[
              styles.emptyTitle,
              { fontSize: u(16), lineHeight: u(28), marginTop: u(16), maxWidth: u(270) },
            ]}
          >
            {copy.emptyTransactionsTitle}
          </Text>
          <Text
            style={[
              styles.emptyDescription,
              {
                fontSize: u(16),
                lineHeight: u(22),
                marginTop: u(8),
                maxWidth: u(270),
                opacity: 0.7,
              },
            ]}
          >
            {copy.emptyTransactionsDescription}
          </Text>
        </View>
      )}
      </View>
    </ProductCardShadowShell>
  );
}

export function WalletWithdrawalLimitsCard({ u }: ScaleProps) {
  const L = WALLET_LAYOUT;
  const copy = WALLET_COPY;
  const limits = WALLET_LIMITS;
  const LimitsIcon = WALLET_ICONS.withdrawalLimits;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.limitsCardRadius}
      style={{
        width: u(L.contentWidth),
        marginBottom: u(16),
      }}
    >
      <View
        style={[
          styles.limitsCard,
          {
            width: '100%',
            borderColor: L.peachCardBorder,
          },
        ]}
      >
        <LinearGradient
        colors={['#FFFFFF', 'rgba(255, 233, 223, 0.6)']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[
          styles.limitsHeader,
          {
            height: u(L.limitsHeaderHeight),
            borderTopLeftRadius: u(L.limitsCardRadius),
            borderTopRightRadius: u(L.limitsCardRadius),
            borderColor: L.peachCardBorder,
            paddingHorizontal: u(16),
          },
        ]}
      >
        <View
          style={[
            styles.limitsIconTile,
            {
              width: u(L.cardIconTileSize),
              height: u(L.cardIconTileSize),
              borderRadius: u(L.innerCardRadius),
            },
          ]}
        >
          <LimitsIcon width={u(L.cardIconTileSize)} height={u(L.cardIconTileSize)} />
        </View>
        <View style={{ marginLeft: u(10), flex: 1 }}>
          <Text style={[styles.sectionTitle, { fontSize: u(L.sectionTitleSize), lineHeight: u(18) }]}>
            {copy.withdrawalLimitsTitle}
          </Text>
          <Text
            style={[
              styles.sectionDescription,
              { fontSize: u(L.sectionSubtitleSize), lineHeight: u(18), marginTop: u(8) },
            ]}
          >
            {copy.withdrawalLimitsSubtitle}
          </Text>
        </View>
        </LinearGradient>

        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: L.peachCardBorder }} />

        <View style={{ paddingHorizontal: u(20), paddingTop: u(18) }}>
          <View style={[styles.limitRow, { marginBottom: u(16) }]}>
            <View style={styles.limitLabelRow}>
              <Text style={[styles.limitCurrency, { fontSize: u(16), lineHeight: u(28) }]}>$</Text>
              <Text style={[styles.limitLabel, { fontSize: u(16), lineHeight: u(22), marginLeft: u(4) }]}>
                {copy.minPerRequestLabel}
              </Text>
            </View>
            <Text style={[styles.limitValue, { fontSize: u(16), lineHeight: u(18) }]}>
              {copy.minPerRequestValue}
            </Text>
          </View>

          <View style={[styles.limitRow, { marginBottom: u(24) }]}>
            <View style={styles.limitLabelRow}>
              <Text style={[styles.limitCurrency, { fontSize: u(16), lineHeight: u(28) }]}>$</Text>
              <Text style={[styles.limitLabel, { fontSize: u(16), lineHeight: u(22), marginLeft: u(4) }]}>
                {copy.maxPerRequestLabel}
              </Text>
            </View>
            <Text style={[styles.limitValue, { fontSize: u(16), lineHeight: u(18) }]}>
              {copy.maxPerRequestValue}
            </Text>
          </View>

          <View style={[styles.limitRow, { marginBottom: u(10) }]}>
            <Text style={[styles.sectionTitle, { fontSize: u(16), lineHeight: u(18) }]}>
              {copy.dailyLimitsTitle}
            </Text>
            <Text style={[styles.dailyCap, { fontSize: u(16), lineHeight: u(18) }]}>
              {copy.dailyLimitsCap}
            </Text>
          </View>

          <View
            style={[
              styles.progressTrack,
              {
                height: u(L.progressBarHeight),
                borderRadius: u(100),
                backgroundColor: L.progressTrackColor,
                marginBottom: u(10),
              },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  height: u(L.progressBarHeight),
                  borderRadius: u(100),
                  backgroundColor: L.progressFillColor,
                  width: `${limits.progressRatio * 100}%`,
                },
              ]}
            />
          </View>

          <View style={styles.progressFooter}>
            <Text style={[styles.progressMeta, { fontSize: u(14), lineHeight: u(14) }]}>
              {copy.dailyUsed}
            </Text>
            <Text style={[styles.progressMeta, { fontSize: u(14), lineHeight: u(14) }]}>
              {copy.dailyRemaining}
            </Text>
          </View>
        </View>
      </View>
    </ProductCardShadowShell>
  );
}

const styles = StyleSheet.create({
  helpButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  balanceCardWrap: {
    alignSelf: 'center',
    overflow: 'hidden',
  },
  balanceTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  balanceLabel: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#FFFFFF',
  },
  balanceSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#FFFFFF',
  },
  balanceCoinsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  coinAmount: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#FFFFFF',
  },
  coinLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#FFFFFF',
  },
  balanceMascot: {
    position: 'absolute',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  actionCard: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  actionLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#191818',
    textAlign: 'center',
  },
  surfaceCard: {
    alignSelf: 'center',
    backgroundColor: '#fefefe',
    borderWidth: 1,
    overflow: 'hidden',
  },
  payoutHeader: {
    borderWidth: 1,
    borderBottomWidth: 0,
    justifyContent: 'center',
  },
  sectionTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#191818',
    textTransform: 'capitalize',
  },
  sectionDescription: {
    fontFamily: FIGMA_FONT.regular,
    color: '#626262',
  },
  payoutInner: {
    backgroundColor: '#fffbf9',
    borderWidth: 1,
  },
  paypalLabel: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#191818',
    textTransform: 'capitalize',
  },
  emailInput: {
    fontFamily: FIGMA_FONT.regular,
    color: '#2a2a2a',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
  },
  saveEmailBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    backgroundColor: '#fff8f5',
  },
  saveEmailIconTile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  saveEmailText: {
    justifyContent: 'center',
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
  },
  transactionText: {
    justifyContent: 'center',
  },
  transactionTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000e12',
  },
  transactionSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#2a2a2a',
  },
  transactionDate: {
    fontFamily: FIGMA_FONT.regular,
    color: '#999999',
  },
  transactionAmount: {
    fontFamily: FIGMA_FONT.semibold,
    textAlign: 'right',
  },
  emptyTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000e12',
    textAlign: 'center',
  },
  emptyDescription: {
    fontFamily: FIGMA_FONT.regular,
    color: '#020202',
    textAlign: 'center',
  },
  limitsCard: {
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    overflow: 'hidden',
  },
  limitsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderBottomWidth: 0,
  },
  limitsIconTile: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  limitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  limitLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  limitCurrency: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000e12',
  },
  limitLabel: {
    fontFamily: FIGMA_FONT.regular,
    color: '#020202',
    opacity: 0.7,
  },
  limitValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#191818',
    textTransform: 'capitalize',
  },
  dailyCap: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#fe5200',
    textTransform: 'capitalize',
  },
  progressTrack: {
    width: '100%',
    overflow: 'hidden',
  },
  progressFill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  progressFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 20,
  },
  progressMeta: {
    fontFamily: FIGMA_FONT.medium,
    color: '#fe5200',
    textTransform: 'capitalize',
  },
});
