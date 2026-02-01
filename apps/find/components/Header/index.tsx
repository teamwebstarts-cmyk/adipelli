import React from 'react';
import { View, Text, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, LucideIcon } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { styles } from './styles';

interface HeaderProps {
  title: string;
  icon?: LucideIcon;
  rightElement?: React.ReactNode;
  onBackPress?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  title, 
  icon: Icon, 
  rightElement,
  onBackPress 
}) => {
  const navigation = useNavigation();

  const handleBackPress = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      navigation.goBack();
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
        style={styles.headerBg}
      >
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
            </View>
            <View style={styles.headerRight}>
              {rightElement || <View style={{ width: 44 }} />}
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </>
  );
};

