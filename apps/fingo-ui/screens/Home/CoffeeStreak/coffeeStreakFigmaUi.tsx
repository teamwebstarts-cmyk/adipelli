import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';
import {
  SCAN_RECEIPT_BANNER_ICONS,
  SCAN_RECEIPT_BANNER_IMAGES,
} from '@/components/scan-receipt-banner/scanReceiptBannerAssets';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  COFFEE_STREAK_COPY,
  COFFEE_STREAK_ICONS,
  COFFEE_STREAK_IMAGES,
  COFFEE_STREAK_LAYOUT,
  type CoffeeStreakDay,
  type CoffeeStreakTab,
} from './coffeeStreakScreenAssets';

type ScaleProps = { u: (n: number) => number };

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

const PEACH_GRADIENT = ['#ffffff', 'rgba(255, 229, 217, 0.6)'] as const;
const PEACH_BORDER = 'rgba(255, 206, 183, 0.6)';

function CoffeeStreakScanButton({
  u,
  onPress,
}: ScaleProps & { onPress?: () => void }) {
  const L = COFFEE_STREAK_LAYOUT;
  const ScanIcon = SCAN_RECEIPT_BANNER_ICONS.scanReceipt;

  return (
    <View style={{ alignItems: 'center', marginTop: u(16) }}>
      <View
        style={{
          width: u(L.scanButtonWidth),
          height: u(14),
          backgroundColor: '#15110f',
          opacity: 0.12,
          borderRadius: u(12),
          marginBottom: u(-8),
        }}
      />
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Scan receipt"
        style={{
          width: u(L.scanButtonWidth),
          height: u(L.scanButtonHeight),
          borderRadius: u(L.scanButtonRadius),
          backgroundColor: '#fe5200',
          overflow: 'hidden',
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: u(20),
          paddingRight: u(54),
        }}
      >
        <ScanIcon width={u(32)} height={u(28)} />
        <Text
          style={{
            marginLeft: u(10),
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(16),
            lineHeight: u(23),
            color: '#ffffff',
            textTransform: 'uppercase',
            ...androidFont,
          }}
        >
          Scan Receipt
        </Text>
        <View
          style={{
            width: 1,
            height: u(18),
            backgroundColor: 'rgba(255,255,255,0.85)',
            marginLeft: u(12),
          }}
        />
        <View
          style={{
            marginLeft: u(14),
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#ffffff',
            borderRadius: u(100),
            height: u(22),
            paddingHorizontal: u(8),
            gap: u(4),
          }}
        >
          <Image
            source={SCAN_RECEIPT_BANNER_IMAGES.coinSmall}
            style={{ width: u(13), height: u(14) }}
            resizeMode="contain"
          />
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(12),
              lineHeight: u(14),
              color: '#a13a09',
              textTransform: 'capitalize',
              ...androidFont,
            }}
          >
            +Coins
          </Text>
        </View>
        <Image
          source={SCAN_RECEIPT_BANNER_IMAGES.foxTailMasked}
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: u(48),
          }}
          resizeMode="cover"
          accessibilityLabel="Fox mascot tail"
        />
      </Pressable>
    </View>
  );
}

export function CoffeeStreakHeroCard({
  u,
  storeName,
  onScanPress,
}: ScaleProps & { storeName: string; onScanPress?: () => void }) {
  const L = COFFEE_STREAK_LAYOUT;
  const copy = COFFEE_STREAK_COPY;
  const StorePin = COFFEE_STREAK_ICONS.storePin;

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
          minHeight: u(L.heroCardHeight),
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

        <Image
          source={COFFEE_STREAK_IMAGES.heroSplash}
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            width: u(190),
            height: u(112),
          }}
          resizeMode="cover"
          accessibilityLabel=""
        />
        <Image
          source={COFFEE_STREAK_IMAGES.heroCoffee}
          style={{
            position: 'absolute',
            right: u(L.heroCoffeeRight),
            top: u(L.heroCoffeeTop),
            width: u(L.heroCoffeeWidth),
            height: u(L.heroCoffeeHeight),
          }}
          resizeMode="contain"
          accessibilityLabel="Coffee cup"
        />

        <View style={{ paddingHorizontal: u(22), paddingTop: u(30), paddingBottom: u(18) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(L.storeRowGap) }}>
            <StorePin width={u(16)} height={u(16)} />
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
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.headlineSize),
              lineHeight: u(L.headlineLineHeight),
              color: '#190800',
              textTransform: 'capitalize',
              marginTop: u(8),
              ...androidFont,
            }}
          >
            {copy.headline}
          </Text>

          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.bodySize),
              lineHeight: u(L.bodyLineHeight),
              color: '#190800',
              marginTop: u(8),
              maxWidth: u(220),
              ...androidFont,
            }}
          >
            {copy.body}
          </Text>

          <CoffeeStreakScanButton u={u} onPress={onScanPress} />
        </View>
      </View>
    </ProductCardShadowShell>
  );
}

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
}: ScaleProps & {
  value: number;
  label: string;
  icon?: React.ReactNode;
  roundedLeft?: boolean;
  roundedRight?: boolean;
}) {
  const L = COFFEE_STREAK_LAYOUT;

  return (
    <View
      style={{
        width: u(L.statColumnWidth),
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
  guideRewards,
}: ScaleProps & {
  currentStreak: number;
  bestStreak: number;
  guideRewards: number;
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
          justifyContent: 'center',
          alignItems: 'center',
          paddingVertical: u(20),
        }}
      >
        <StatColumn
          u={u}
          value={currentStreak}
          label={copy.statCurrent}
          roundedLeft
          icon={<Flame width={u(18)} height={u(22)} />}
        />
        <StatColumn
          u={u}
          value={bestStreak}
          label={copy.statBest}
          icon={<Trophy width={u(18)} height={u(22)} />}
        />
        <StatColumn
          u={u}
          value={guideRewards}
          label={copy.statGuide}
          roundedRight
        />
      </View>
    </View>
  );
}

function StreakDayNode({ u, day }: ScaleProps & { day: CoffeeStreakDay }) {
  const L = COFFEE_STREAK_LAYOUT;
  const Complete = COFFEE_STREAK_ICONS.dayComplete;
  const TodayRing = COFFEE_STREAK_ICONS.dayTodayRing;
  const Upcoming = COFFEE_STREAK_ICONS.dayUpcoming;
  const Gift = COFFEE_STREAK_ICONS.giftReward;

  if (day.status === 'today') {
    return (
      <View style={{ alignItems: 'center', width: u(L.todayCircleSize) }}>
        <View style={{ width: u(L.todayCircleSize), height: u(L.todayCircleSize), alignItems: 'center', justifyContent: 'center' }}>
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
      <View style={{ width: u(L.dayCircleSize), height: u(L.dayCircleSize), alignItems: 'center', justifyContent: 'center' }}>
        <Complete width={u(L.dayCircleSize)} height={u(L.dayCircleSize)} />
      </View>
    );
  }

  if (day.status === 'reward') {
    return (
      <View style={{ width: u(L.dayCircleSize), height: u(L.dayCircleSize), alignItems: 'center', justifyContent: 'center' }}>
        <Gift width={u(L.dayCircleSize)} height={u(L.dayCircleSize)} />
      </View>
    );
  }

  return (
    <View style={{ width: u(L.dayCircleSize), height: u(L.dayCircleSize), alignItems: 'center', justifyContent: 'center' }}>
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

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: u(14) }}>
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

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: u(4),
          marginBottom: u(14),
        }}
      >
        {days.map((day) => (
          <StreakDayNode key={day.day} u={u} day={day} />
        ))}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: u(8) }}>
        <LegendItem u={u} label={copy.legendComplete} color="#fe5200" />
        <LegendItem u={u} label={copy.legendToday} color="#f5b800" />
        <LegendItem u={u} label={copy.legendUpcoming} color="#c3c3c3" />
      </View>
    </View>
  );
}
