import React from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Barcode from 'react-native-barcode-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';
import { FyngoScanReceiptBanner } from '@/components/scan-receipt-banner/FyngoScanReceiptBanner';
import { SCAN_RECEIPT_BANNER_COFFEE_STREAK_SPACING } from '@/components/scan-receipt-banner/scanReceiptBannerAssets';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  COFFEE_STREAK_COPY,
  COFFEE_STREAK_ICONS,
  COFFEE_STREAK_IMAGES,
  COFFEE_STREAK_LAYOUT,
  type CoffeeStreakDay,
  type CoffeeStreakHistoryItem,
  type CoffeeStreakTab,
} from './coffeeStreakScreenAssets';

type ScaleProps = { u: (n: number) => number };

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

const PEACH_GRADIENT = ['#ffffff', 'rgba(255, 229, 217, 0.6)'] as const;
const PEACH_BORDER = 'rgba(255, 206, 183, 0.6)';

export function CoffeeStreakHeroCard({
  u,
  storeName,
  onScanPress,
  headline,
  subtitle,
  rewardReady = false,
}: ScaleProps & {
  storeName: string;
  onScanPress?: () => void;
  headline?: string;
  subtitle?: string;
  rewardReady?: boolean;
}) {
  const L = COFFEE_STREAK_LAYOUT;
  const copy = COFFEE_STREAK_COPY;
  const StorePin = COFFEE_STREAK_ICONS.storePin;
  const HeroStar = COFFEE_STREAK_ICONS.heroStar;
  const resolvedHeadline = headline ?? copy.headline;
  const resolvedSubtitle = subtitle ?? copy.body;
  const storeTop = rewardReady ? L.heroRewardStoreTop : L.heroStoreTop;
  const headlineTop = rewardReady ? L.heroRewardHeadlineTop : L.heroHeadlineTop;
  const bodyTop = rewardReady ? L.heroRewardBodyTop : L.heroBodyTop;
  const bodyLineHeight = rewardReady ? L.heroRewardBodyLineHeight : L.bodyLineHeight;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.heroCardRadius}
      shadowBackgroundColor="#ffffff"
      style={{
        width: u(L.contentWidth),
        alignSelf: 'center',
        marginBottom: u(16),
      }}
    >
      <View
        style={{
          width: u(L.contentWidth),
          height: u(L.heroCardHeight),
          borderRadius: u(L.heroCardRadius),
          borderWidth: 1,
          borderColor: L.heroCardBorderColor,
          overflow: 'hidden',
        }}
      >
        <LinearGradient
          colors={['#ffddcd', '#ffffff']}
          start={{ x: 1, y: 0.5 }}
          end={{ x: 0, y: 0.5 }}
          style={[StyleSheet.absoluteFillObject, { borderRadius: u(L.heroCardRadius) }]}
        />

        <View
          style={{
            position: 'absolute',
            left: u(L.heroStarLeft),
            top: 0,
            width: u(L.heroStarWidth),
            height: u(L.heroStarHeight),
            borderTopRightRadius: u(L.heroStarTopRightRadius),
            overflow: 'hidden',
          }}
        >
          <HeroStar width={u(L.heroStarWidth)} height={u(L.heroStarHeight)} />
        </View>

        <Image
          source={COFFEE_STREAK_IMAGES.heroCoffee}
          style={{
            position: 'absolute',
            left: u(L.heroCoffeeLeft),
            top: u(L.heroCoffeeTop),
            width: u(L.heroCoffeeWidth),
            height: u(L.heroCoffeeHeight),
            zIndex: 1,
          }}
          resizeMode="contain"
          accessibilityLabel="Coffee cup"
        />

        <View
          style={{
            position: 'absolute',
            left: u(L.heroContentPadLeft),
            top: u(storeTop),
            flexDirection: 'row',
            alignItems: 'center',
            gap: u(L.storeRowGap),
            zIndex: 3,
          }}
        >
          <View style={{ width: u(L.storeIconWidth), height: u(L.storeIconHeight) }}>
            <StorePin width={u(L.storeIconWidth)} height={u(L.storeIconHeight)} />
          </View>
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.storeLabelSize),
              lineHeight: u(L.storeLabelLineHeight),
              color: '#190800',
              textTransform: 'capitalize',
              ...androidFont,
            }}
          >
            {storeName}
          </Text>
        </View>

        <Text
          style={{
            position: 'absolute',
            left: u(L.heroContentPadLeft),
            top: u(headlineTop),
            zIndex: 3,
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.headlineSize),
            lineHeight: u(L.headlineLineHeight),
            color: '#190800',
            maxWidth: u(240),
            ...androidFont,
          }}
        >
          {resolvedHeadline}
        </Text>

        <Text
          style={{
            position: 'absolute',
            left: u(L.heroContentPadLeft),
            top: u(bodyTop),
            zIndex: 3,
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.bodySize),
            lineHeight: u(bodyLineHeight),
            color: '#190800',
            maxWidth: u(220),
            ...androidFont,
          }}
        >
          {resolvedSubtitle}
        </Text>

        <View
          style={{
            position: 'absolute',
            left: u(L.heroScanLeft),
            top: u(L.heroScanTop),
            zIndex: 3,
          }}
        >
          <FyngoScanReceiptBanner
            u={u}
            onPress={onScanPress ?? (() => { })}
            width={L.scanButtonWidth}
            height={L.scanButtonHeight}
            borderRadius={L.scanButtonRadius}
            embedded
            showShadow={false}
            spacingOverrides={SCAN_RECEIPT_BANNER_COFFEE_STREAK_SPACING}
          />
        </View>
      </View>
    </ProductCardShadowShell>
  );
}

/** Bottom sheet when user taps Scan while the free-coffee reward is ready. */
export function CoffeeStreakRewardScanSheet({
  u,
  visible,
  onDismiss,
}: ScaleProps & {
  visible: boolean;
  onDismiss: () => void;
}) {
  const copy = COFFEE_STREAK_COPY;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onDismiss}
    >
      <Pressable style={doneTodayStyles.backdrop} onPress={onDismiss}>
        <Pressable style={[doneTodayStyles.sheet, { paddingBottom: u(28) }]} onPress={() => { }}>
          <View style={[doneTodayStyles.handle, { marginTop: u(10), marginBottom: u(16) }]} />
          <Text
            style={[
              doneTodayStyles.title,
              { fontSize: u(18), lineHeight: u(24), marginBottom: u(8) },
            ]}
          >
            {copy.rewardScanTitle}
          </Text>
          <Text
            style={[
              doneTodayStyles.body,
              { fontSize: u(15), lineHeight: u(22), marginBottom: u(20) },
            ]}
          >
            {copy.rewardScanBody}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.rewardScanCta}
            onPress={onDismiss}
            style={[doneTodayStyles.cta, { borderRadius: u(12), paddingVertical: u(14) }]}
          >
            <Text style={[doneTodayStyles.ctaLabel, { fontSize: u(16) }]}>{copy.rewardScanCta}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Bottom sheet when user taps Scan after today's streak is already counted. */
export function CoffeeStreakDoneTodaySheet({
  u,
  visible,
  onDismiss,
}: ScaleProps & {
  visible: boolean;
  onDismiss: () => void;
}) {
  const copy = COFFEE_STREAK_COPY;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onDismiss}
    >
      <Pressable style={doneTodayStyles.backdrop} onPress={onDismiss}>
        <Pressable style={[doneTodayStyles.sheet, { paddingBottom: u(28) }]} onPress={() => { }}>
          <View style={[doneTodayStyles.handle, { marginTop: u(10), marginBottom: u(16) }]} />
          <Text
            style={[
              doneTodayStyles.title,
              { fontSize: u(18), lineHeight: u(24), marginBottom: u(8) },
            ]}
          >
            {copy.doneTodayTitle}
          </Text>
          <Text
            style={[
              doneTodayStyles.body,
              { fontSize: u(15), lineHeight: u(22), marginBottom: u(20) },
            ]}
          >
            {copy.doneTodayBody}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.doneTodayCta}
            onPress={onDismiss}
            style={[doneTodayStyles.cta, { borderRadius: u(12), paddingVertical: u(14) }]}
          >
            <Text style={[doneTodayStyles.ctaLabel, { fontSize: u(16) }]}>{copy.doneTodayCta}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const doneTodayStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 24,
    paddingTop: 4,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#190800',
    textAlign: 'center',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  body: {
    fontFamily: FIGMA_FONT.regular,
    color: '#64748B',
    textAlign: 'center',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  cta: {
    backgroundColor: '#FE5200',
    alignItems: 'center',
  },
  ctaLabel: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#FFFFFF',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
});

export function CoffeeStreakTabBar({
  u,
  activeTab,
  onTabChange,
}: ScaleProps & {
  activeTab: CoffeeStreakTab;
  onTabChange: (tab: CoffeeStreakTab) => void;
}) {
  const L = COFFEE_STREAK_LAYOUT;
  const tabs: CoffeeStreakTab[] = ['overview', 'history', 'guide'];

  return (
    <View
      style={{
        width: u(L.contentWidth),
        height: u(L.tabBarHeight),
        alignSelf: 'center',
        borderRadius: u(L.tabBarRadius),
        borderWidth: 1,
        borderColor: '#ebebeb',
        backgroundColor: '#ffffff',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: u(5),
        marginBottom: u(12),
      }}
    >
      {tabs.map((tab) => {
        const selected = activeTab === tab;
        return (
          <Pressable
            key={tab}
            onPress={() => onTabChange(tab)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={COFFEE_STREAK_COPY.tabs[tab]}
            style={{
              flex: 1,
              height: selected ? u(L.tabActiveHeight) : u(L.tabBarHeight - 10),
              borderRadius: u(L.tabBarRadius),
              backgroundColor: selected ? '#fe5200' : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
              ...(selected
                ? {
                  shadowColor: '#E9E9E9',
                  shadowOffset: { width: 15, height: 20 },
                  shadowOpacity: 0.62,
                  shadowRadius: 45,
                  elevation: 6,
                }
                : null),
            }}
          >
            <Text
              style={{
                fontFamily: selected ? FIGMA_FONT.semibold : FIGMA_FONT.regular,
                fontSize: u(14),
                lineHeight: u(20),
                color: selected ? '#ffffff' : '#070606',
                ...androidFont,
              }}
            >
              {COFFEE_STREAK_COPY.tabs[tab]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function StatColumn({
  u,
  value,
  label,
  icon,
  roundedLeft,
  roundedRight,
  flexFill,
}: ScaleProps & {
  value: number;
  label: string;
  icon?: React.ReactNode;
  roundedLeft?: boolean;
  roundedRight?: boolean;
  /** Split row evenly — keeps full card width with fewer columns. */
  flexFill?: boolean;
}) {
  const L = COFFEE_STREAK_LAYOUT;

  return (
    <View
      style={{
        ...(flexFill ? { flex: 1 } : { width: u(L.statColumnWidth) }),
        height: u(L.statColumnHeight),
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#ebebeb',
        borderTopLeftRadius: roundedLeft ? u(L.statsCardRadius) : 0,
        borderBottomLeftRadius: roundedLeft ? u(L.statsCardRadius) : 0,
        borderTopRightRadius: roundedRight ? u(L.statsCardRadius) : 0,
        borderBottomRightRadius: roundedRight ? u(L.statsCardRadius) : 0,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: u(8),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(6) }}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.statValueSize),
            lineHeight: u(33),
            color: '#191818',
            textTransform: 'capitalize',
            ...androidFont,
          }}
        >
          {value}
        </Text>
        {icon}
      </View>
      <Text
        style={{
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.statLabelSize),
          lineHeight: u(L.statLabelLineHeight),
          color: '#000000',
          marginTop: u(4),
          textAlign: 'center',
          ...androidFont,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function CoffeeStreakStatsRow({
  u,
  currentStreak,
  bestStreak,
}: ScaleProps & {
  currentStreak: number;
  bestStreak: number;
}) {
  const L = COFFEE_STREAK_LAYOUT;
  const Flame = COFFEE_STREAK_ICONS.flame;
  const Trophy = COFFEE_STREAK_ICONS.trophy;
  const copy = COFFEE_STREAK_COPY;

  return (
    <View
      style={{
        width: u(L.contentWidth),
        alignSelf: 'center',
        marginBottom: u(16),
        borderRadius: u(L.statsCardRadius),
        borderWidth: 1,
        borderColor: PEACH_BORDER,
        overflow: 'hidden',
        minHeight: u(L.statsCardHeight),
        justifyContent: 'center',
      }}
    >
      <LinearGradient
        colors={[...PEACH_GRADIENT]}
        start={{ x: 0.15, y: 0.5 }}
        end={{ x: 0.85, y: 0.5 }}
        style={[StyleSheet.absoluteFillObject]}
      />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'stretch',
          paddingHorizontal: u(L.statsRowPadX),
          paddingVertical: u(20),
        }}
      >
        <StatColumn
          u={u}
          value={currentStreak}
          label={copy.statCurrent}
          roundedLeft
          flexFill
          icon={<Flame width={u(18)} height={u(22)} />}
        />
        <StatColumn
          u={u}
          value={bestStreak}
          label={copy.statBest}
          roundedRight
          flexFill
          icon={<Trophy width={u(24)} height={u(24)} />}
        />
      </View>
    </View>
  );
}

function StreakDayNode({ u, day }: ScaleProps & { day: CoffeeStreakDay }) {
  const L = COFFEE_STREAK_LAYOUT;
  const DayCoffee = COFFEE_STREAK_ICONS.dayCoffee;
  const TodayRing = COFFEE_STREAK_ICONS.dayTodayRing;
  const Upcoming = COFFEE_STREAK_ICONS.dayUpcoming;
  const Gift = COFFEE_STREAK_ICONS.giftReward;

  if (day.status === 'today') {
    return (
      <View style={{ alignItems: 'center', width: u(L.todayCircleSize) }}>
        <View
          style={{
            width: u(L.todayCircleSize),
            height: u(L.todayCircleSize),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <TodayRing width={u(L.todayCircleSize)} height={u(L.todayCircleSize)} />
          <Text
            style={{
              position: 'absolute',
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.dayNumberSize),
              lineHeight: u(22),
              color: '#ffffff',
              ...androidFont,
            }}
          >
            {day.day}
          </Text>
        </View>
      </View>
    );
  }

  if (day.status === 'complete') {
    return (
      <View
        style={{
          width: u(L.dayCircleSize),
          height: u(L.dayCircleSize),
          borderRadius: u(L.dayCircleSize / 2),
          backgroundColor: '#fe5200',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <DayCoffee width={u(13)} height={u(19)} />
      </View>
    );
  }

  if (day.status === 'reward' || day.status === 'rewardReady') {
    const highlight = day.status === 'rewardReady';
    if (highlight) {
      return (
        <View style={{ alignItems: 'center', width: u(L.todayCircleSize) }}>
          <View
            style={{
              width: u(L.todayCircleSize),
              height: u(L.todayCircleSize),
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TodayRing width={u(L.todayCircleSize)} height={u(L.todayCircleSize)} />
            <View style={{ position: 'absolute' }}>
              <Gift width={u(L.dayCircleSize)} height={u(L.dayCircleSize)} />
            </View>
          </View>
        </View>
      );
    }
    return (
      <View
        style={{
          width: u(L.dayCircleSize),
          height: u(L.dayCircleSize),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Gift width={u(L.dayCircleSize)} height={u(L.dayCircleSize)} />
      </View>
    );
  }

  return (
    <View
      style={{
        width: u(L.dayCircleSize),
        height: u(L.dayCircleSize),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Upcoming width={u(L.dayCircleSize)} height={u(L.dayCircleSize)} />
      <Text
        style={{
          position: 'absolute',
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(L.dayNumberSize),
          lineHeight: u(22),
          color: '#c3c3c3',
          ...androidFont,
        }}
      >
        {day.day}
      </Text>
    </View>
  );
}

function LegendItem({
  u,
  label,
  color,
}: ScaleProps & { label: string; color: string }) {
  const L = COFFEE_STREAK_LAYOUT;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(6) }}>
      <View
        style={{
          width: u(L.legendDotSize),
          height: u(L.legendDotSize),
          borderRadius: u(L.legendDotSize / 2),
          backgroundColor: color,
        }}
      />
      <Text
        style={{
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(L.legendLabelSize),
          lineHeight: u(L.legendLabelLineHeight),
          color: '#000000',
          textTransform: label === 'Complete' ? 'uppercase' : 'capitalize',
          ...androidFont,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function CoffeeStreakJourneyCard({
  u,
  days,
  scansLeft,
}: ScaleProps & { days: readonly CoffeeStreakDay[]; scansLeft: number }) {
  const L = COFFEE_STREAK_LAYOUT;
  const copy = COFFEE_STREAK_COPY;

  return (
    <View
      style={{
        width: u(L.contentWidth),
        alignSelf: 'center',
        borderRadius: u(L.journeyCardRadius),
        borderWidth: 1,
        borderColor: PEACH_BORDER,
        overflow: 'hidden',
        minHeight: u(L.journeyCardHeight),
        paddingHorizontal: u(16),
        paddingTop: u(18),
        paddingBottom: u(16),
      }}
    >
      <LinearGradient
        colors={[...PEACH_GRADIENT]}
        start={{ x: 0.15, y: 0.5 }}
        end={{ x: 0.85, y: 0.5 }}
        style={[StyleSheet.absoluteFillObject, { borderRadius: u(L.journeyCardRadius) }]}
      />

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: u(14),
        }}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.journeyTitleSize),
            lineHeight: u(L.journeyTitleLineHeight),
            color: '#000000',
            textTransform: 'capitalize',
            ...androidFont,
          }}
        >
          {copy.journeyTitle}
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(L.journeySubtitleSize),
            lineHeight: u(L.journeySubtitleLineHeight),
            color: '#ff7f26',
            textTransform: 'capitalize',
            ...androidFont,
          }}
        >
          {copy.scansLeft(scansLeft)}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: u(14) }}
        contentContainerStyle={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          minWidth: u(L.contentWidth - 32),
          paddingHorizontal: u(4),
        }}
        accessibilityLabel="Streak journey progress by day"
      >
        {days.map((day) => (
          <StreakDayNode key={day.day} u={u} day={day} />
        ))}
      </ScrollView>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: u(16),
        }}
      >
        <LegendItem u={u} label={copy.legendComplete} color="#fe5200" />
        <LegendItem u={u} label={copy.legendToday} color="#f5b800" />
        <LegendItem u={u} label={copy.legendUpcoming} color="#c3c3c3" />
        <LegendItem u={u} label={copy.legendReward} color="#ff7f26" />
      </View>
    </View>
  );
}

function HistoryActivityIcon({
  u,
  type,
}: ScaleProps & { type: CoffeeStreakHistoryItem['type'] }) {
  const L = COFFEE_STREAK_LAYOUT;
  const iconSize = u(L.historyIconSize);

  if (type === 'invalid') {
    const InvalidCircle = COFFEE_STREAK_ICONS.historyInvalidCircle;
    const InvalidX = COFFEE_STREAK_ICONS.historyInvalidX;
    return (
      <View
        style={{ width: iconSize, height: iconSize, alignItems: 'center', justifyContent: 'center' }}
      >
        <InvalidCircle width={iconSize} height={iconSize} />
        <View style={{ position: 'absolute' }}>
          <InvalidX width={u(14)} height={u(14)} />
        </View>
      </View>
    );
  }

  if (type === 'claimed') {
    const Gift = COFFEE_STREAK_ICONS.giftReward;
    const SuccessCircle = COFFEE_STREAK_ICONS.historySuccessCircle;
    return (
      <View
        style={{ width: iconSize, height: iconSize, alignItems: 'center', justifyContent: 'center' }}
      >
        <SuccessCircle width={iconSize} height={iconSize} />
        <View style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center' }}>
          <Gift width={u(18)} height={u(18)} />
        </View>
      </View>
    );
  }

  const SuccessCircle = COFFEE_STREAK_ICONS.historySuccessCircle;
  const SuccessCoffee = COFFEE_STREAK_ICONS.historySuccessCoffee;
  return (
    <View
      style={{ width: iconSize, height: iconSize, alignItems: 'center', justifyContent: 'center' }}
    >
      <SuccessCircle width={iconSize} height={iconSize} />
      <View style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center' }}>
        <SuccessCoffee
          width={u(L.historyCoffeeIconWidth)}
          height={u(L.historyCoffeeIconHeight)}
        />
      </View>
    </View>
  );
}

function HistoryActivityRow({
  u,
  item,
}: ScaleProps & { item: CoffeeStreakHistoryItem }) {
  const L = COFFEE_STREAK_LAYOUT;
  const copy = COFFEE_STREAK_COPY;
  const isInvalid = item.type === 'invalid';
  const isClaimed = item.type === 'claimed';
  const subtitle = isInvalid
    ? copy.historyReceiptInvalid
    : item.dayLabel ?? '';
  const amountColor = isInvalid ? '#f53636' : isClaimed ? '#fe5200' : '#04c129';
  const subtitleColor = isInvalid ? '#f53636' : isClaimed ? '#fe5200' : '#2a2a2a';

  return (
    <View
      style={{
        width: u(L.historyItemWidth),
        minHeight: u(L.historyItemHeight),
        borderRadius: u(L.historyItemRadius),
        borderWidth: 1,
        borderColor: L.historyItemBorderColor,
        backgroundColor: '#ffffff',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: u(14),
        paddingVertical: u(12),
      }}
    >
      <HistoryActivityIcon u={u} type={item.type} />

      <View style={{ flex: 1, marginLeft: u(12), marginRight: u(8) }}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.historyDateSize),
            lineHeight: u(L.historyDateLineHeight),
            color: '#000e12',
            ...androidFont,
          }}
        >
          {item.date}
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.historySubtitleSize),
            lineHeight: u(L.historySubtitleLineHeight),
            color: subtitleColor,
            marginTop: u(4),
            ...androidFont,
          }}
        >
          {subtitle}
        </Text>
      </View>

      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.historyAmountSize),
          lineHeight: u(L.historyAmountLineHeight),
          color: amountColor,
          ...androidFont,
        }}
      >
        {item.amount}
      </Text>
    </View>
  );
}

export function CoffeeStreakHistoryCard({
  u,
  items,
  onViewAll,
  onEmptyCtaPress,
}: ScaleProps & {
  items: readonly CoffeeStreakHistoryItem[];
  onViewAll?: () => void;
  onEmptyCtaPress?: () => void;
}) {
  const L = COFFEE_STREAK_LAYOUT;
  const copy = COFFEE_STREAK_COPY;
  const isEmpty = items.length === 0;
  const EmptyIcon = COFFEE_STREAK_ICONS.historyInvalidCircle;

  return (
    <View
      style={{
        width: u(L.contentWidth),
        alignSelf: 'center',
        borderRadius: u(L.historyCardRadius),
        borderWidth: 1,
        borderColor: PEACH_BORDER,
        overflow: 'hidden',
        minHeight: u(L.historyCardMinHeight),
        paddingHorizontal: u(15),
        paddingTop: u(18),
        paddingBottom: u(16),
      }}
    >
      <LinearGradient
        colors={[...PEACH_GRADIENT]}
        start={{ x: 0.2, y: 0.5 }}
        end={{ x: 0.8, y: 0.5 }}
        style={[StyleSheet.absoluteFillObject, { borderRadius: u(L.historyCardRadius) }]}
      />

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: u(14),
        }}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.historyHeaderTitleSize),
            lineHeight: u(L.historyHeaderTitleLineHeight),
            color: '#000000',
            textTransform: 'capitalize',
            ...androidFont,
          }}
        >
          {copy.historyTitle}
        </Text>
        {!isEmpty && onViewAll ? (
          <Pressable
            onPress={onViewAll}
            accessibilityRole="button"
            accessibilityLabel="View all activity"
            hitSlop={8}
          >
            <Text
              style={{
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(L.historyViewAllSize),
                lineHeight: u(L.historyViewAllLineHeight),
                color: '#ff7f26',
                textTransform: 'capitalize',
                ...androidFont,
              }}
            >
              {copy.historyViewAll}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {isEmpty ? (
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: u(20),
            paddingHorizontal: u(8),
          }}
        >
          <View
            style={{
              width: u(L.emptyIconSize),
              height: u(L.emptyIconSize),
              borderRadius: u(L.emptyIconSize / 2),
              backgroundColor: 'rgba(254, 82, 0, 0.10)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: u(12),
            }}
          >
            <EmptyIcon
              width={u(L.emptyIconSize * 0.55)}
              height={u(L.emptyIconSize * 0.55)}
            />
          </View>
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.emptyTitleSize),
              lineHeight: u(L.emptyTitleLineHeight),
              color: '#190800',
              textAlign: 'center',
              textTransform: 'capitalize',
              ...androidFont,
            }}
          >
            {copy.historyEmptyTitle}
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.emptyBodySize),
              lineHeight: u(L.emptyBodyLineHeight),
              color: '#190800',
              opacity: 0.7,
              textAlign: 'center',
              marginTop: u(6),
              ...androidFont,
            }}
          >
            {copy.historyEmptyBody}
          </Text>
          {onEmptyCtaPress ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.historyEmptyCta}
              onPress={onEmptyCtaPress}
              style={({ pressed }) => ({
                marginTop: u(14),
                paddingHorizontal: u(20),
                paddingVertical: u(10),
                borderRadius: u(10),
                backgroundColor: '#fe5200',
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: FIGMA_FONT.semibold,
                  fontSize: u(14),
                  color: '#ffffff',
                  textTransform: 'capitalize',
                  ...androidFont,
                }}
              >
                {copy.historyEmptyCta}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={{ gap: u(L.historyItemGap), alignItems: 'center' }}>
          {items.map((item) => (
            <HistoryActivityRow key={item.id} u={u} item={item} />
          ))}
        </View>
      )}
    </View>
  );
}

/* ─────────────────────────────────────────────────────────────
   REWARD READY CARD
   Renders the peach-gradient claim card shown when the cycle is
   complete. Mirrors the Figma chrome (border, radius, gradient
   direction) and surfaces the reward code if the API returned
   one. The CTA defaults to a dismiss action; the scanner
   continues to be disabled by the parent so users claim first.
   ───────────────────────────────────────────────────────────── */

export function CoffeeStreakRewardReadyCard({
  u,
  rewardCode,
  onClaimPress,
}: ScaleProps & {
  rewardCode?: string | null;
  onClaimPress: () => void;
}) {
  const L = COFFEE_STREAK_LAYOUT;
  const copy = COFFEE_STREAK_COPY;
  const Gift = COFFEE_STREAK_ICONS.giftReward;

  const ctaLabel = rewardCode ? copy.rewardCta : copy.rewardCtaQrless;

  return (
    <View
      style={{
        width: u(L.contentWidth),
        alignSelf: 'center',
        borderRadius: u(L.rewardCardRadius),
        borderWidth: 1,
        borderColor: PEACH_BORDER,
        overflow: 'hidden',
        minHeight: u(L.rewardCardMinHeight),
        marginTop: u(16),
      }}
    >
      <LinearGradient
        colors={[...PEACH_GRADIENT]}
        start={{ x: 0.15, y: 0.5 }}
        end={{ x: 0.85, y: 0.5 }}
        style={[
          StyleSheet.absoluteFillObject,
          { borderRadius: u(L.rewardCardRadius) },
        ]}
      />
      <View
        style={{
          paddingHorizontal: u(20),
          paddingTop: u(20),
          paddingBottom: u(20),
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: u(L.rewardIconSize),
            height: u(L.rewardIconSize),
            borderRadius: u(L.rewardIconSize / 2),
            backgroundColor: 'rgba(254, 82, 0, 0.12)',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: u(12),
          }}
        >
          <Gift width={u(L.rewardIconSize * 0.55)} height={u(L.rewardIconSize * 0.55)} />
        </View>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.rewardTitleSize),
            lineHeight: u(L.rewardTitleLineHeight),
            color: '#190800',
            textAlign: 'center',
            textTransform: 'capitalize',
            ...androidFont,
          }}
        >
          {copy.rewardTitle}
        </Text>
        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.rewardBodySize),
            lineHeight: u(L.rewardBodyLineHeight),
            color: '#190800',
            opacity: 0.7,
            textAlign: 'center',
            marginTop: u(6),
            ...androidFont,
          }}
        >
          {copy.rewardBody}
        </Text>

        {rewardCode ? (
          <>
            <View
              style={{
                marginTop: u(14),
                paddingHorizontal: u(12),
                paddingVertical: u(12),
                borderRadius: u(10),
                backgroundColor: '#ffffff',
                borderWidth: 1,
                borderColor: 'rgba(254, 82, 0, 0.25)',
                alignItems: 'center',
                width: '100%',
              }}
            >
              <Barcode
                value={rewardCode}
                format="CODE128"
                singleBarWidth={2}
                maxWidth={u(300)}
                height={u(56)}
              />
            </View>
            <View
              style={{
                marginTop: u(10),
                paddingHorizontal: u(16),
                paddingVertical: u(10),
                borderRadius: u(10),
                backgroundColor: '#ffffff',
                borderWidth: 1,
                borderColor: 'rgba(254, 82, 0, 0.25)',
                borderStyle: 'dashed',
                width: '100%',
              }}
            >
              <Text
                style={{
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(11),
                  lineHeight: u(14),
                  color: '#7a4a3a',
                  textAlign: 'center',
                  textTransform: 'uppercase',
                  letterSpacing: 0.6,
                  ...androidFont,
                }}
              >
                {copy.rewardCodeLabel}
              </Text>
              <Text
                style={{
                  fontFamily: FIGMA_FONT.semibold,
                  fontSize: u(L.rewardCodeSize),
                  lineHeight: u(L.rewardCodeLineHeight),
                  color: '#190800',
                  textAlign: 'center',
                  marginTop: u(4),
                  letterSpacing: 1.2,
                  ...androidFont,
                }}
                accessibilityLabel={`Reward code ${rewardCode}`}
                selectable
              >
                {rewardCode}
              </Text>
            </View>
          </>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={ctaLabel}
          onPress={onClaimPress}
          style={({ pressed }) => ({
            marginTop: u(16),
            minWidth: u(160),
            height: u(L.rewardCtaHeight),
            paddingHorizontal: u(24),
            borderRadius: u(12),
            backgroundColor: '#fe5200',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(14),
              color: '#ffffff',
              textTransform: 'capitalize',
              ...androidFont,
            }}
          >
            {ctaLabel}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
