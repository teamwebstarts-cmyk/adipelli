import React, { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { TaskLevel } from '@adipeli/shared-types/src/task';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import {
  REWARDS_SHARED_LAYOUT,
  type SavedReceiptItem,
} from '@/screens/Rewards/shared/rewardsSharedAssets';
import {
  RewardsHelpButton,
  RewardsScanReceiptBanner,
  RewardsSpendSummaryCard,
  RewardsUnlockProgressCard,
} from '@/screens/Rewards/shared/rewardsSharedFigmaUi';
import { RewardsReceiptRow } from '@/screens/Rewards/shared/rewardsReceiptRowFigmaUi';
import { formatCash, UNLOCK_GOLD_MONTH_USD, UNLOCK_SILVER_MONTH_USD } from '@/screens/Rewards/rewardsDataMappers';
import type { RewardsWallet } from '@/services/task';

function RewardsEmptyReceiptsIcon({ u }: { u: (n: number) => number }) {
  return (
    <Svg width={u(70)} height={u(70)} viewBox="0 0 70 70" fill="none">
      <Rect x={0.5} y={0.5} width={68.4774} height={68.4774} rx={34.2387} fill="white" stroke="#FFEBDD" />
      <Rect x={5.81836} y={5.81885} width={57.8398} height={57.8398} rx={28.9199} fill="#FE5200" />
      <Path
        d="M35.0187 22.3769L26.6628 24.6159C23.6319 25.428 22.3427 27.6756 23.1575 30.7164L25.9171 41.0155C26.7453 44.1062 28.9748 45.3682 32.0057 44.5561L40.3617 42.3171C43.4414 41.4919 44.6914 39.2976 43.8633 36.2069L41.1037 25.9078C40.2889 22.8669 38.0985 21.5517 35.0187 22.3769Z"
        fill="url(#paint0_linear_dr)"
        fillOpacity={0.6}
      />
      <Path
        d="M42.877 27.207C44.5665 27.207 45.9499 27.6959 46.9102 28.668C47.8694 29.6391 48.3408 31.0262 48.3408 32.6924V43.3545C48.3408 45.0446 47.8702 46.4367 46.9092 47.4053C45.9475 48.3741 44.5632 48.8506 42.877 48.8506L34.2266 48.8506C32.5635 48.8506 31.1807 48.373 30.2139 47.4062C29.247 46.4394 28.7617 45.0484 28.7617 43.3545V32.6924C28.7617 31.0224 29.2479 29.6354 30.2129 28.666C31.1782 27.6963 32.5605 27.207 34.2266 27.207L42.877 27.207Z"
        fill="white"
        stroke="url(#paint1_linear_dr)"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Defs>
        <LinearGradient id="paint0_linear_dr" x1="30.8403" y1="23.4966" x2="36.1832" y2="43.4367" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#FFB38E" />
          <Stop offset={1} stopColor="#FE5200" />
        </LinearGradient>
        <LinearGradient id="paint1_linear_dr" x1="32.2192" y1="30.112" x2="45.6111" y2="45.0396" gradientUnits="userSpaceOnUse">
          <Stop stopColor="white" stopOpacity={0.25} />
          <Stop offset={1} stopColor="white" stopOpacity={0} />
        </LinearGradient>
      </Defs>
    </Svg>
  );
}

export type DigitalReceiptsFigmaProps = {
  totalSpending: number;
  receipts: SavedReceiptItem[];
  wallet: RewardsWallet | null;
  loading: boolean;
  refreshing: boolean;
  accessMessage: string | null;
  onRefresh: () => void;
  onReceiptPress: (id: string) => void;
};

type DigitalReceiptsNavigation = NativeStackNavigationProp<{
  'rewards-how-it-works': undefined;
  'rewards-receipt-scan': { rewardsTier: TaskLevel };
}>;

export function DigitalReceiptsFigma({
  totalSpending,
  receipts,
  wallet,
  loading,
  refreshing,
  accessMessage,
  onRefresh,
  onReceiptPress,
}: DigitalReceiptsFigmaProps) {
  const navigation = useNavigation<DigitalReceiptsNavigation>();
  const { u, screenWidth } = useFigmaScale(REWARDS_SHARED_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const layout = REWARDS_SHARED_LAYOUT;
  const canScan = !accessMessage;

  const monthSpend = wallet?.monthSpend ?? 0;
  const unlockGoal = wallet?.unlockSilver ? UNLOCK_GOLD_MONTH_USD : UNLOCK_SILVER_MONTH_USD;
  const unlockCurrent = Math.min(monthSpend, unlockGoal);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const handleHelp = useCallback(() => {
    navigation.navigate('rewards-how-it-works');
  }, [navigation]);

  const handleScan = useCallback(() => {
    navigation.navigate('rewards-receipt-scan', { rewardsTier: 'bronze' });
  }, [navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
        },
        headerBlock: { paddingTop: insets.top + u(16) },
        headerTopRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: u(layout.contentPadX),
        },
        headerActions: { flexDirection: 'row', alignItems: 'center', gap: u(8) },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginTop: u(layout.titleGapAfterBackButton),
          paddingHorizontal: u(layout.contentPadX),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: '#191818',
          marginTop: u(4),
          marginBottom: u(16),
          paddingHorizontal: u(layout.contentPadX),
        },
        scrollContent: {
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: insets.bottom + u(32),
          gap: u(14),
        },
        guestBanner: {
          padding: u(14),
          borderRadius: u(12),
          backgroundColor: '#FFF7ED',
          borderWidth: 1,
          borderColor: '#FFE6D5',
        },
        guestText: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          color: '#92400E',
        },
        receiptsCard: {
          backgroundColor: '#fefefe',
          borderWidth: 1,
          borderColor: layout.cardBorderColor,
          borderRadius: u(15),
          width: u(385),
          paddingHorizontal: u(14),
          paddingTop: u(18),
          paddingBottom: u(14),
          alignSelf: 'center',
        },
        receiptsTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          lineHeight: u(22),
          color: '#191818',
          textTransform: 'capitalize',
          marginBottom: u(14),
        },
        emptyCard: {
          backgroundColor: '#fefefe',
          borderWidth: 1,
          borderColor: layout.cardBorderColor,
          borderRadius: u(15),
          width: u(385),
          minHeight: u(159),
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: u(16),
          alignSelf: 'center',
        },
        emptyTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(18),
          color: '#000e12',
          textAlign: 'center',
          marginTop: u(8),
        },
        emptyDescription: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(13),
          lineHeight: u(18),
          color: '#020202',
          opacity: 0.7,
          textAlign: 'center',
          marginTop: u(4),
        },
        loader: { paddingVertical: u(24), alignItems: 'center' },
      }),
    [insets.top, insets.bottom, layout, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FE5200" colors={['#FE5200']} />
        }
      >
        <View style={styles.headerBlock}>
          <View style={styles.headerTopRow}>
            <SettingsBackButton u={u} onPress={handleBack} />
            <View style={styles.headerActions}>
              <RewardsHelpButton u={u} onPress={handleHelp} />
            </View>
          </View>
          <Text style={styles.title}>Saved Receipts</Text>
          <Text style={styles.subtitle}>Your scans & spend</Text>
        </View>

        {accessMessage ? (
          <View style={styles.guestBanner}>
            <Text style={styles.guestText}>{accessMessage}</Text>
          </View>
        ) : null}

        {canScan ? (
          <>
            <RewardsSpendSummaryCard
              u={u}
              amount={loading ? '—' : formatCash(totalSpending)}
              showStar
            />
            <RewardsScanReceiptBanner u={u} onPress={handleScan} contentPadX={0} />
            <RewardsUnlockProgressCard u={u} current={unlockCurrent} goal={unlockGoal} />
          </>
        ) : null}

        {loading && receipts.length === 0 ? (
          <View style={styles.loader}>
            <ActivityIndicator color="#FE5200" />
          </View>
        ) : receipts.length === 0 ? (
          <View style={styles.emptyCard}>
            <RewardsEmptyReceiptsIcon u={u} />
            <Text style={styles.emptyTitle}>No Receipts Yet</Text>
            <Text style={styles.emptyDescription}>
              Tap scan receipt above. Scans save here and count towards rewards.
            </Text>
          </View>
        ) : (
          <View style={styles.receiptsCard}>
            <Text style={styles.receiptsTitle}>Recent Receipts</Text>
            {receipts.map((item) => (
              <RewardsReceiptRow
                key={item.id}
                u={u}
                item={item}
                onViewDetails={() => onReceiptPress(item.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
