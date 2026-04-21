import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { Sparkles, CheckCircle2, CalendarDays } from 'lucide-react-native';
import { Header } from '../../components/Header';
import { styles } from './styles';
import { REWARDS_GUIDELINES } from './rewardsGuidelinesContent';

export default function RewardsHowItWorksScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <Header
        title="How rewards work"
        subtitle="Tiers, cash back & tasks"
        icon={Sparkles}
        onBackPress={() => navigation.goBack()}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(24, insets.bottom + 16) }]}
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
      >
        <LinearGradient
          colors={['#ECFDF5', '#D1FAE5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoModalIntro}
        >
          <View style={styles.infoModalIntroIcon}>
            <LinearGradient colors={['#166534', '#15803D']} style={styles.infoModalIntroIconInner}>
              <Sparkles size={20} color="#FFFFFF" strokeWidth={2.2} />
            </LinearGradient>
          </View>
          <View style={styles.infoModalIntroCopy}>
            <Text style={styles.infoModalIntroKicker}>Quick overview</Text>
            <Text style={styles.infoModalIntroText}>
              Switch Bronze, Silver, or Gold tabs to see each balance. Scan receipts for cash back and complete tasks for extra
              rewards.
            </Text>
          </View>
        </LinearGradient>

        {REWARDS_GUIDELINES.map((section) => {
          const SectionIcon = section.icon;
          return (
            <View key={section.sectionTitle} style={styles.infoSectionCard}>
              <View style={styles.infoSectionTitleRow}>
                <LinearGradient colors={['#166534', '#15803D']} style={styles.infoSectionIconWrap}>
                  <SectionIcon size={18} color="#FFFFFF" strokeWidth={2.2} />
                </LinearGradient>
                <Text style={styles.infoSectionTitle}>{section.sectionTitle}</Text>
              </View>
              {section.blocks.map((block) => (
                <View key={`${section.sectionTitle}-${block.title}`} style={styles.infoBlock}>
                  <Text style={styles.infoBlockTitle}>{block.title}</Text>
                  {block.lines.map((line, lineIdx) => (
                    <View key={`${block.title}-${lineIdx}`} style={styles.infoBulletRow}>
                      <View style={styles.infoBulletIconWrap}>
                        <CheckCircle2 size={17} color="#15803D" strokeWidth={2.4} />
                      </View>
                      <Text style={styles.infoBulletText}>{line}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          );
        })}

        <View style={styles.infoUtcNote}>
          <LinearGradient colors={['#FEF3C7', '#FFFBEB']} style={styles.infoUtcIconRing}>
            <CalendarDays size={18} color="#B45309" strokeWidth={2.2} />
          </LinearGradient>
          <View style={styles.infoUtcNoteCopy}>
            <Text style={styles.infoUtcNoteLabel}>Dates & time</Text>
            <Text style={styles.infoUtcNoteText}>
              Monthly and daily rules use <Text style={styles.infoUtcBold}>UTC</Text>, not your local time.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
