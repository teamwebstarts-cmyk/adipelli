import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import { FIGMA_FONT } from '@/theme/fonts';
import {
  SETTINGS_CARD_SHADOW,
  SETTINGS_ICONS,
  SETTINGS_IMAGES,
  SETTINGS_LAYOUT,
  SETTINGS_USER,
  type SettingsMenuItem,
} from './settingsScreenAssets';

type ScaleProps = { u: (n: number) => number };

const MENU_ICON_MAP = {
  terms: SETTINGS_ICONS.terms,
  privacy: SETTINGS_ICONS.privacy,
  rate: SETTINGS_ICONS.rateUs,
  delete: SETTINGS_ICONS.deleteAccount,
  logout: SETTINGS_ICONS.logOut,
} as const;

const QUICK_ICON_MAP = {
  favorites: SETTINGS_ICONS.favorites,
  wallet: SETTINGS_ICONS.wallet,
  invite: SETTINGS_ICONS.inviteEarn,
} as const;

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
}: ScaleProps & { onPress?: () => void }) {
  const L = SETTINGS_LAYOUT;
  const Verified = SETTINGS_ICONS.verified;
  const Chevron = SETTINGS_ICONS.chevronProfile;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="View profile"
      style={[
        styles.card,
        SETTINGS_CARD_SHADOW,
        {
          height: u(L.profileCardHeight),
          borderRadius: u(L.profileCardRadius),
          borderColor: L.cardBorderColor,
          marginBottom: u(18),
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
            backgroundColor: L.avatarBg,
            marginLeft: u(14.11),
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
            }}
            numberOfLines={1}
          >
            {SETTINGS_USER.name}
          </Text>
          <Verified
            width={u(L.verifiedSize)}
            height={u(L.verifiedSize)}
            style={{ marginLeft: u(6) }}
          />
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
          {SETTINGS_USER.email}
        </Text>
      </View>

      <View style={{ marginRight: u(14), transform: [{ rotate: '180deg' }] }}>
        <Chevron width={u(7)} height={u(12)} />
      </View>
    </Pressable>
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

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.quickCard,
        SETTINGS_CARD_SHADOW,
        {
          width: u(L.quickActionWidth),
          height: u(L.quickActionHeight),
          borderRadius: u(L.quickActionRadius),
          borderColor: L.cardBorderColor,
        },
      ]}
    >
      <View
        style={[
          styles.quickIconWrap,
          {
            paddingTop: u(L.quickActionIconTopPad),
            minHeight: u(L.quickActionIconHeight + L.quickActionIconTopPad),
          },
        ]}
      >
        <Icon
          width={u(L.quickActionIconWidth)}
          height={u(L.quickActionIconHeight)}
        />
      </View>
      <Text
        style={{
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.quickActionLabelSize),
          color: L.quickActionLabelColor,
          textTransform: 'capitalize',
          textAlign: 'center',
          lineHeight: u(14),
          paddingBottom: u(10),
        }}
      >
        {label}
      </Text>
    </Pressable>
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

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.title}
      style={[
        styles.listRow,
        SETTINGS_CARD_SHADOW,
        {
          height: u(L.listRowHeight),
          borderRadius: u(L.listRowRadius),
          borderColor: L.cardBorderColor,
          marginBottom: u(L.listRowGap),
          paddingHorizontal: u(L.listRowPadH),
        },
      ]}
    >
      <View
        style={{
          width: u(L.listIconBoxSize),
          height: u(L.listIconBoxSize),
          borderRadius: u(L.listIconBoxRadius),
          backgroundColor: L.listIconBoxBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon
          width={u(L.listIconGlyphWidth)}
          height={u(L.listIconGlyphHeight)}
        />
      </View>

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
  );
}

export function SettingsDivider({ u }: ScaleProps) {
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: SETTINGS_LAYOUT.dividerColor,
        marginVertical: u(20),
        width: '100%',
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
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    width: '100%',
    overflow: 'hidden',
  },
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(218,218,218,0.08)',
  },
  profileTextCol: {
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    overflow: 'hidden',
  },
  quickIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    width: '100%',
    overflow: 'hidden',
  },
  listTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
});
