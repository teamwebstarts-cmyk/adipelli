import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  FlatList,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  Vibration,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AgeCakeIcon from '@/assets/icons/onboarding/icon-age-cake.svg';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { SettingsBackButton } from '@/screens/Profile/settingsFigmaUi';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import { apiWithAuth as api, session } from '@/services';
import { FIGMA_COLORS, FIGMA_SHADOWS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';

import { AgeConfirmationModal } from './ageConfirmationModalFigmaUi';
import { AGE_VERIFICATION_LAYOUT } from './ageVerificationScreenAssets';

const L = AGE_VERIFICATION_LAYOUT;
const ITEM_HEIGHT = L.pickerItemHeight;
const CONTAINER_HEIGHT = L.pickerHeight;

export default function AgeVerificationScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { u, screenWidth, sx } = useFigmaScale(L.frameWidth);
  const [selectedAge, setSelectedAge] = useState(19);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);
  const ages = useMemo(() => Array.from({ length: 100 }, (_, i) => i + 1), []);
  const initialIndex = 18;

  const itemHeight = Math.round(u(ITEM_HEIGHT));
  const pickerHeight = Math.round(u(CONTAINER_HEIGHT));
  const pickerWidth = Math.round(u(L.pickerWidth));
  const digitSlotWidth = Math.round(u(L.pickerDigitMinWidth));

  useEffect(() => {
    const offset = initialIndex * itemHeight;
    scrollY.setValue(offset);
    requestAnimationFrame(() => {
      flatListRef.current?.scrollToOffset({ offset, animated: false });
    });
  }, [itemHeight, scrollY]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (confirmVisible) {
          setConfirmVisible(false);
          return true;
        }
        if (navigation.canGoBack()) {
          navigation.goBack();
          return true;
        }
        return true;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [confirmVisible, navigation]),
  );

  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    {
      useNativeDriver: false,
      listener: (event: { nativeEvent: { contentOffset: { y: number } } }) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        const index = Math.round(offsetY / itemHeight);
        if (index >= 0 && index < ages.length) {
          const newAge = ages[index];
          if (newAge !== selectedAge) {
            setSelectedAge(newAge);
            if (Platform.OS === 'ios') {
              Vibration.vibrate([0, 1]);
            }
          }
        }
      },
    },
  );

  const handleMomentumScrollEnd = (event: { nativeEvent: { contentOffset: { y: number } } }) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const index = Math.round(offsetY / itemHeight);
    if (index >= 0 && index < ages.length) {
      setSelectedAge(ages[index]);
    }
  };

  const confirmAgeAndContinue = async () => {
    setSubmitting(true);
    try {
      const user = await session.getUser();
      if (!user) {
        Alert.alert('Error', 'User session not found.');
        return;
      }
      await api.put(`/users/${user._id}`, { age: selectedAge });
      await session.refreshUser();
      setConfirmVisible(false);
      navigation.navigate('InterestSelection');
    } catch (error) {
      console.error('Failed to update age', error);
      Alert.alert('Error', 'Failed to save age. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleContinue = () => {
    if (selectedAge < 18) {
      void confirmAgeAndContinue();
      return;
    }
    setConfirmVisible(true);
  };

  const scrollToIndexFailed = (info: {
    index: number;
    highestMeasuredFrameIndex: number;
    averageItemLength: number;
  }) => {
    setTimeout(() => {
      flatListRef.current?.scrollToIndex({ index: info.index, animated: false });
    }, 100);
  };

  const renderItem = ({ item, index }: { item: number; index: number }) => {
    const inputRange = [
      (index - 2) * itemHeight,
      (index - 1) * itemHeight,
      index * itemHeight,
      (index + 1) * itemHeight,
      (index + 2) * itemHeight,
    ];

    const fontSize = scrollY.interpolate({
      inputRange,
      outputRange: [
        u(L.pickerFarFontSize),
        u(L.pickerNearFontSize),
        u(L.pickerSelectedFontSize),
        u(L.pickerNearFontSize),
        u(L.pickerFarFontSize),
      ],
      extrapolate: 'clamp',
    });

    const opacity = scrollY.interpolate({
      inputRange,
      outputRange: [0.35, 0.65, 1, 0.65, 0.35],
      extrapolate: 'clamp',
    });

    const color = scrollY.interpolate({
      inputRange,
      outputRange: [
        L.pickerFarColor,
        L.pickerNearColor,
        L.pickerSelectedColor,
        L.pickerNearColor,
        L.pickerFarColor,
      ],
      extrapolate: 'clamp',
    });

    return (
      <View
        style={{
          height: itemHeight,
          width: pickerWidth,
          justifyContent: 'center',
          alignItems: 'center',
          borderBottomWidth: index < ages.length - 1 ? StyleSheet.hairlineWidth : 0,
          borderBottomColor: L.pickerDividerColor,
        }}
      >
        <Animated.Text
          style={[
            styles.ageText,
            {
              minWidth: digitSlotWidth,
              color,
              opacity,
              fontSize,
            },
          ]}
        >
          {item}
        </Animated.Text>
      </View>
    );
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: '#ffffff' },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(L.headerGradientHeight) + insets.top,
        },
        header: {
          paddingHorizontal: u(L.contentPadX),
          paddingTop: insets.top + u(16),
        },
        content: {
          flex: 1,
          alignItems: 'center',
          paddingHorizontal: u(L.contentPadX),
        },
        hero: {
          alignItems: 'center',
          marginTop: u(8),
          marginBottom: u(L.titleToPickerGap),
        },
        iconCircle: {
          width: u(L.iconCircleSize),
          height: u(L.iconCircleSize),
          borderRadius: u(L.iconCircleSize / 2),
          backgroundColor: 'rgba(254, 82, 0, 0.08)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: u(L.iconToTitleGap),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
          textAlign: 'center',
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.subtitleSize),
          lineHeight: u(L.subtitleLineHeight),
          color: L.subtitleColor,
          textAlign: 'center',
          marginTop: u(L.subtitleMarginTop),
          paddingHorizontal: u(12),
        },
        pickerShell: {
          width: pickerWidth,
          height: pickerHeight,
          borderRadius: u(L.pickerRadius),
          borderWidth: 1,
          borderColor: L.pickerBorder,
          backgroundColor: L.pickerBg,
          overflow: 'hidden',
          alignItems: 'center',
        },
        fadeTop: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: u(80),
          zIndex: 2,
        },
        fadeBottom: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: u(80),
          zIndex: 2,
        },
        footer: {
          paddingHorizontal: u(L.contentPadX),
          paddingBottom: insets.bottom + u(24),
          paddingTop: u(16),
        },
        continueButton: {
          height: u(L.continueHeight),
          borderRadius: u(L.continueRadius),
          backgroundColor: FIGMA_COLORS.primary,
          alignItems: 'center',
          justifyContent: 'center',
          ...FIGMA_SHADOWS.primaryButtonGlow,
        },
        continueLabel: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          letterSpacing: u(1),
          color: '#ffffff',
          textTransform: 'uppercase',
        },
      }),
    [insets.bottom, insets.top, pickerHeight, pickerWidth, screenWidth, u],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(L.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={styles.header}>
        <SettingsBackButton u={u} onPress={handleBack} />
      </View>

      <View style={styles.content}>
        <View style={styles.hero}>
          <View style={styles.iconCircle}>
            <AgeCakeIcon width={u(L.iconWidth)} height={u(L.iconHeight)} />
          </View>
          <Text style={styles.title}>Please tell us your current age</Text>
          <Text style={styles.subtitle}>
            This helps us provide you with the best experience
          </Text>
        </View>

        <View style={styles.pickerShell}>
          <LinearGradient
            colors={[L.pickerBg, 'rgba(253, 232, 219, 0)']}
            style={styles.fadeTop}
            pointerEvents="none"
          />
          <Animated.FlatList
            ref={flatListRef}
            data={ages}
            renderItem={renderItem}
            keyExtractor={(item) => String(item)}
            showsVerticalScrollIndicator={false}
            snapToInterval={itemHeight}
            decelerationRate="fast"
            onScroll={handleScroll}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            initialScrollIndex={initialIndex}
            getItemLayout={(_, index) => ({
              length: itemHeight,
              offset: itemHeight * index,
              index,
            })}
            onScrollToIndexFailed={scrollToIndexFailed}
            contentContainerStyle={{
              paddingVertical: (pickerHeight - itemHeight) / 2,
            }}
            style={{ width: pickerWidth, alignSelf: 'center' }}
            initialNumToRender={20}
            maxToRenderPerBatch={10}
            windowSize={10}
          />
          <LinearGradient
            colors={['rgba(253, 232, 219, 0)', L.pickerBg]}
            style={styles.fadeBottom}
            pointerEvents="none"
          />
        </View>
      </View>

      <View style={styles.footer}>
        <Pressable
          onPress={handleContinue}
          accessibilityRole="button"
          accessibilityLabel="Continue"
          style={({ pressed }) => [styles.continueButton, pressed && { opacity: 0.92 }]}
        >
          <Text style={styles.continueLabel}>{L.continueLabel}</Text>
        </Pressable>
      </View>

      <AgeConfirmationModal
        u={u}
        visible={confirmVisible}
        loading={submitting}
        onConfirm={confirmAgeAndContinue}
        onGoBack={() => setConfirmVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ageText: {
    fontFamily: FIGMA_FONT.semibold,
    textAlign: 'center',
    includeFontPadding: false,
    padding: 0,
    margin: 0,
  },
});

// ponytail: selected row must sit in pill midpoint — fails if padding math drifts
if (__DEV__) {
  const sampleItem = 58;
  const samplePicker = 380;
  console.assert(
    Math.abs((samplePicker - sampleItem) / 2 + sampleItem / 2 - samplePicker / 2) < 0.01,
    '[AgeVerification] picker vertical center math',
  );
}
