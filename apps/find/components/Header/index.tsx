import React from 'react';
import { View, Text, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { ArrowLeft, LucideIcon } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { styles } from './styles';

interface HeaderProps {
  title: string;
  icon?: LucideIcon;
  rightElement?: React.ReactNode;
  onBackPress?: () => void;
  /** Shown under the title (e.g. store name) — matches detail screens that need context under the main title */
  subtitle?: string;
  /** Softer shadow (e.g. Deals Hub stacked with hero below). */
  quiet?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ 
  title, 
  icon: Icon, 
  rightElement,
  onBackPress,
  subtitle,
  quiet,
}) => {
  const navigation = useNavigation();

  const handleBackPress = () => {
    if (onBackPress) {
      onBackPress();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      <View
        style={[
          styles.headerBg,
          { backgroundColor: '#166534' },
          subtitle ? styles.headerBgWithSubtitle : null,
          quiet ? styles.headerBgQuiet : null,
        ]}
      >
        <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
        <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
        <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        <SafeAreaView edges={['top']} style={styles.safeArea}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={handleBackPress}>
              <ArrowLeft size={22} color="#fff" />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              {Icon ? (
                <View style={styles.headerTitleRow}>
                  <Icon size={20} color="#fff" style={styles.headerIcon} />
                  <Text style={styles.headerTitle}>{title}</Text>
                </View>
              ) : (
                <Text style={styles.headerTitle}>{title}</Text>
              )}
              {subtitle ? (
                <Text style={styles.headerSubtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <View style={styles.headerRight}>
              {rightElement || <View style={{ width: 44 }} />}
            </View>
          </View>
        </SafeAreaView>
      </View>
    </>
  );
};

