import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { HOME_CARD_SHADOW } from '../homeFigmaUi';
import { AuthCardBackground } from '../../Auth/authFigmaUi';

// Svg Imports
import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import SearchIcon from '@/assets/icons/home scree/Vector-1.svg';
import LocationPinOrangeSmall from '@/assets/icons/home scree/location-pin-orange-small.svg';
import MapIconOrange from '@/assets/icons/home scree/map-icon-orange-new.svg';
import ChevronRightBlack from '@/assets/icons/home scree/chevron-right-black.svg';
import TrashIcon from '@/assets/icons/home scree/trash.svg';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'SelectLocation'>;

export default function SelectLocationScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();

  const [searchQuery, setSearchQuery] = useState('');
  const [recentLocations, setRecentLocations] = useState([
    { id: '1', title: 'Current Location', address: '14 Victoria Rd, Nottingham, UK' },
    { id: '2', title: 'Current Location', address: '14 Victoria Rd, Nottingham, UK' },
  ]);

  const handleDelete = (id: string) => {
    setRecentLocations((prev) => prev.filter((item) => item.id !== id));
  };

  const filteredRecent = useMemo(() => {
    if (!searchQuery) return recentLocations;
    return recentLocations.filter(
      (loc) =>
        loc.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        loc.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, recentLocations]);

  const styles = useMemo(() => {
    return StyleSheet.create({
      container: {
        flex: 1,
      },
      content: {
        flex: 1,
        paddingHorizontal: u(21.64),
      },
      headerContainer: {
        paddingTop: insets.top + u(16),
        paddingBottom: u(12),
      },
      backButton: {
        width: u(35),
        height: u(35),
        borderRadius: u(10),
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#ffe6d5',
        marginBottom: u(20),
      },
      title: {
        fontFamily: FIGMA_FONT.semibold,
        fontSize: u(28),
        lineHeight: u(35),
        color: '#000000',
        marginBottom: u(20),
      },
      searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#ffe6d5',
        borderRadius: u(15),
        height: u(60),
        paddingHorizontal: u(16),
        marginBottom: u(24),
      },
      searchInput: {
        flex: 1,
        fontFamily: FIGMA_FONT.regular,
        fontSize: u(16),
        color: '#000000',
        marginLeft: u(12),
        padding: 0,
      },
      sectionTitle: {
        fontFamily: FIGMA_FONT.regular,
        fontSize: u(20),
        lineHeight: u(35),
        color: '#070606',
        marginTop: u(12),
        marginBottom: u(16),
      },
      sectionTitleBold: {
        fontFamily: FIGMA_FONT.semibold,
      },
      card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#ffe6d5',
        borderRadius: u(15),
        padding: u(12),
        marginBottom: u(16),
      },
      cardContent: {
        flex: 1,
        marginLeft: u(12),
        marginRight: u(8),
      },
      cardTitle: {
        fontFamily: FIGMA_FONT.semibold,
        fontSize: u(16),
        color: '#000000',
        marginBottom: u(4),
      },
      cardAddress: {
        fontFamily: FIGMA_FONT.medium,
        fontSize: u(13),
        color: '#8a8a8a',
      },
      deleteButton: {
        padding: u(8),
      },
      scrollArea: {
        flex: 1,
      },
      scrollContent: {
        paddingBottom: u(32),
      },
      iconContainer: {
        width: u(70),
        height: u(70),
        borderRadius: u(15),
        borderWidth: 1,
        borderColor: '#ffe6d5',
        backgroundColor: '#FFF3EE',
        alignItems: 'center',
        justifyContent: 'center',
      },
    });
  }, [insets.top, u]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(470)}
          preserveAspectRatio="none"
          style={{ position: 'absolute', top: 0, left: 0 }}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.content}>
          <View style={styles.headerContainer}>
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={[styles.backButton]}
            >
              <BackArrowIcon width={u(8)} height={u(13)} />
            </Pressable>
            <Text style={styles.title}>Select Location</Text>
            <View style={[styles.searchBar]}>
              <SearchIcon width={u(20)} height={u(20)} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="search for area, street name..."
                placeholderTextColor="#c7c7c7"
                style={styles.searchInput}
                autoCorrect={false}
                autoCapitalize="none"
              />
            </View>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Top Cards Section */}
            <Pressable
              onPress={() => navigation.goBack()}
              style={({ pressed }) => [
                styles.card,
                { opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <View style={styles.iconContainer}>
                <LocationPinOrangeSmall width={u(36.19)} height={u(36)} />
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>Use Current Location</Text>
                <Text style={styles.cardAddress}>14 Victoria Rd, Nottingham, UK</Text>
              </View>
              <ChevronRightBlack width={u(9)} height={u(15)} />
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('SelectLocationMap')}
              style={({ pressed }) => [
                styles.card,
                { opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <View style={styles.iconContainer}>
                <MapIconOrange width={u(35.38)} height={u(36)} />
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>Select On Map</Text>
                <Text style={styles.cardAddress}>Choose Location Manualjy</Text>
              </View>
              <ChevronRightBlack width={u(9)} height={u(15)} />
            </Pressable>

            {/* Recent Locations Section */}
            {filteredRecent.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>
                  Recent <Text style={styles.sectionTitleBold}>Locations</Text>
                </Text>

                {filteredRecent.map((item) => (
                  <View key={item.id} style={[styles.card]}>
                    <View style={styles.iconContainer}>
                      <LocationPinOrangeSmall width={u(36.19)} height={u(36)} />
                    </View>
                    <View style={styles.cardContent}>
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.cardAddress}>{item.address}</Text>
                    </View>
                    <Pressable
                      onPress={() => handleDelete(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${item.address}`}
                      style={styles.deleteButton}
                      hitSlop={8}
                    >
                      <TrashIcon width={u(17)} height={u(18)} />
                    </Pressable>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
