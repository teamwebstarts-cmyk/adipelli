
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { styles } from "./styles";
const { width } = Dimensions.get('window');

const OnboardingScreen = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const navigation = useNavigation<any>();

  const slides = [
    {
      title: "Discover Products Nearby",
      description: "Browse vapes, drinks, snacks, and more from gas stations in your area. Everything you need in one place.",
      gradient: ['#166534', '#14532d'] as const,
      accentColor: '#166534',
      illustration: 'search',
    },
    {
      title: "Real-Time Inventory",
      description: "Check live stock availability before you visit. Save time by knowing exactly what's available.",
      gradient: ['#EC4899', '#DB2777'] as const,
      accentColor: '#EC4899',
      illustration: 'location',
    },
    {
      title: "Discover Deals Near You",
      description: "Find the best deals on your favorite products at nearby gas stations. One trip, everything done.",
      gradient: ['#10B981', '#059669'] as const,
      accentColor: '#10B981',
      illustration: 'time',
    },
  ];

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      const nextIndex = currentSlide + 1;
      setCurrentSlide(nextIndex);
      scrollViewRef.current?.scrollTo({
        x: nextIndex * width,
        animated: true,
      });
    }
  };

  const skipToEnd = () => {
    setCurrentSlide(slides.length - 1);
    scrollViewRef.current?.scrollTo({
      x: (slides.length - 1) * width,
      animated: true,
    });
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const slideIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentSlide(slideIndex);
  };
  const handleGetStarted = async () => {
    console.log("Get Started pressed!");
    try {
      await AsyncStorage.setItem("hasSeenOnboarding", "true");
    } catch (e) {
      console.error("Failed to save onboarding status", e);
    }
    // Navigate to main app screen
    navigation.navigate("sign-in");
  };
  const Illustration1 = () => (
    <View style={styles.illustrationContainer}>
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />
      <View style={[styles.circle, styles.circle3]} />

      <View style={styles.mainIconContainer}>
        <LinearGradient
          colors={['#166534', '#14532d']}
          style={styles.mainIconCircle}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.mainIconText}>🛍️</Text>
        </LinearGradient>
      </View>

      <View style={[styles.productCard, styles.productCard1]}>
        <View style={[styles.productCardInner, { backgroundColor: '#DBEAFE' }]}>
          <Text style={styles.productIcon}>🥤</Text>
        </View>
      </View>

      <View style={[styles.productCard, styles.productCard2]}>
        <View style={[styles.productCardInner, { backgroundColor: '#FEF3C7' }]}>
          <Text style={styles.productIcon}>🍫</Text>
        </View>
      </View>

      <View style={[styles.productCard, styles.productCard3]}>
        <View style={[styles.productCardInner, { backgroundColor: '#FCE7F3' }]}>
          <Text style={styles.productIcon}>💨</Text>
        </View>
      </View>
    </View>
  );

  const Illustration2 = () => (
    <View style={styles.illustrationContainer}>
      <View style={[styles.radarCircle, styles.radar1]} />
      <View style={[styles.radarCircle, styles.radar2]} />
      <View style={[styles.radarCircle, styles.radar3]} />

      <LinearGradient
        colors={['#EC4899', '#DB2777']}
        style={styles.locationIcon}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.locationIconText}>📍</Text>
      </LinearGradient>

      <View style={[styles.stationCard, styles.stationCard1]}>
        <View style={styles.stationCardContent}>
          <View style={styles.stationHeader}>
            <View style={[styles.stationDot, { backgroundColor: '#EC4899' }]} />
            <Text style={styles.stationName}>Shell</Text>
          </View>
          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>Open Now</Text>
          </View>
          <Text style={styles.distance}>0.5 mi away</Text>
        </View>
      </View>

      <View style={[styles.stationCard, styles.stationCard2]}>
        <View style={styles.stationCardContent}>
          <View style={styles.stationHeader}>
            <View style={[styles.stationDot, { backgroundColor: '#EC4899' }]} />
            <Text style={styles.stationName}>BP Station</Text>
          </View>
          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>In Stock</Text>
          </View>
          <Text style={styles.distance}>0.8 mi away</Text>
        </View>
      </View>
    </View>
  );

  const Illustration3 = () => (
    <View style={styles.illustrationContainer}>
      <View style={[styles.circle, styles.circle4]} />
      <View style={[styles.circle, styles.circle5]} />
      <View style={[styles.circle, styles.circle6]} />

      <LinearGradient
        colors={['#10B981', '#059669']}
        style={styles.mainIconCircle}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.mainIconText}>🏷️</Text>
      </LinearGradient>

      <View style={[styles.benefitCard, styles.benefit1]}>
        <Text style={styles.benefitIcon}>🔥</Text>
        <Text style={styles.benefitText}>Hot Deals</Text>
      </View>

      <View style={[styles.benefitCard, styles.benefit2]}>
        <Text style={styles.benefitIcon}>💰</Text>
        <Text style={styles.benefitText}>Save Money</Text>
      </View>

      <View style={[styles.benefitCard, styles.benefit3]}>
        <Text style={styles.benefitIcon}>🎁</Text>
        <Text style={styles.benefitText}>Best Offers</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <View style={styles.pagination}>
          {slides.map((_, index) => (
            <View key={index}>
              {index === currentSlide ? (
                <LinearGradient
                  colors={slides[currentSlide].gradient}
                  style={styles.indicatorActive}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                />
              ) : (
                <View style={styles.indicator} />
              )}
            </View>
          ))}
        </View>
        {currentSlide < slides.length - 1 && (
          <TouchableOpacity onPress={skipToEnd} style={styles.skipBtn}>
            <Text style={[styles.skipBtnText, { color: slides[currentSlide].accentColor }]}>
              Skip
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {slides.map((slide, index) => (
          <View key={index} style={styles.slide}>
            <View style={styles.illustrationWrapper}>
              {index === 0 && <Illustration1 />}
              {index === 1 && <Illustration2 />}
              {index === 2 && <Illustration3 />}
            </View>

            <View style={styles.textContent}>
              <Text style={styles.slideTitle}>{slide.title}</Text>
              <Text style={styles.slideDescription}>{slide.description}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,1)']}
        style={styles.footer}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.35 }}
      >
        <TouchableOpacity
          onPress={currentSlide === slides.length - 1 ? handleGetStarted : nextSlide}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={slides[currentSlide].gradient}
            style={styles.ctaButton}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.ctaButtonText}>
              {currentSlide === slides.length - 1 ? "Get Started" : "Continue"}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
};



export default OnboardingScreen;
