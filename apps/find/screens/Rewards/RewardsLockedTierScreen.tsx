import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Lock, CheckCircle2, CalendarDays } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../../components/Header';
import { styles } from './styles';
import { LOCKED_TIER_COPY, type LockedTierModalKey } from './rewardsLockedTierContent';

export default function RewardsLockedTierScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const raw = (route.params as { tier?: string } | undefined)?.tier;
  const tier: LockedTierModalKey = raw === 'gold' || raw === 'silver' ? raw : 'silver';
  const copy = LOCKED_TIER_COPY[tier];

  return (
    <View style={styles.container}>
      <Header title={copy.title} subtitle={copy.subtitle} icon={Lock} onBackPress={() => navigation.goBack()} />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 24 + insets.bottom }]}
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
      >
        <LinearGradient
          colors={[...copy.introGradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.infoModalIntro, tier === 'silver' ? styles.lockedTierIntroSilver : styles.lockedTierIntroGold]}
        >
          <View style={styles.infoModalIntroIcon}>
            <LinearGradient colors={[...copy.introIconGradient]} style={styles.infoModalIntroIconInner}>
              <Lock size={20} color="#FFFFFF" strokeWidth={2.2} />
            </LinearGradient>
          </View>
          <View style={styles.infoModalIntroCopy}>
            <Text
              style={[
                styles.infoModalIntroKicker,
                tier === 'silver' ? styles.lockedTierKickerSilver : styles.lockedTierKickerGold,
              ]}
            >
              {copy.introKicker}
            </Text>
            <Text
              style={[
                styles.infoModalIntroText,
                tier === 'silver' ? styles.lockedTierIntroTextSilver : styles.lockedTierIntroTextGold,
              ]}
            >
              {copy.introBody}
            </Text>
          </View>
        </LinearGradient>

        <View style={styles.infoSectionCard}>
          <View style={styles.infoSectionTitleRow}>
            <LinearGradient colors={['#166534', '#15803D']} style={styles.infoSectionIconWrap}>
              <CheckCircle2 size={18} color="#FFFFFF" strokeWidth={2.2} />
            </LinearGradient>
            <Text style={styles.infoSectionTitle}>Next steps</Text>
          </View>
          {copy.bullets.map((line, idx) => (
            <View key={String(idx)} style={styles.infoBulletRow}>
              <View style={styles.infoBulletIconWrap}>
                <CheckCircle2 size={17} color="#15803D" strokeWidth={2.4} />
              </View>
              <Text style={styles.infoBulletText}>{line}</Text>
            </View>
          ))}
        </View>

        <View style={styles.infoUtcNote}>
          <LinearGradient colors={['#FEF3C7', '#FFFBEB']} style={styles.infoUtcIconRing}>
            <CalendarDays size={18} color="#B45309" strokeWidth={2.2} />
          </LinearGradient>
          <View style={styles.infoUtcNoteCopy}>
            <Text style={styles.infoUtcNoteLabel}>This month</Text>
            <Text style={styles.infoUtcNoteText}>
              Targets use the <Text style={styles.infoUtcBold}>current UTC month</Text>.
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.infoModalGotItWrap, pressed && styles.infoModalGotItPressed]}
        >
          <LinearGradient
            colors={['#166534', '#15803D', '#22C55E']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.infoModalGotIt}
          >
            <Text style={styles.infoModalGotItText}>Got it</Text>
          </LinearGradient>
        </Pressable>
      </ScrollView>
    </View>
  );
}
