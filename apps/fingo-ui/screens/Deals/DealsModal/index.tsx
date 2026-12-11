import { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { DealsStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { DEALS_ASSETS, DEALS_MAIN_LAYOUT } from '@/screens/Deals/dealsScreenAssets';

type NavProp = NativeStackNavigationProp<DealsStackParamList, 'DealsModal'>;

const PERKS = [
  { title: 'Extra 10% off', body: 'Stacks on top of any store deal this week.' },
  { title: 'Earn 2× coins', body: 'Double coin rewards on every qualifying receipt.' },
  { title: 'Free delivery', body: 'No minimum spend on your first order.' },
];

/**
 * Deal detail modal (screen [20]).
 *
 * Presented as a bottom card over a dimmed backdrop, matching the Figma
 * "Deals Modal" frame. Every action closes the modal, so it is never a trap.
 */
export default function DealsModalScreen() {
  const navigation = useNavigation<NavProp>();
  const { u } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const padX = u(DEALS_MAIN_LAYOUT.contentPadX);

  const [claimed, setClaimed] = useState(false);

  const close = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('DealsMain');
    }
  }, [navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
        backdropPress: { ...StyleSheet.absoluteFillObject },
        sheet: {
          backgroundColor: '#ffffff',
          borderTopLeftRadius: u(24),
          borderTopRightRadius: u(24),
          paddingHorizontal: padX,
          paddingTop: u(20),
          paddingBottom: insets.bottom + u(24),
          maxHeight: '82%',
        },
        grabber: {
          alignSelf: 'center',
          width: u(48),
          height: u(5),
          borderRadius: u(3),
          backgroundColor: '#e5e5e5',
          marginBottom: u(20),
        },
        hero: {
          width: '100%',
          height: u(160),
          borderRadius: u(16),
          marginBottom: u(20),
          backgroundColor: '#f4ece6',
        },
        badge: {
          position: 'absolute',
          top: u(12),
          left: u(12),
          backgroundColor: FIGMA_COLORS.primary,
          borderRadius: u(100),
          paddingHorizontal: u(10),
          paddingVertical: u(4),
        },
        badgeText: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(11),
          color: '#ffffff',
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(22),
          lineHeight: u(28),
          color: '#101010',
          marginBottom: u(8),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          lineHeight: u(20),
          color: '#777777',
          marginBottom: u(20),
        },
        perkRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(12),
          marginBottom: u(14),
        },
        perkIcon: {
          width: u(34),
          height: u(34),
          borderRadius: u(17),
          backgroundColor: '#fff1e8',
          alignItems: 'center',
          justifyContent: 'center',
        },
        perkIconText: { fontSize: u(16) },
        perkTitle: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(14),
          color: '#101010',
        },
        perkBody: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(12),
          lineHeight: u(17),
          color: '#888888',
        },
        cta: {
          height: u(52),
          borderRadius: u(12),
          backgroundColor: FIGMA_COLORS.primary,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: u(8),
        },
        ctaClaimed: { backgroundColor: '#2E7D32' },
        ctaText: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          color: '#ffffff',
        },
        secondary: {
          height: u(46),
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: u(4),
        },
        secondaryText: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(14),
          color: '#888888',
        },
      }),
    [insets.bottom, padX, u],
  );

  return (
    <View style={styles.root}>
      <Pressable
        style={styles.backdropPress}
        accessibilityRole="button"
        accessibilityLabel="Close deal details"
        onPress={close}
      />
      <View style={styles.sheet}>
        <View style={styles.grabber} />
        <ScrollView showsVerticalScrollIndicator={false}>
          <View>
            <Image
              source={DEALS_ASSETS.banner1 ?? DEALS_ASSETS.banner2 ?? DEALS_ASSETS.banner3}
              style={styles.hero}
              resizeMode="cover"
            />
            <View style={styles.badge}>
              <Text style={styles.badgeText}>LIMITED DEAL</Text>
            </View>
          </View>

          <Text style={styles.title}>Weekend Flash Deal</Text>
          <Text style={styles.subtitle}>
            Claim this offer at any nearby partner store. Valid through Sunday.
          </Text>

          {PERKS.map((perk) => (
            <View key={perk.title} style={styles.perkRow}>
              <View style={styles.perkIcon}>
                <Text style={styles.perkIconText}>★</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.perkTitle}>{perk.title}</Text>
                <Text style={styles.perkBody}>{perk.body}</Text>
              </View>
            </View>
          ))}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={claimed ? 'Deal claimed' : 'Claim this deal'}
            onPress={() => setClaimed(true)}
            style={[styles.cta, claimed ? styles.ctaClaimed : null]}
          >
            <Text style={styles.ctaText}>{claimed ? 'Deal claimed ✓' : 'Claim deal'}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={close}
            style={styles.secondary}
          >
            <Text style={styles.secondaryText}>Maybe later</Text>
          </Pressable>
        </ScrollView>
      </View>
    </View>
  );
}
