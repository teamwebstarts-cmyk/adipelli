import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  ROUTE_MODE_CARD_SHADOW,
  ROUTE_OVERVIEW_MODAL_COPY,
  ROUTE_OVERVIEW_MODAL_ICONS,
  ROUTE_OVERVIEW_MODAL_LAYOUT,
  ROUTE_STATS_CARD_SHADOW,
  type RouteTravelMode,
} from './routeOverviewModalAssets';

type ScaleProps = { u: (n: number) => number; sx: number };

type RouteStatsRowProps = ScaleProps & {
  timeLabel: string;
  distanceLabel: string;
  timeValue: string;
  distanceValue: string;
  width?: number;
  accentColor?: string;
};

export function RouteStatsRow({
  u,
  timeLabel,
  distanceLabel,
  timeValue,
  distanceValue,
  width,
  accentColor,
}: RouteStatsRowProps) {
  const L = ROUTE_OVERVIEW_MODAL_LAYOUT;
  const ClockIcon = ROUTE_OVERVIEW_MODAL_ICONS.clock;
  const DistanceIcon = ROUTE_OVERVIEW_MODAL_ICONS.distance;
  const statsWidth = width ?? L.statsWidth;

  return (
    <View
      style={[
        styles.statsCard,
        ROUTE_STATS_CARD_SHADOW,
        {
          width: u(statsWidth),
          height: u(L.statsHeight),
          borderRadius: u(L.statsRadius),
          borderColor: L.statsBorder,
        },
      ]}
    >
      <View style={[styles.statsHalf, { paddingLeft: u(16) }]}>
        <View
          style={[
            styles.statsIconBox,
            {
              width: u(L.statsIconSize),
              height: u(L.statsIconSize),
              borderRadius: u(L.statsIconRadius),
              borderColor: L.statsIconBorder,
            },
          ]}
        >
          <ClockIcon width={u(28)} height={u(28)} />
        </View>
        <View style={{ marginLeft: u(12), flex: 1 }}>
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.statsLabelSize),
              color: L.statsTextColor,
              textTransform: 'capitalize',
            }}
          >
            {timeLabel}
          </Text>
          <Text
            style={{
              marginTop: u(2),
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.statsValueSize),
              color: accentColor ?? L.statsTextColor,
              textTransform: 'capitalize',
            }}
          >
            {timeValue}
          </Text>
        </View>
      </View>

      <View style={[styles.statsDivider, { height: u(L.statsHeight - 2) }]} />

      <View style={[styles.statsHalf, { paddingLeft: u(16) }]}>
        <View
          style={[
            styles.statsIconBox,
            {
              width: u(L.statsIconSize),
              height: u(L.statsIconSize),
              borderRadius: u(L.statsIconRadius),
              borderColor: L.statsIconBorder,
            },
          ]}
        >
          <DistanceIcon width={u(L.statsIconSize - 2)} height={u(L.statsIconSize - 2)} />
        </View>
        <View style={{ marginLeft: u(12), flex: 1 }}>
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.statsLabelSize),
              color: L.statsTextColor,
              textTransform: 'capitalize',
            }}
          >
            {distanceLabel}
          </Text>
          <Text
            style={{
              marginTop: u(2),
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.statsValueSize),
              color: L.statsTextColor,
              textTransform: 'capitalize',
            }}
          >
            {distanceValue}
          </Text>
        </View>
      </View>
    </View>
  );
}

function TravelModeCard({
  u,
  mode,
  active,
  label,
  duration,
  onPress,
}: ScaleProps & {
  mode: RouteTravelMode;
  active: boolean;
  label: string;
  duration: string;
  onPress: () => void;
}) {
  const L = ROUTE_OVERVIEW_MODAL_LAYOUT;
  const Icon =
    mode === 'vehicle'
      ? ROUTE_OVERVIEW_MODAL_ICONS.vehicle
      : ROUTE_OVERVIEW_MODAL_ICONS.walking;
  const accent = active ? L.modeActiveColor : L.modeInactiveColor;

  const cardBody = (
    <>
      <Icon
        width={u(L.modeIconWidth)}
        height={u(L.modeIconHeight)}
        style={{ marginTop: u(18) }}
      />
      <Text
        style={{
          marginTop: u(12),
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(L.modeLabelSize),
          color: accent,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          marginTop: u(4),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.modeDurationSize),
          color: accent,
          textAlign: 'center',
        }}
      >
        {duration}
      </Text>
    </>
  );

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${duration}`}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        {
          width: u(L.modeCardWidth),
          height: u(L.modeCardHeight),
          borderRadius: u(L.modeCardRadius),
          borderWidth: 1,
          borderColor: active ? L.modeCardActiveBorder : L.modeCardInactiveBorder,
          alignItems: 'center',
          opacity: pressed ? 0.92 : 1,
          overflow: 'hidden',
        },
        ROUTE_MODE_CARD_SHADOW,
      ]}
    >
      {active ? (
        <LinearGradient
          colors={[L.modeCardActiveGradientFrom, L.modeCardActiveGradientTo]}
          style={StyleSheet.absoluteFillObject}
        />
      ) : (
        <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]} />
      )}
      {cardBody}
    </Pressable>
  );
}

type RouteOverviewModalProps = ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  onClose: () => void;
  onStartNavigation: (mode: RouteTravelMode) => void;
  loading?: boolean;
  timeValue?: string;
  distanceValue?: string;
  vehicleDuration?: string;
  walkingDuration?: string;
};

export function RouteOverviewModal({
  u,
  sx,
  screenWidth,
  bottomInset,
  visible,
  onClose,
  onStartNavigation,
  loading = false,
  timeValue,
  distanceValue,
  vehicleDuration,
  walkingDuration,
}: RouteOverviewModalProps) {
  const L = ROUTE_OVERVIEW_MODAL_LAYOUT;
  const copy = ROUTE_OVERVIEW_MODAL_COPY;
  const sheetWidth = u(L.sheetWidth);
  const sheetLeft = (screenWidth - sheetWidth) / 2;
  const [travelMode, setTravelMode] = useState<RouteTravelMode>('vehicle');

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleStart = useCallback(() => {
    onStartNavigation(travelMode);
  }, [onStartNavigation, travelMode]);

  const activeTimeValue =
    travelMode === 'walking'
      ? walkingDuration ?? timeValue ?? copy.totalTime
      : vehicleDuration ?? timeValue ?? copy.totalTime;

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
        accessibilityLabel="Close route overview"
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
                    height: u(L.sheetHeight),
                    borderRadius: u(L.sheetRadius),
                    borderColor: L.sheetBorder,
                    paddingBottom: bottomInset > 0 ? bottomInset : u(16),
                  },
                ]}
              >
                <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
                  <AuthCardBackground screenW={sheetWidth} sx={sx} />
                </View>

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

                <Text
                  style={{
                    marginTop: u(14),
                    alignSelf: 'center',
                    fontFamily: FIGMA_FONT.semibold,
                    fontSize: u(L.titleSize),
                    lineHeight: u(L.titleLineHeight),
                    color: L.titleColor,
                    textTransform: 'capitalize',
                    textAlign: 'center',
                  }}
                >
                  {copy.title}
                </Text>

                <Text
                  style={{
                    marginTop: u(L.subtitleMarginTop),
                    alignSelf: 'center',
                    fontFamily: FIGMA_FONT.regular,
                    fontSize: u(L.subtitleSize),
                    color: L.subtitleColor,
                    textTransform: 'capitalize',
                    textAlign: 'center',
                  }}
                >
                  {copy.subtitle}
                </Text>

                <View
                  style={[
                    styles.modeRow,
                    {
                      marginTop: u(L.modeCardsMarginTop),
                      paddingHorizontal: u(L.contentPadX),
                      gap: u(L.modeCardGap),
                    },
                  ]}
                >
                  <TravelModeCard
                    u={u}
                    sx={sx}
                    mode="vehicle"
                    active={travelMode === 'vehicle'}
                    label={copy.vehicleLabel}
                    duration={vehicleDuration ?? copy.vehicleDuration}
                    onPress={() => setTravelMode('vehicle')}
                  />
                  <TravelModeCard
                    u={u}
                    sx={sx}
                    mode="walking"
                    active={travelMode === 'walking'}
                    label={copy.walkingLabel}
                    duration={walkingDuration ?? copy.walkingDuration}
                    onPress={() => setTravelMode('walking')}
                  />
                </View>

                <View
                  style={{
                    marginTop: u(L.statsMarginTop),
                    alignSelf: 'center',
                    minHeight: u(L.statsHeight),
                    justifyContent: 'center',
                  }}
                >
                  {loading ? (
                    <ActivityIndicator color="#fe5200" />
                  ) : (
                    <RouteStatsRow
                      u={u}
                      sx={sx}
                      timeLabel={copy.timeLabel}
                      distanceLabel={copy.distanceLabel}
                      timeValue={activeTimeValue}
                      distanceValue={distanceValue ?? copy.totalDistance}
                    />
                  )}
                </View>

                <Pressable
                  onPress={handleStart}
                  disabled={loading}
                  accessibilityRole="button"
                  accessibilityLabel={copy.startNavigation}
                  accessibilityState={{ disabled: loading }}
                  style={({ pressed }) => [
                    styles.cta,
                    {
                      marginTop: u(L.ctaMarginTop),
                      width: u(L.ctaWidth),
                      height: u(L.ctaHeight),
                      borderRadius: u(L.ctaRadius),
                      backgroundColor: L.ctaColor,
                      opacity: loading ? 0.55 : pressed ? 0.92 : 1,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontFamily: FIGMA_FONT.semibold,
                      fontSize: u(16),
                      lineHeight: u(23),
                      color: '#ffffff',
                      textTransform: 'uppercase',
                      letterSpacing: u(1),
                    }}
                  >
                    {copy.startNavigation}
                  </Text>
                </Pressable>
              </View>
            </View>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheetHost: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
  },
  modeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fefefe',
    borderWidth: 1,
  },
  statsHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statsIconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
  },
  statsDivider: {
    width: 1,
    backgroundColor: '#e4e4e4',
  },
  cta: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
