import React, { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { SEARCH_EMPTY_LAYOUT } from '@/components/common/emptyStateAssets';
import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

import { SearchScreenBar } from '../searchFigmaUi';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'Search'>;
type SearchRoute = RouteProp<HomeStackParamList, 'Search'>;

export default function SearchScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<SearchRoute>();
  const { u, screenWidth, sx } = useFigmaScale();
  const insets = useSafeAreaInsets();

  const initialQuery = route.params?.initialQuery ?? 'Zenvista Gas';
  const [query, setQuery] = useState(initialQuery);

  const showEmpty = query.trim().length > 0;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleScanner = useCallback(() => {
    navigation.getParent()?.navigate('ScanTab');
  }, [navigation]);

  const styles = useMemo(() => {
    const padX = u(SEARCH_EMPTY_LAYOUT.contentPadX);
    return StyleSheet.create({
      root: {
        flex: 1,
        backgroundColor: FIGMA_COLORS.screenBg,
      },
      headerGradient: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: screenWidth,
        height: u(SEARCH_EMPTY_LAYOUT.headerGradientHeight) + insets.top,
      },
      content: {
        flex: 1,
        paddingHorizontal: padX,
      },
      headerBlock: {
        paddingTop: insets.top + u(16),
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
        fontSize: u(SEARCH_EMPTY_LAYOUT.titleSize),
        lineHeight: u(35),
        color: SEARCH_EMPTY_LAYOUT.titleColor,
        textTransform: 'capitalize',
        marginBottom: u(SEARCH_EMPTY_LAYOUT.searchBarTop),
      },
      scrollContent: {
        flexGrow: 1,
        paddingBottom: insets.bottom + u(32),
      },
      emptyBlock: {
        alignItems: 'center',
        marginTop: u(73),
      },
    });
  }, [insets.top, insets.bottom, screenWidth, u]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(SEARCH_EMPTY_LAYOUT.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={{ position: 'absolute', top: 0, left: 0 }}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <View style={styles.headerBlock}>
              <Pressable
                onPress={handleBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={styles.backButton}
              >
                <BackArrowIcon width={u(8)} height={u(13)} />
              </Pressable>

              <Text style={styles.title}>Search</Text>

              <SearchScreenBar
                u={u}
                value={query}
                onChangeText={setQuery}
                onScannerPress={handleScanner}
                autoFocus
              />
            </View>

            {showEmpty ? (
              <View style={styles.emptyBlock}>
                <FyngoEmptyState u={u} query={query} />
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

    </View>
  );
}
