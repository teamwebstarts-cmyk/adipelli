
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const OnboardingScreen = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const scrollViewRef = useRef(null);
  const navigation = useNavigation();

  const slides = [
    {
      title: "Discover Products Nearby",
      description: "Browse vapes, drinks, snacks, and more from gas stations in your area. Everything you need in one place.",
      gradient: ['#7C3AED', '#6D28D9'],
      accentColor: '#7C3AED',
      illustration: 'search',
    },
    {
      title: "Real-Time Inventory",
      description: "Check live stock availability before you visit. Save time by knowing exactly what's available.",
      gradient: ['#EC4899', '#DB2777'],
      accentColor: '#EC4899',
      illustration: 'location',
    },
    {
      title: "Shop Smarter, Save More",
      description: "Make informed decisions with real-time pricing and availability. One trip, everything done.",
      gradient: ['#10B981', '#059669'],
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

  const handleScroll = (event) => {
    const slideIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentSlide(slideIndex);
  };
  const handleGetStarted = () => {
    console.log("Get Started pressed!");
    // Navigate to main app screen
    navigation.navigate("Auth");
  };
  const Illustration1 = () => (
    <View style={styles.illustrationContainer}>
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />
      <View style={[styles.circle, styles.circle3]} />
      
      <View style={styles.mainIconContainer}>
        <LinearGradient
          colors={['#7C3AED', '#6D28D9']}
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
        <Text style={styles.mainIconText}>⚡</Text>
      </LinearGradient>

      <View style={[styles.benefitCard, styles.benefit1]}>
        <Text style={styles.benefitIcon}>⏱️</Text>
        <Text style={styles.benefitText}>Save Time</Text>
      </View>

      <View style={[styles.benefitCard, styles.benefit2]}>
        <Text style={styles.benefitIcon}>⛽</Text>
        <Text style={styles.benefitText}>Save Fuel</Text>
      </View>

      <View style={[styles.benefitCard, styles.benefit3]}>
        <Text style={styles.benefitIcon}>🎯</Text>
        <Text style={styles.benefitText}>One Trip</Text>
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

      <View style={styles.footer}>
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
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
  },
  pagination: {
    flexDirection: 'row',
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
  },
  indicatorActive: {
    width: 32,
    height: 8,
    borderRadius: 4,
  },
  skipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  skipBtnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  slide: {
    width: width,
    flex: 1,
  },
  illustrationWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  illustrationContainer: {
    width: 300,
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  circle: {
    position: 'absolute',
    borderRadius: 9999,
  },
  circle1: {
    width: 180,
    height: 180,
    backgroundColor: '#F3E8FF',
    top: 20,
    left: 10,
  },
  circle2: {
    width: 140,
    height: 140,
    backgroundColor: '#E9D5FF',
    top: 40,
    right: 20,
  },
  circle3: {
    width: 120,
    height: 120,
    backgroundColor: '#DDD6FE',
    bottom: 30,
    left: 30,
  },
  circle4: {
    width: 200,
    height: 200,
    backgroundColor: '#D1FAE5',
    top: 20,
    left: 0,
  },
  circle5: {
    width: 160,
    height: 160,
    backgroundColor: '#A7F3D0',
    top: 40,
    right: 10,
  },
  circle6: {
    width: 140,
    height: 140,
    backgroundColor: '#6EE7B7',
    bottom: 40,
    left: 40,
  },
  mainIconContainer: {
    zIndex: 10,
  },
  mainIconCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  mainIconText: {
    fontSize: 52,
  },
  productCard: {
    position: 'absolute',
    zIndex: 5,
  },
  productCard1: {
    top: 50,
    left: 20,
  },
  productCard2: {
    top: 60,
    right: 20,
  },
  productCard3: {
    bottom: 50,
    left: 30,
  },
  productCardInner: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  productIcon: {
    fontSize: 32,
  },
  radarCircle: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 9999,
    top: '50%',
    left: '50%',
  },
  radar1: {
    width: 240,
    height: 240,
    borderColor: '#FBCFE8',
    marginLeft: -120,
    marginTop: -120,
    opacity: 0.3,
  },
  radar2: {
    width: 180,
    height: 180,
    borderColor: '#F9A8D4',
    marginLeft: -90,
    marginTop: -90,
    opacity: 0.5,
  },
  radar3: {
    width: 120,
    height: 120,
    borderColor: '#EC4899',
    marginLeft: -60,
    marginTop: -60,
    opacity: 0.7,
  },
  locationIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  locationIconText: {
    fontSize: 40,
  },
  stationCard: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    zIndex: 5,
  },
  stationCard1: {
    top: 30,
    right: 40,
  },
  stationCard2: {
    bottom: 40,
    left: 30,
  },
  stationCardContent: {
    padding: 14,
    minWidth: 130,
  },
  stationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  stationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stationName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D1FAE5',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 5,
    marginBottom: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#065F46',
  },
  distance: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  benefitCard: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    zIndex: 5,
  },
  benefit1: {
    top: 50,
    left: 20,
  },
  benefit2: {
    top: 70,
    right: 20,
  },
  benefit3: {
    bottom: 60,
    left: 30,
  },
  benefitIcon: {
    fontSize: 20,
  },
  benefitText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  textContent: {
    paddingHorizontal: 32,
    paddingBottom: 160,
    alignItems: 'center',
  },
  slideTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 14,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  slideDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '400',
    paddingHorizontal: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 44,
    backgroundColor: '#FFFFFF',
  },
  ctaButton: {
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

export default OnboardingScreen;
