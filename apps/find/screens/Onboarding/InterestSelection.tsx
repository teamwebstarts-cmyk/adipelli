import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Package, Store } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ICategory } from '@adipeli/shared-types/src/category';
import { FyngoShimmerBone } from '@/components/skeleton/FyngoShimmer';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { FIGMA_COLORS, FIGMA_RADII, FIGMA_SHADOWS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { apiWithAuth as api, categoryService } from '@/services';
import { session } from '@/services/sessionManager';
import {
  filterCategoriesForUser,
  filterInterestNames,
} from '@/services/ageRestriction';

import {
  getInterestCategoryIcon,
  INTEREST_ORANGE,
  type InterestCategoryIcon,
} from './interestCategoryIcons';
import {
  INTEREST_SELECTION_LAYOUT as L,
  INTEREST_SKELETON_SECTIONS,
} from './interestSelectionScreenAssets';

function InterestPageHeader({
  u,
  padX,
  selectedCount,
  onBack,
}: {
  u: (n: number) => number;
  padX: number;
  selectedCount: number;
  onBack: () => void;
}) {
  return (
    <View
      style={{
        paddingHorizontal: padX,
        paddingTop: u(L.headerTopGap),
        paddingBottom: u(L.scrollTopGap),
      }}
    >
      <View style={[styles.headerRow, { minHeight: u(L.headerRowMinHeight) }]}>
        <SettingsBackButton u={u} onPress={onBack} />
        <View style={[styles.selectedCountSlot, { minWidth: u(L.selectedCountMinWidth) }]}>
          {selectedCount > 0 ? (
            <Text style={[styles.selectedCount, { fontSize: u(L.selectedCountSize) }]}>
              {selectedCount} Selected
            </Text>
          ) : null}
        </View>
      </View>

      <Text
        style={[
          styles.title,
          {
            fontSize: u(L.titleSize),
            lineHeight: u(L.titleLineHeight),
            marginTop: u(20),
          },
        ]}
      >
        Pick Your Interests
      </Text>
      <Text
        style={[
          styles.subtitle,
          {
            fontSize: u(L.subtitleSize),
            lineHeight: u(L.subtitleLineHeight),
            marginTop: u(8),
          },
        ]}
      >
        Choose topics that excite you—we'll curate your experience around them.
      </Text>
    </View>
  );
}

function InterestSectionHeader({
  title,
  SectionIcon,
  u,
}: {
  title: string;
  SectionIcon: typeof Store;
  u: (n: number) => number;
}) {
  return (
    <View style={[styles.sectionHeader, { marginBottom: u(12) }]}>
      <SectionIcon size={u(18)} color={INTEREST_ORANGE} strokeWidth={2.2} />
      <Text
        style={[
          styles.sectionTitle,
          { fontSize: u(L.sectionTitleSize), marginLeft: u(8) },
        ]}
      >
        {title}
      </Text>
    </View>
  );
}

function InterestChipSkeleton({
  u,
  width,
}: {
  u: (n: number) => number;
  width: number;
}) {
  const chipH = u(L.chipHeight);
  const chipR = u(L.chipRadius);
  const padH = u(L.chipPadH);
  const iconW = u(L.chipIconWidth);
  const iconH = u(L.chipIconHeight);
  const gap = u(L.chipIconGap);
  const totalW = u(width);
  const labelW = Math.max(u(36), totalW - padH * 2 - iconW - gap - u(4));

  return (
    <View
      style={[
        styles.skeletonChip,
        {
          width: totalW,
          height: chipH,
          borderRadius: chipR,
          paddingHorizontal: padH,
        },
      ]}
    >
      <FyngoShimmerBone
        width={iconW}
        height={iconH}
        borderRadius={u(4)}
        tone="warm"
      />
      <FyngoShimmerBone
        width={labelW}
        height={u(10)}
        borderRadius={u(3)}
        tone="warm"
        style={{ marginLeft: gap }}
      />
    </View>
  );
}

function InterestLoadingSkeleton({ u }: { u: (n: number) => number }) {
  const gap = u(L.chipGap);
  const sections = [
    { ...INTEREST_SKELETON_SECTIONS[0], Icon: Store },
    { ...INTEREST_SKELETON_SECTIONS[1], Icon: Package },
  ] as const;

  return (
    <>
      {sections.map((section) => (
        <View key={section.title} style={{ marginBottom: u(L.sectionGap) }}>
          <InterestSectionHeader title={section.title} SectionIcon={section.Icon} u={u} />
          <View style={[styles.chipWrap, { gap }]}>
            {section.chipWidths.map((w, i) => (
              <InterestChipSkeleton key={`${section.title}-${i}`} u={u} width={w} />
            ))}
          </View>
        </View>
      ))}
    </>
  );
}

function InterestCategoryIconView({
  icon,
  width,
  height,
}: {
  icon: InterestCategoryIcon;
  width: number;
  height: number;
}) {
  if (icon.kind === 'svg') {
    const { Icon } = icon;
    return <Icon width={width} height={height} />;
  }
  const { Icon } = icon;
  return <Icon size={height} color={INTEREST_ORANGE} strokeWidth={2} />;
}

function InterestChip({
  label,
  icon,
  selected,
  onPress,
  u,
}: {
  label: string;
  icon: InterestCategoryIcon;
  selected: boolean;
  onPress: () => void;
  u: (n: number) => number;
}) {
  const chipH = u(L.chipHeight);
  const chipR = u(L.chipRadius);
  const iconW = u(L.chipIconWidth);
  const iconH = u(L.chipIconHeight);
  const padH = u(L.chipPadH);
  const gap = u(L.chipIconGap);

  const content = (
    <>
      <View style={{ width: iconW, height: iconH, alignItems: 'center', justifyContent: 'center' }}>
        <InterestCategoryIconView icon={icon} width={iconW} height={iconH} />
      </View>
      <Text
        style={[
          styles.chipLabel,
          {
            marginLeft: gap,
            fontSize: u(L.chipTextSize),
            lineHeight: u(L.chipTextLineHeight),
            color: L.chipText,
          },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </>
  );

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chipOuter,
        {
          height: chipH,
          borderRadius: chipR,
          borderColor: selected ? L.chipSelectedBorder : L.chipBorder,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
    >
      {selected ? (
        <LinearGradient
          colors={[...L.chipSelectedGradient]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.chipInner, { paddingHorizontal: padH, height: chipH - 2, borderRadius: chipR - 1 }]}
        >
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.chipInner,
            { paddingHorizontal: padH, height: chipH - 2, borderRadius: chipR - 1, backgroundColor: L.chipBg },
          ]}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
}

function InterestSection({
  title,
  sectionIcon: SectionIcon,
  categories,
  selectedInterests,
  onToggle,
  u,
}: {
  title: string;
  sectionIcon: typeof Store;
  categories: ICategory[];
  selectedInterests: string[];
  onToggle: (name: string) => void;
  u: (n: number) => number;
}) {
  if (categories.length === 0) return null;

  return (
    <View style={{ marginBottom: u(L.sectionGap) }}>
      <InterestSectionHeader title={title} SectionIcon={SectionIcon} u={u} />
      <View style={[styles.chipWrap, { gap: u(L.chipGap) }]}>
        {categories.map((category) => {
          const name = category.name;
          const icon = getInterestCategoryIcon(name, category.type);
          return (
            <InterestChip
              key={category._id ?? name}
              label={name}
              icon={icon}
              selected={selectedInterests.includes(name)}
              onPress={() => onToggle(name)}
              u={u}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function InterestSelectionScreen() {
  const { u } = useFigmaScale(L.frameWidth);
  const navigation = useNavigation<any>();
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    session.getUser().then((u) => {
      if (!mounted) return;
      setUser(u);
      if (u?.interests && Array.isArray(u.interests)) {
        setSelectedInterests(filterInterestNames(u.interests));
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      setFetching(true);
      setError(null);
      const data = await categoryService.find();
      setCategories(data);
    } catch (err) {
      console.error('Failed to fetch categories', err);
      setError('Failed to load categories. Please try again.');
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const toggleInterest = useCallback((interestName: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interestName)
        ? prev.filter((i) => i !== interestName)
        : [...prev, interestName],
    );
  }, []);

  const handleContinue = useCallback(async () => {
    if (selectedInterests.length === 0) {
      Alert.alert(
        'Select Interests',
        'Please select at least one interest to continue.',
        [{ text: 'OK' }],
      );
      return;
    }

    setLoading(true);
    try {
      const currentUser = await session.getUser();
      if (!currentUser) {
        Alert.alert('Error', 'User session not found. Please sign in again.');
        return;
      }

      const safeInterests = filterInterestNames(selectedInterests);
      await api.put(`/users/${currentUser._id}`, {
        interests: safeInterests,
        onboardingCompleted: true,
      });

      await session.refreshUser();
      await session.hasActiveSession(true);
      navigation.reset({ index: 0, routes: [{ name: 'AppTabs' }] });
    } catch (err) {
      console.error('Failed to update interests', err);
      Alert.alert(
        'Error',
        'Failed to save interests. Please check your connection and try again.',
        [{ text: 'OK' }],
      );
    } finally {
      setLoading(false);
    }
  }, [selectedInterests, navigation]);

  const filteredCategories = useMemo(
    () => filterCategoriesForUser(categories, user),
    [categories, user],
  );
  const storeCategories = useMemo(
    () => filteredCategories.filter((c) => c.type === 'store'),
    [filteredCategories],
  );
  const productCategories = useMemo(
    () => filteredCategories.filter((c) => c.type !== 'store'),
    [filteredCategories],
  );
  const hasCategories = filteredCategories.length > 0;
  const canContinue = selectedInterests.length > 0 && !loading;
  const padX = u(L.contentPadX);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={L.screenBg} />
      <LinearGradient
        colors={['rgba(254, 82, 0, 0.06)', L.screenBg, 'rgba(254, 82, 0, 0.04)']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.flex} edges={['top']}>
        <InterestPageHeader
          u={u}
          padX={padX}
          selectedCount={selectedInterests.length}
          onBack={() => navigation.goBack()}
        />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={{
            paddingHorizontal: padX,
            paddingBottom: u(120),
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {fetching ? (
            <InterestLoadingSkeleton u={u} />
          ) : error ? (
            <View style={styles.centered}>
              <Text style={[styles.stateTitle, { color: '#EF4444', fontSize: u(16) }]}>
                Connection issue
              </Text>
              <Text style={[styles.stateSubtitle, { fontSize: u(13), marginTop: u(6) }]}>
                {error}
              </Text>
              <Pressable
                onPress={fetchCategories}
                style={[styles.retryBtn, { marginTop: u(16), borderRadius: u(L.continueRadius) }]}
              >
                <Text style={styles.retryText}>Try Again</Text>
              </Pressable>
            </View>
          ) : !hasCategories ? (
            <View style={styles.centered}>
              <Text style={[styles.stateTitle, { fontSize: u(16) }]}>No categories yet</Text>
              <Text style={[styles.stateSubtitle, { fontSize: u(13), marginTop: u(6) }]}>
                Please check back later or contact support.
              </Text>
            </View>
          ) : (
            <>
              <InterestSection
                title="Store Interests"
                sectionIcon={Store}
                categories={storeCategories}
                selectedInterests={selectedInterests}
                onToggle={toggleInterest}
                u={u}
              />
              <InterestSection
                title="Product Interests"
                sectionIcon={Package}
                categories={productCategories}
                selectedInterests={selectedInterests}
                onToggle={toggleInterest}
                u={u}
              />
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      <SafeAreaView edges={['bottom']} style={[styles.footer, { paddingHorizontal: padX }]}>
        <Pressable
          onPress={handleContinue}
          disabled={!canContinue}
          style={({ pressed }) => [
            styles.cta,
            {
              height: u(L.continueHeight),
              borderRadius: u(L.continueRadius),
              opacity: !canContinue ? 0.45 : pressed ? 0.92 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canContinue }}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={[styles.ctaLabel, { fontSize: u(15) }]}>{L.continueLabel}</Text>
          )}
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: L.screenBg,
  },
  flex: {
    flex: 1,
  },
  header: {},
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedCountSlot: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  selectedCount: {
    fontFamily: FIGMA_FONT.semibold,
    color: L.selectedCountColor,
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    color: L.titleColor,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: L.subtitleColor,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skeletonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: L.chipBorder,
    backgroundColor: L.chipBg,
  },
  sectionTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: L.sectionTitleColor,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  chipOuter: {
    borderWidth: 1,
    overflow: 'hidden',
    maxWidth: '100%',
  },
  chipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  chipLabel: {
    flexShrink: 1,
    fontFamily: FIGMA_FONT.regular,
  },
  centered: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  stateTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: L.titleColor,
    textAlign: 'center',
  },
  stateSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: L.subtitleColor,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  retryBtn: {
    backgroundColor: INTEREST_ORANGE,
    paddingHorizontal: 24,
    paddingVertical: 12,
    ...FIGMA_SHADOWS.primaryButtonGlow,
  },
  retryText: {
    color: '#FFFFFF',
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 15,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 8,
    paddingBottom: L.footerPadBottom,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#F3F4F6',
  },
  cta: {
    backgroundColor: FIGMA_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: FIGMA_RADII.primaryButton,
    ...FIGMA_SHADOWS.primaryButtonGlow,
  },
  ctaLabel: {
    color: '#FFFFFF',
    fontFamily: FIGMA_FONT.semibold,
    letterSpacing: 0.6,
  },
});
