import React, { useCallback } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  OPENING_HOURS_CARD_SHADOW,
  OPENING_HOURS_MODAL_COPY,
  OPENING_HOURS_MODAL_ICONS,
  OPENING_HOURS_MODAL_LAYOUT,
  OPENING_HOURS_SCHEDULE,
  type OpeningHoursDay,
} from './openingHoursModalAssets';

type ScaleProps = { u: (n: number) => number; sx: number };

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
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTextCol: {
    flex: 1,
  },
  cardInner: {
    width: '100%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCard: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  todayBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

type OpeningHoursModalProps = ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  onClose: () => void;
  schedule?: OpeningHoursDay[];
  openStatus?: string;
};

function OpeningHoursDayCard({
  u,
  item,
}: ScaleProps & { item: OpeningHoursDay }) {
  const L = OPENING_HOURS_MODAL_LAYOUT;
  const isToday = Boolean(item.isToday);
  const useCompactHours = item.hours.length > 10;

  const cardContent = (
    <View
      style={[
        styles.cardInner,
        {
          paddingTop: isToday ? u(L.todayBadgeHeight + 4) : u(L.regularCardPadY),
          paddingBottom: isToday ? u(8) : u(L.regularCardPadY),
          paddingHorizontal: u(6),
        },
      ]}
    >
      {isToday ? (
        <View
          style={[
            styles.todayBadge,
            {
              position: 'absolute',
              top: -1,
              alignSelf: 'center',
              width: u(L.todayBadgeWidth),
              height: u(L.todayBadgeHeight),
              borderTopLeftRadius: 0,
              borderTopRightRadius: 0,
              borderBottomLeftRadius: u(L.todayBadgeRadius),
              borderBottomRightRadius: u(L.todayBadgeRadius),
              backgroundColor: L.todayBadgeColor,
              zIndex: 10,
            },
          ]}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(12),
              lineHeight: u(14),
              color: '#ffffff',
              textTransform: 'uppercase',
              letterSpacing: u(0.5),
            }}
          >
            {OPENING_HOURS_MODAL_COPY.todayLabel}
          </Text>
        </View>
      ) : null}

      <Text
        style={{
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(L.dayNameSize),
          lineHeight: u(L.dayNameLineHeight),
          color: L.dayNameColor,
          textAlign: 'center',
        }}
      >
        {item.day}
      </Text>

      <Text
        style={{
          marginTop: u(L.dayToHoursGap),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(useCompactHours ? L.hoursSizeCompact : L.hoursSize),
          lineHeight: u(L.hoursLineHeight),
          color: L.hoursColor,
          textAlign: 'center',
          width: '100%',
        }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
      >
        {item.hours}
      </Text>
    </View>
  );

  const cardStyle = [
    styles.dayCard,
    OPENING_HOURS_CARD_SHADOW,
    {
      width: u(L.cardWidth),
      height: u(L.cardHeight),
      borderRadius: u(L.cardRadius),
      borderWidth: 1,
      borderColor: isToday ? L.todayBorderColor : L.cardBorderColor,
      overflow: 'visible' as const,
    },
  ];

  if (isToday) {
    return (
      <View style={cardStyle}>
        <LinearGradient
          colors={[L.todayGradientFrom, L.todayGradientTo]}
          style={{
            position: 'absolute',
            top: 1,
            left: 1,
            right: 1,
            bottom: 1,
            borderRadius: u(L.cardRadius) - 1,
          }}
        >
          {cardContent}
        </LinearGradient>
      </View>
    );
  }

  return <View style={[...cardStyle, { backgroundColor: '#ffffff' }]}>{cardContent}</View>;
}

function OpeningHoursHeader({
  u,
  openStatus,
}: ScaleProps & { openStatus: string }) {
  const L = OPENING_HOURS_MODAL_LAYOUT;
  const copy = OPENING_HOURS_MODAL_COPY;
  const Clock = OPENING_HOURS_MODAL_ICONS.clock;
  const todayEntry = OPENING_HOURS_SCHEDULE.find((d) => d.isToday);
  const todayName = todayEntry?.day ?? 'Wednesday';

  return (
    <View
      style={[
        styles.headerRow,
        {
          marginTop: u(L.headerMarginTop),
          paddingHorizontal: u(L.contentPadX),
          gap: u(L.headerTextGap),
        },
      ]}
    >
      <Clock width={u(L.headerIconSize)} height={u(L.headerIconSize)} />

      <View style={styles.headerTextCol}>
        <Text
          numberOfLines={1}
          style={{
            lineHeight: u(L.statusLineHeight),
          }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.statusSize),
              color: L.statusColor,
              textTransform: 'uppercase',
            }}
          >
            {copy.todayLabel}
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.statusSize),
              color: L.statusDotColor,
            }}
          >
            {' • '}
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.statusSize),
              color: L.statusColor,
              textTransform: 'uppercase',
            }}
          >
            {todayName}
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.openStatusSize),
              color: L.openStatusColor,
              textTransform: 'capitalize',
            }}
          >
            {`   ${openStatus}`}
          </Text>
        </Text>

        <Text
          style={{
            marginTop: u(L.titleMarginTop),
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.titleSize),
            lineHeight: u(L.titleLineHeight),
            color: L.titleColor,
            textTransform: 'capitalize',
          }}
        >
          {copy.title}
        </Text>
      </View>
    </View>
  );
}

export function OpeningHoursModal({
  u,
  sx,
  screenWidth,
  bottomInset,
  visible,
  onClose,
  schedule = OPENING_HOURS_SCHEDULE,
  openStatus = OPENING_HOURS_MODAL_COPY.openStatus,
}: OpeningHoursModalProps) {
  const L = OPENING_HOURS_MODAL_LAYOUT;
  const sheetWidth = u(L.sheetWidth);
  const sheetLeft = (screenWidth - sheetWidth) / 2;

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const rows: OpeningHoursDay[][] = [];
  for (let i = 0; i < schedule.length; i += 2) {
    rows.push(schedule.slice(i, i + 2));
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={handleClose}
        accessibilityLabel="Close opening hours"
      >
        <View style={styles.sheetHost}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View
              style={{
                position: 'absolute',
                left: sheetLeft,
                bottom: u(L.sheetBottom),
                width: sheetWidth,
              }}
            >
              <View
                style={[
                  styles.sheet,
                  {
                    borderTopLeftRadius: u(L.sheetRadius),
                    borderTopRightRadius: u(L.sheetRadius),
                    paddingBottom: bottomInset > 0 ? bottomInset : u(12),
                  },
                ]}
              >
                <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
                  <AuthCardBackground screenW={sheetWidth} sx={sx} />
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: u(L.gridPaddingBottom) }}
                >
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

                  <OpeningHoursHeader u={u} sx={sx} openStatus={openStatus} />

                  <View
                    style={{
                      marginTop: u(L.gridMarginTop),
                      paddingHorizontal: u(L.contentPadX),
                      gap: u(L.cardGapY),
                    }}
                  >
                    {rows.map((row, rowIndex) => (
                      <View
                        key={`row-${rowIndex}`}
                        style={[styles.gridRow, { gap: u(L.cardGapX) }]}
                      >
                        {row.map((item) => (
                          <OpeningHoursDayCard
                            key={item.day}
                            u={u}
                            sx={sx}
                            item={item}
                          />
                        ))}
                        {row.length === 1 ? (
                          <View style={{ width: u(L.cardWidth) }} />
                        ) : null}
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}
