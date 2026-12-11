import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import BackArrowIcon from '@/assets/icons/auth/sign_in/icon_back_arrow.svg';
import { FIGMA_FONT } from '@/theme/fonts';
import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';
import {
  SETTINGS_ICONS,
  SETTINGS_IMAGES,
  SETTINGS_LAYOUT,
  SETTINGS_MENU_ICON_SIZES,
  SETTINGS_QUICK_ICON_SIZES,
  type SettingsMenuItem,
} from './settingsScreenAssets';

type ScaleProps = { u: (n: number) => number };

const MENU_ICON_MAP = {
  terms: SETTINGS_ICONS.terms,
  privacy: SETTINGS_ICONS.privacy,
  helpCenter: SETTINGS_ICONS.terms,
  contactSupport: SETTINGS_ICONS.terms,
  rate: SETTINGS_ICONS.rateUs,
  delete: SETTINGS_ICONS.deleteAccount,
  logout: SETTINGS_ICONS.logOut,
  coffeeStreak: SETTINGS_ICONS.coffeeStreakFlame,
  interestSelection: SETTINGS_ICONS.favorites,
} as const satisfies Record<string, React.ComponentType<{ width?: number; height?: number }>>;


const QUICK_ICON_MAP = {
  favorites: SETTINGS_ICONS.favorites,
  wallet: SETTINGS_ICONS.wallet,
  invite: SETTINGS_ICONS.inviteEarn,
} as const;

function SettingsIconSlot({
  u,
  slotWidth,
  slotHeight,
  children,
}: {
  u: (n: number) => number;
  slotWidth: number;
  slotHeight: number;
  children: React.ReactNode;
}) {
  return (
    <View
      style={{
        width: u(slotWidth),
        height: u(slotHeight),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </View>
  );
}

export function SettingsBackButton({
  u,
  onPress,
}: ScaleProps & { onPress: () => void }) {
  const L = SETTINGS_LAYOUT;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={[
        styles.backButton,
        {
          width: u(L.backButtonSize),
          height: u(L.backButtonSize),
          borderRadius: u(L.backButtonRadius),
          borderColor: L.backBorderColor,
        },
      ]}
    >
      <BackArrowIcon width={u(8)} height={u(13)} />
    </Pressable>
  );
}

export function SettingsProfileCard({
  u,
  onPress,
  name,
  email,
  showVerified = true,
}: ScaleProps & {
  onPress?: () => void;
  name: string;
  email: string;
  showVerified?: boolean;
}) {
  const L = SETTINGS_LAYOUT;
  const Verified = SETTINGS_ICONS.verified;
  const Chevron = SETTINGS_ICONS.chevronProfile;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.profileCardRadius}
      style={{
        alignSelf: 'center',
        width: u(L.contentWidth),
        marginBottom: u(18),
      }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="View profile"
        style={[
          styles.cardSurface,
          {
            width: '100%',
            borderRadius: u(L.profileCardRadius),
            borderColor: L.cardBorderColor,
            paddingVertical: u(14),
            minHeight: u(L.profileCardHeight),
          },
        ]}
      >
        <View
          style={[
            styles.avatarWrap,
            {
              width: u(L.avatarSize),
              height: u(L.avatarSize),
              borderRadius: u(L.avatarRadius),
              backgroundColor: L.iconTileBg,
              marginLeft: u(14.12),
            },
          ]}
        >
          <Image
            source={SETTINGS_IMAGES.profileAvatar}
            style={{
              width: u(L.avatarInnerWidth),
              height: u(L.avatarInnerHeight),
              borderRadius: u(2),
            }}
            resizeMode="cover"
            accessibilityLabel="Profile photo"
          />
        </View>

        <View style={[styles.profileTextCol, { marginLeft: u(13.89), flex: 1 }]}>
          <View style={styles.nameRow}>
            <Text
              style={{
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(L.nameSize),
                color: L.nameColor,
                flexShrink: 1,
              }}
              numberOfLines={1}
            >
              {name && name.length > 12 ? name.substring(0, 12) : name}
            </Text>
            {showVerified ? (
              <Verified
                width={u(L.verifiedWidth)}
                height={u(L.verifiedHeight)}
                style={{ marginLeft: u(6) }}
              />
            ) : null}
          </View>
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.emailSize),
              color: L.emailColor,
              marginTop: u(8),
            }}
            numberOfLines={1}
          >
            {email}
          </Text>
        </View>

        <View style={{ marginRight: u(14.12) }}>
          <Chevron width={u(L.profileChevronWidth)} height={u(L.profileChevronHeight)} />
        </View>
      </Pressable>
    </ProductCardShadowShell>
  );
}

export function SettingsQuickActionCard({
  u,
  actionId,
  label,
  onPress,
}: ScaleProps & {
  actionId: keyof typeof QUICK_ICON_MAP;
  label: string;
  onPress?: () => void;
}) {
  const L = SETTINGS_LAYOUT;
  const Icon = QUICK_ICON_MAP[actionId];
  const iconSize = SETTINGS_QUICK_ICON_SIZES[actionId];

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.quickActionRadius}
      style={{
        width: u(L.quickActionWidth),
        height: u(L.quickActionHeight),
      }}
      contentStyle={{ height: '100%' }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.cardSurface,
          styles.quickCard,
          {
            width: '100%',
            height: '100%',
            borderRadius: u(L.quickActionRadius),
            borderColor: L.cardBorderColor,
          },
        ]}
      >
        <SettingsIconSlot
          u={u}
          slotWidth={L.quickActionWidth}
          slotHeight={L.quickActionIconSlotHeight}
        >
          <Icon width={u(iconSize.width)} height={u(iconSize.height)} />
        </SettingsIconSlot>
        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.quickActionLabelSize),
            color: L.quickActionLabelColor,
            textTransform: 'capitalize',
            textAlign: 'center',
            lineHeight: u(14),
            paddingBottom: u(L.quickActionLabelBottomPad),
          }}
        >
          {label}
        </Text>
      </Pressable>
    </ProductCardShadowShell>
  );
}

export function SettingsSectionLabel({ u, title }: ScaleProps & { title: string }) {
  const L = SETTINGS_LAYOUT;
  return (
    <Text
      style={{
        fontFamily: FIGMA_FONT.regular,
        fontSize: u(L.sectionLabelSize),
        color: L.sectionLabelColor,
        textTransform: 'uppercase',
        marginBottom: u(12),
        marginTop: u(8),
      }}
    >
      {title}
    </Text>
  );
}

export function SettingsMenuRow({
  u,
  item,
  onPress,
}: ScaleProps & {
  item: SettingsMenuItem;
  onPress: () => void;
}) {
  const L = SETTINGS_LAYOUT;
  const Icon =
    MENU_ICON_MAP[item.id as keyof typeof MENU_ICON_MAP] ?? SETTINGS_ICONS.terms;
  const iconSize =
    SETTINGS_MENU_ICON_SIZES[item.id as keyof typeof SETTINGS_MENU_ICON_SIZES] ??
    SETTINGS_MENU_ICON_SIZES.terms;

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.listRowRadius}
      style={{
        alignSelf: 'center',
        width: u(L.contentWidth),
        marginBottom: u(L.listRowGap),
      }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={item.title}
        style={[
          styles.cardSurface,
          {
            width: '100%',
            height: u(L.listRowHeight),
            borderRadius: u(L.listRowRadius),
            borderColor: L.cardBorderColor,
            paddingHorizontal: u(L.listRowPadH),
          },
        ]}
      >
        {item.id === 'coffeeStreak' || item.id === 'interestSelection' ? (
          <View
            style={{
              width: u(L.menuIconSlotSize),
              height: u(L.menuIconSlotSize),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: item.id === 'coffeeStreak' ? L.coffeeStreakTileBg : L.iconTileBg,
              borderRadius: u(item.id === 'coffeeStreak' ? L.coffeeStreakTileRadius : L.iconTileRadius),
            }}
          >
            <Icon width={u(iconSize.width)} height={u(iconSize.height)} />
          </View>
        ) : (
          <SettingsIconSlot
            u={u}
            slotWidth={L.menuIconSlotSize}
            slotHeight={L.menuIconSlotSize}
          >
            <Icon width={u(iconSize.width)} height={u(iconSize.height)} />
          </SettingsIconSlot>
        )}

        <View style={[styles.listTextCol, { marginLeft: u(L.listTextGap) }]}>
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(L.listTitleSize),
              color: '#000000',
              textTransform: 'capitalize',
              lineHeight: u(18),
            }}
          >
            {item.title}
          </Text>
          <Text
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.listSubtitleSize),
              color: L.listSubtitleColor,
              marginTop: u(6),
              lineHeight: u(14),
              textTransform: 'capitalize',
            }}
          >
            {item.subtitle}
          </Text>
        </View>

        <View style={{ marginRight: u(L.chevronRowMarginRight) }}>
          <SETTINGS_ICONS.chevronRow
            width={u(L.chevronRowWidth)}
            height={u(L.chevronRowHeight)}
          />
        </View>
      </Pressable>
    </ProductCardShadowShell>
  );
}

export function SettingsDivider({ u, screenWidth }: ScaleProps & { screenWidth: number }) {
  const L = SETTINGS_LAYOUT;
  return (
    <View
      style={{
        height: u(L.dividerHeight),
        backgroundColor: L.dividerColor,
        marginVertical: u(20),
        width: screenWidth,
        marginLeft: -u(L.contentPadX),
      }}
    />
  );
}

const styles = StyleSheet.create({
  backButton: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  cardSurface: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
  },
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  profileTextCol: {
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickCard: {
    alignItems: 'center',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  listTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
});
