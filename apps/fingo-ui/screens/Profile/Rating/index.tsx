import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import BackArrowIcon from '@/assets/icons/auth/sign_in/icon_back_arrow.svg';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import type { ProfileStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';

type NavProp = NativeStackNavigationProp<ProfileStackParamList, 'Rating'>;

const QUICK_TAGS = ['Great prices', 'Friendly staff', 'Clean store', 'Fast service', 'Good stock'];

/** Star rating screen (screen [32]). */
export default function RatingScreen() {
  const navigation = useNavigation<NavProp>();
  const { u } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const padX = u(24);

  const [stars, setStars] = useState(4);
  const [comment, setComment] = useState('');
  const [tags, setTags] = useState<string[]>(['Friendly staff']);

  const toggleTag = useCallback((tag: string) => {
    setTags((previous) =>
      previous.includes(tag) ? previous.filter((value) => value !== tag) : [...previous, tag],
    );
  }, []);

  const submit = useCallback(() => {
    navigation.navigate('RatingSubmitted');
  }, [navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        content: { flex: 1, paddingTop: insets.top + u(16), paddingHorizontal: padX },
        backButton: {
          width: u(35),
          height: u(35),
          borderRadius: u(10),
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#ffe6d5',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: u(24),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(24),
          lineHeight: u(30),
          color: '#101010',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          lineHeight: u(20),
          color: '#888888',
          marginTop: u(6),
          marginBottom: u(28),
        },
        starsRow: {
          flexDirection: 'row',
          justifyContent: 'center',
          gap: u(8),
          marginBottom: u(12),
        },
        starButton: { padding: u(4) },
        star: { fontSize: u(38) },
        ratingLabel: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(14),
          color: FIGMA_COLORS.primary,
          textAlign: 'center',
          marginBottom: u(28),
        },
        sectionTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(15),
          color: '#101010',
          marginBottom: u(12),
        },
        tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: u(8), marginBottom: u(24) },
        tag: {
          borderWidth: 1,
          borderRadius: u(100),
          paddingHorizontal: u(14),
          paddingVertical: u(8),
        },
        tagText: { fontSize: u(13) },
        input: {
          minHeight: u(110),
          borderWidth: 1,
          borderColor: '#e5e5e5',
          borderRadius: u(12),
          padding: u(14),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          color: '#101010',
          textAlignVertical: 'top',
          backgroundColor: '#ffffff',
        },
        footer: {
          paddingHorizontal: padX,
          paddingTop: u(16),
          paddingBottom: insets.bottom + u(16),
        },
        cta: {
          height: u(52),
          borderRadius: u(12),
          backgroundColor: FIGMA_COLORS.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        ctaText: { fontFamily: FIGMA_FONT.semibold, fontSize: u(16), color: '#ffffff' },
      }),
    [insets.bottom, insets.top, padX, u],
  );

  const ratingLabel = ['Tap a star', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'][stars] ?? 'Good';

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backButton}
        >
          <BackArrowIcon width={u(8)} height={u(13)} />
        </Pressable>

        <Text style={styles.title}>Rate your experience</Text>
        <Text style={styles.subtitle}>Your feedback helps other shoppers find great stores.</Text>

        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={`Rate ${value} star${value > 1 ? 's' : ''}`}
              onPress={() => setStars(value)}
              style={styles.starButton}
            >
              <Text style={[styles.star, { color: value <= stars ? '#FFB020' : '#E0E0E0' }]}>★</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.ratingLabel}>{ratingLabel}</Text>

        <Text style={styles.sectionTitle}>What went well?</Text>
        <View style={styles.tagsRow}>
          {QUICK_TAGS.map((tag) => {
            const selected = tags.includes(tag);
            return (
              <Pressable
                key={tag}
                accessibilityRole="button"
                accessibilityLabel={tag}
                onPress={() => toggleTag(tag)}
                style={[
                  styles.tag,
                  {
                    borderColor: selected ? FIGMA_COLORS.primary : '#e5e5e5',
                    backgroundColor: selected ? FIGMA_COLORS.primary : '#ffffff',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tagText,
                    {
                      fontFamily: selected ? FIGMA_FONT.medium : FIGMA_FONT.regular,
                      color: selected ? '#ffffff' : '#666666',
                    },
                  ]}
                >
                  {tag}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Anything else?</Text>
        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder="Tell us more about your visit…"
          placeholderTextColor="#AAAAAA"
          multiline
          style={styles.input}
          accessibilityLabel="Review comment"
        />
      </View>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Submit rating"
          onPress={submit}
          style={styles.cta}
        >
          <Text style={styles.ctaText}>Submit rating</Text>
        </Pressable>
      </View>
    </View>
  );
}
