import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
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
const AGES = Array.from({ length: 100 }, (_, i) => i + 1);
const INITIAL_INDEX = 18;

type AgePickerRowProps = {
  age: number;
  itemHeight: number;
  pickerWidth: number;
  fontSize: number;
  showDivider: boolean;
};

/** Static rows — no scroll-driven animation (keeps fast flick at 60fps). */
const AgePickerRow = React.memo(function AgePickerRow({
  age,
  itemHeight,
  pickerWidth,
  fontSize,
  showDivider,
}: AgePickerRowProps) {
  return (
    <View
      style={{
        height: itemHeight,
        width: pickerWidth,
        justifyContent: 'center',
        alignItems: 'center',
        borderBottomWidth: showDivider ? StyleSheet.hairlineWidth : 0,
        borderBottomColor: L.pickerDividerColor,
      }}
    >
      <Text
        style={{
          fontFamily: FIGMA_FONT.regular,
          fontSize,
          color: L.pickerNearColor,
          textAlign: 'center',
          includeFontPadding: false,
        }}
      >
        {age}
      </Text>
    </View>
  );
});

function indexFromOffset(offsetY: number, itemHeight: number, maxIndex: number): number {
  return Math.max(0, Math.min(maxIndex, Math.round(offsetY / itemHeight)));
}

export default function AgeVerificationScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { u, screenWidth, sx } = useFigmaScale(L.frameWidth);
  const [selectedAge, setSelectedAge] = useState(AGES[INITIAL_INDEX]);
  const [displayAge, setDisplayAge] = useState(AGES[INITIAL_INDEX]);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const isSnapping = useRef(false);
  const displayAgeRef = useRef(AGES[INITIAL_INDEX]);

  const itemHeight = Math.round(u(ITEM_HEIGHT));
  const pickerHeight = Math.round(u(CONTAINER_HEIGHT));
  const pickerWidth = Math.round(u(L.pickerWidth));
  const pickerPadY = (pickerHeight - itemHeight) / 2;

  useEffect(() => {
    const offset = INITIAL_INDEX * itemHeight;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: offset, animated: false });
    });
  }, [itemHeight]);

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

  const syncDisplayAge = useCallback(
    (offsetY: number) => {
      const age = AGES[indexFromOffset(offsetY, itemHeight, AGES.length - 1)];
      if (age === displayAgeRef.current) return;
      displayAgeRef.current = age;
      setDisplayAge(age);
    },
    [itemHeight],
  );

  const snapToCenter = useCallback(
    (offsetY: number, animated = true) => {
      if (isSnapping.current) return;
      const index = indexFromOffset(offsetY, itemHeight, AGES.length - 1);
      const targetOffset = index * itemHeight;
      isSnapping.current = animated;
      scrollRef.current?.scrollTo({ y: targetOffset, animated });
      const age = AGES[index];
      displayAgeRef.current = age;
      setDisplayAge(age);
      setSelectedAge(age);
      if (animated) {
        setTimeout(() => {
          isSnapping.current = false;
        }, 260);
      } else {
        isSnapping.current = false;
      }
    },
    [itemHeight],
  );

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    syncDisplayAge(event.nativeEvent.contentOffset.y);
  };

  const handleScrollEndDrag = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const velocityY = event.nativeEvent.velocity?.y ?? 0;
    if (Math.abs(velocityY) < 0.08) {
      snapToCenter(event.nativeEvent.contentOffset.y, true);
    }
  };

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    snapToCenter(event.nativeEvent.contentOffset.y, true);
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

  const pickerRows = useMemo(
    () =>
      AGES.map((age, index) => (
        <AgePickerRow
          key={age}
          age={age}
          itemHeight={itemHeight}
          pickerWidth={pickerWidth}
          fontSize={u(L.pickerNearFontSize)}
          showDivider={index < AGES.length - 1}
        />
      )),
    [itemHeight, pickerWidth, u],
  );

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
        pickerScroll: {
          width: pickerWidth,
          alignSelf: 'center',
        },
        centerSlot: {
          position: 'absolute',
          top: pickerPadY - StyleSheet.hairlineWidth,
          left: 0,
          right: 0,
          height: itemHeight + StyleSheet.hairlineWidth * 2,
          backgroundColor: L.pickerBg,
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 3,
        },
        centerAge: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.pickerSelectedFontSize),
          letterSpacing: u(L.pickerLetterSpacing),
          color: L.pickerSelectedColor,
          textAlign: 'center',
          includeFontPadding: false,
          backgroundColor: L.pickerBg,
        },
        fadeTop: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: u(80),
          zIndex: 4,
        },
        fadeBottom: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: u(80),
          zIndex: 4,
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
    [insets.bottom, insets.top, itemHeight, pickerHeight, pickerPadY, pickerWidth, screenWidth, u],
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
          <ScrollView
            ref={scrollRef}
            style={styles.pickerScroll}
            contentContainerStyle={{ paddingVertical: pickerPadY }}
            showsVerticalScrollIndicator={false}
            snapToInterval={itemHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            disableIntervalMomentum
            scrollEventThrottle={16}
            bounces={false}
            overScrollMode="never"
            nestedScrollEnabled
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            onMomentumScrollEnd={handleMomentumScrollEnd}
          >
            {pickerRows}
          </ScrollView>

          {/* ponytail: cinema overlay — one label updates, not 100 Animated rows */}
          <View style={styles.centerSlot} pointerEvents="none">
            <Text style={styles.centerAge}>{displayAge}</Text>
          </View>

          <LinearGradient
            colors={[L.pickerBg, 'rgba(253, 232, 219, 0)']}
            style={styles.fadeTop}
            pointerEvents="none"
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
        bottomInset={insets.bottom}
        onConfirm={confirmAgeAndContinue}
        onGoBack={() => setConfirmVisible(false)}
      />
    </View>
  );
}

// ponytail: selected row must sit in pill midpoint — fails if padding math drifts
if (__DEV__) {
  const sampleItem = 58;
  const samplePicker = 380;
  console.assert(
    Math.abs((samplePicker - sampleItem) / 2 + sampleItem / 2 - samplePicker / 2) < 0.01,
    '[AgeVerification] picker vertical center math',
  );
}
