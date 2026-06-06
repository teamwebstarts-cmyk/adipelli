import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import { HOME_CARD_SHADOW } from './homeFigmaUi';
import {
  VIEW_ON_MAP_CARD,
  VIEW_ON_MAP_DEFAULT_ADDRESS,
  VIEW_ON_MAP_ICONS,
  VIEW_ON_MAP_LOCATION_PILL,
} from './viewOnMapScreenAssets';

type ScaleProps = { u: (n: number) => number };

export function ViewOnMapLocationPill({
  u,
  address = VIEW_ON_MAP_DEFAULT_ADDRESS,
  onPress,
}: ScaleProps & {
  address?: string;
  onPress?: () => void;
}) {
  const LocationPin = VIEW_ON_MAP_ICONS.locationPin;
  const pill = VIEW_ON_MAP_LOCATION_PILL;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Change location, ${address}`}
      style={[
        styles.locationPill,
        {
          width: u(pill.width),
          height: u(pill.height),
          borderRadius: u(pill.radius),
        },
      ]}
    >
      <LocationPin
        width={u(pill.iconWidth)}
        height={u(pill.iconHeight)}
        style={{ marginLeft: u(pill.iconLeft) }}
      />
      <Text
        numberOfLines={1}
        ellipsizeMode="clip"
        style={{
          flex: 1,
          marginLeft: u(pill.textLeft - pill.iconLeft - pill.iconWidth),
          marginRight: u(12),
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(pill.textSize),
          lineHeight: u(pill.textSize * pill.lineHeight),
          color: pill.textColor,
        }}
      >
        {address}
      </Text>
    </Pressable>
  );
}

export function ViewOnMapStoreCard({
  u,
  name,
  image,
  rating = '4.8',
  distance = '0.3 mi',
  status = 'Closed',
  promo = 'Free Coffee',
  price = '2.00',
  onViewFuelPrices,
  onPress,
}: ScaleProps & {
  name: string;
  image: ImageSourcePropType;
  rating?: string;
  distance?: string;
  status?: string;
  promo?: string;
  price?: string;
  onViewFuelPrices?: () => void;
  onPress?: () => void;
}) {
  const c = VIEW_ON_MAP_CARD;
  const Star = VIEW_ON_MAP_ICONS.star;
  const Pin = VIEW_ON_MAP_ICONS.distancePin;
  const Dot = VIEW_ON_MAP_ICONS.dotSeparator;
  const ClosedDot = VIEW_ON_MAP_ICONS.closedDot;
  const Coffee = VIEW_ON_MAP_ICONS.coffee;
  const Dollar = VIEW_ON_MAP_ICONS.dollar;
  const Chevron = VIEW_ON_MAP_ICONS.chevronLink;

  const [whole, cents = '00'] = price.split('.');

  const cardBody = (
    <View
      style={[
        styles.card,
        HOME_CARD_SHADOW,
        {
          width: u(c.width),
          height: u(c.height),
          borderRadius: u(c.radius),
          backgroundColor: c.bg,
          borderColor: c.borderColor,
        },
      ]}
    >
      <Image
        source={image}
        style={{
          position: 'absolute',
          left: u(c.imageLeft),
          top: u(c.imageTop),
          width: u(c.imageSize),
          height: u(c.imageSize),
          borderRadius: u(c.imageRadius),
          borderWidth: 1,
          borderColor: c.imageBorderColor,
        }}
        resizeMode="cover"
        accessibilityLabel={name}
      />

      <Text
        style={{
          position: 'absolute',
          left: u(c.titleLeft),
          top: u(c.titleTop),
          maxWidth: u(c.titleMaxWidth),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(c.titleSize),
          color: c.titleColor,
          textTransform: 'capitalize',
        }}
        numberOfLines={1}
        ellipsizeMode="clip"
      >
        {name}
      </Text>

      <View
        style={{
          position: 'absolute',
          left: u(c.titleLeft),
          top: u(c.badgesTop),
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            width: u(c.closedBadgeWidth),
            height: u(c.badgeHeight),
            backgroundColor: c.closedBg,
            borderRadius: u(c.badgeRadius),
            paddingLeft: u(7),
          }}
        >
          <ClosedDot width={u(6)} height={u(6)} />
          <Text
            style={{
              marginLeft: u(4),
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(c.badgeTextSize),
              color: c.badgeTextColor,
              textTransform: 'capitalize',
            }}
          >
            {status}
          </Text>
        </View>

        {promo ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginLeft: u(c.badgeGap),
              width: u(c.promoBadgeWidth),
              height: u(c.badgeHeight),
              backgroundColor: c.promoBg,
              borderRadius: u(c.badgeRadius),
              paddingLeft: u(6),
            }}
          >
            <Coffee width={u(11)} height={u(9)} style={{ transform: [{ scaleX: -1 }] }} />
            <Text
              style={{
                marginLeft: u(4),
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(c.badgeTextSize),
                color: c.badgeTextColor,
                textTransform: 'capitalize',
              }}
            >
              {promo}
            </Text>
          </View>
        ) : null}
      </View>

      <View
        style={{
          position: 'absolute',
          left: u(c.titleLeft),
          top: u(c.ratingTop),
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Star width={u(10)} height={u(10)} />
        <Text
          style={{
            marginLeft: u(4),
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(c.ratingTextSize),
            color: c.ratingTextColor,
          }}
        >
          {rating}
        </Text>
        <Dot width={u(4.317)} height={u(4.317)} style={{ marginHorizontal: u(6) }} />
        <Pin width={u(8)} height={u(10)} />
        <Text
          style={{
            marginLeft: u(4),
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(c.ratingTextSize),
            color: c.ratingTextColor,
          }}
        >
          {distance}
        </Text>
      </View>

      <View
        style={{
          position: 'absolute',
          left: u(c.pricePanelLeft),
          top: u(c.pricePanelTop),
          width: u(c.pricePanelWidth),
          height: u(c.pricePanelHeight),
          backgroundColor: c.pricePanelBg,
          borderRadius: u(c.pricePanelRadius),
        }}
      >
        <Text
          style={{
            position: 'absolute',
            left: u(c.priceLabelLeft),
            top: u(c.priceLabelTop),
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(c.priceLabelSize),
            color: c.priceLabelColor,
          }}
        >
          CURRENT PRICE
        </Text>

        <View
          style={{
            position: 'absolute',
            left: u(c.priceLabelLeft),
            top: u(24),
            flexDirection: 'row',
            alignItems: 'baseline',
          }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(14),
              color: '#202020',
              marginRight: u(1),
            }}
          >
            $
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.dsDigital,
              fontSize: u(32),
              lineHeight: u(35),
              color: '#202020',
              fontWeight: '700',
            }}
          >
            {whole}
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.dsDigital,
              fontSize: u(20),
              lineHeight: u(35),
              color: '#202020',
              fontWeight: '700',
            }}
          >
            .{cents}
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(10),
              color: '#202020',
              marginLeft: u(4),
            }}
          >
            Per Gallon
          </Text>
        </View>

        <Pressable
          onPress={onViewFuelPrices}
          accessibilityRole="button"
          accessibilityLabel="View Fuel Prices"
          style={{
            position: 'absolute',
            left: u(10),
            top: u(c.linkTop),
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(c.linkSize),
              color: c.linkColor,
              textDecorationLine: 'underline',
            }}
          >
            View Fuel Prices
          </Text>
          <Chevron
            width={u(6)}
            height={u(10)}
            style={{ marginLeft: u(4) }}
          />
        </Pressable>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Open ${name}`}
        style={({ pressed }) => ({ opacity: pressed ? 0.96 : 1 })}
      >
        {cardBody}
      </Pressable>
    );
  }

  return cardBody;
}

const styles = StyleSheet.create({
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
});
