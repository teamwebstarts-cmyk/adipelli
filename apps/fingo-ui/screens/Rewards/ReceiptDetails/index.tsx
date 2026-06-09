import React, { useCallback, useMemo } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RewardsStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { REWARDS_SHARED_LAYOUT } from '../shared/rewardsSharedAssets';
import { RewardsHelpButton } from '../shared/rewardsSharedFigmaUi';
import { getReceiptDetails } from './receiptDetailsScreenAssets';
import {
  ReceiptDetailsActions,
  ReceiptDetailsLineItemCard,
  ReceiptDetailsPaymentCard,
  ReceiptDetailsSectionHeader,
  ReceiptDetailsStoreCard,
  ReceiptDetailsSuccessBlock,
  ReceiptDetailsSummaryCard,
} from './receiptDetailsFigmaUi';

type NavProp = NativeStackNavigationProp<RewardsStackParamList, 'ReceiptDetails'>;
type RouteProps = RouteProp<RewardsStackParamList, 'ReceiptDetails'>;

export default function ReceiptDetailsScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = REWARDS_SHARED_LAYOUT;

  const receipt = useMemo(
    () => getReceiptDetails(route.params?.receiptId),
    [route.params?.receiptId],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleHelp = useCallback(() => {
    navigation.navigate('HowRewardsWork');
  }, [navigation]);

  const handleDownload = useCallback(() => {
    Alert.alert('Download PDF', 'Receipt PDF download will be available soon.');
  }, []);

  const handleShare = useCallback(() => {
    Alert.alert('Share Receipt', 'Receipt sharing will be available soon.');
  }, []);

  const handleReport = useCallback(() => {
    Alert.alert('Report Issue', 'Receipt issue reporting will be available soon.');
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
        },
        headerBlock: {
          paddingTop: insets.top + u(16),
        },
        headerTopRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        headerActions: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(8),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginTop: u(layout.titleGapAfterBackButton),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: '#191818',
          marginTop: u(4),
          marginBottom: u(8),
        },
        scrollContent: {
          paddingHorizontal: u(layout.contentPadX),
          paddingBottom: insets.bottom + u(32),
        },
        sectionGap: {
          marginTop: u(18),
        },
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
      >
        <View style={styles.headerBlock}>
          <View style={styles.headerTopRow}>
            <SettingsBackButton u={u} onPress={handleBack} />
            <View style={styles.headerActions}>
              <RewardsHelpButton u={u} onPress={handleHelp} />
            </View>
          </View>
          <Text style={styles.title}>Receipts Details</Text>
          <Text style={styles.subtitle}>Your scans & spend</Text>
        </View>

        <ReceiptDetailsSuccessBlock
          u={u}
          title={receipt.successTitle}
          subtitle={receipt.successSubtitle}
        />

        <ReceiptDetailsPaymentCard
          u={u}
          amountPaid={receipt.amountPaid}
          paidAt={receipt.paidAt}
          transactionId={receipt.transactionId}
        />

        <ReceiptDetailsStoreCard
          u={u}
          storeName={receipt.storeName}
          storeAddress={receipt.storeAddress}
          storeImage={receipt.storeImage}
          storeRating={receipt.storeRating}
          storeDistance={receipt.storeDistance}
          storeCategory={receipt.storeCategory}
        />

        <View style={styles.sectionGap}>
          <ReceiptDetailsSectionHeader
            u={u}
            title="Line Items"
            trailing={`${receipt.lineItemsTotal} Total`}
          />
        </View>

        <View style={{ marginTop: u(12) }}>
          {receipt.lineItems.map((item) => (
            <ReceiptDetailsLineItemCard key={item.id} u={u} item={item} />
          ))}
        </View>

        <View style={styles.sectionGap}>
          <ReceiptDetailsSectionHeader
            u={u}
            title="Transaction Summary"
            trailing={`${receipt.summaryItemsTotal} Total`}
          />
        </View>

        <ReceiptDetailsSummaryCard
          u={u}
          summaryRows={receipt.summaryRows}
          totalPaid={receipt.totalPaid}
          cashbackMessage={receipt.cashbackMessage}
        />

        <View style={styles.sectionGap}>
          <ReceiptDetailsSectionHeader u={u} title="Receipt Actions" />
        </View>

        <ReceiptDetailsActions
          u={u}
          onDownload={handleDownload}
          onShare={handleShare}
          onReport={handleReport}
        />
      </ScrollView>
    </View>
  );
}
