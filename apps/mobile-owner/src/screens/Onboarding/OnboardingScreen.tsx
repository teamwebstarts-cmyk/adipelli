import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  StyleSheet,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { PackageIcon, RefreshIcon, TrendingIcon, ChevronRightIcon } from '../../components/icons/CustomIcons';
import { Slide } from '../../types';

const { width } = Dimensions.get('window');

const OnboardingScreen: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const router = useRouter();

  const slides: Slide[] = [
    {
      id: 1,
      title: 'Manage Store Inventory',
      description: 'Track all your products in one place with real-time inventory updates and easy management',
      icon: 'package',
      color: '#8B7FFF',
      bgColor: '#F0EEFF',
    },
    {
      id: 2,
      title: 'Restock Easily',
      description: 'Quick reorder with just a few taps. Never run out of stock with automated alerts',
      icon: 'refresh',
      color: '#FF8B9E',
      bgColor: '#FFF0F3',
    },
    {
      id: 3,
      title: 'Smart Insights',
      description: 'Get intelligent reorder suggestions based on sales trends and inventory patterns',
      icon: 'trending',
      color: '#5EC4FF',
      bgColor: '#EFF9FF',
    },
  ];

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();

      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      scrollViewRef.current?.scrollTo({
        x: width * nextIndex,
        animated: true,
      });
    }
  };

  const handleSkip = () => {
    const lastIndex = slides.length - 1;
    setCurrentIndex(lastIndex);
    scrollViewRef.current?.scrollTo({
      x: width * lastIndex,
      animated: true,
    });
  };

  const handleGetStarted = () => {
    router.replace('/auth/login');
  };

  const renderIcon = (iconType: Slide['icon'], color: string) => {
    switch (iconType) {
      case 'package':
        return <PackageIcon size={70} color={color} />;
      case 'refresh':
        return <RefreshIcon size={70} color={color} />;
      case 'trending':
        return <TrendingIcon size={70} color={color} />;
      default:
        return null;
    }
  };

  const currentSlide = slides[currentIndex];
  const isLastSlide = currentIndex === slides.length - 1;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F3FF" />
      
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        style={styles.scrollView}
      >
        {slides.map((slide, index) => (
          <View key={slide.id} style={[styles.slide, { width }]}>
            <Animated.View
              style={[
                styles.slideContent,
                { opacity: index === currentIndex ? fadeAnim : 0.3 },
              ]}
            >
              <View style={styles.illustrationContainer}>
                <View
                  style={[
                    styles.illustrationCircle,
                    { backgroundColor: slide.bgColor },
                  ]}
                >
                  <View
                    style={[
                      styles.decorCircle1,
                      { backgroundColor: slide.color, opacity: 0.3 },
                    ]}
                  />
                  <View
                    style={[
                      styles.decorCircle2,
                      { backgroundColor: slide.color, opacity: 0.2 },
                    ]}
                  />
                  <View
                    style={[
                      styles.decorCircle3,
                      { backgroundColor: slide.color, opacity: 0.4 },
                    ]}
                  />

                  <View style={styles.mainIconContainer}>
                    {renderIcon(slide.icon, slide.color)}
                  </View>

                  <View style={styles.floatingCard}>
                    <View style={{ transform: [{ scale: 0.35 }] }}>
                      {renderIcon(slide.icon, slide.color)}
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.textContent}>
                <View style={styles.progressContainer}>
                  {slides.map((_, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.progressDot,
                        {
                          width: idx === currentIndex ? 32 : 8,
                          backgroundColor:
                            idx === currentIndex ? slide.color : '#D1D5DB',
                        },
                      ]}
                    />
                  ))}
                </View>

                <Text style={styles.title}>{slide.title}</Text>
                <Text style={styles.description}>{slide.description}</Text>
              </View>
            </Animated.View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottomNav}>
        {isLastSlide ? (
          <TouchableOpacity
            onPress={handleGetStarted}
            style={[
              styles.getStartedButton,
              { backgroundColor: currentSlide.color },
            ]}
            activeOpacity={0.8}
          >
            <Text style={styles.getStartedText}>Get Started</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.navContainer}>
            <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleNext}
              style={[
                styles.nextButton,
                { backgroundColor: currentSlide.color },
              ]}
              activeOpacity={0.8}
            >
              <ChevronRightIcon size={32} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F3FF',
  },
  scrollView: {
    flex: 1,
  },
  slide: {
    flex: 1,
  },
  slideContent: {
    flex: 1,
    paddingHorizontal: 30,
    paddingTop: 40,
  },
  illustrationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  illustrationCircle: {
    width: 300,
    height: 300,
    borderRadius: 150,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  decorCircle1: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  decorCircle2: {
    position: 'absolute',
    bottom: 40,
    right: 30,
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  decorCircle3: {
    position: 'absolute',
    top: 60,
    right: 40,
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  mainIconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  floatingCard: {
    position: 'absolute',
    top: 30,
    right: 60,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  textContent: {
    paddingBottom: 120,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 32,
  },
  progressDot: {
    height: 8,
    borderRadius: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    color: '#1F2937',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    color: '#6B7280',
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 30,
    paddingBottom: 50,
    paddingTop: 20,
  },
  navContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skipButton: {
    padding: 12,
  },
  skipText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '500',
  },
  nextButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  getStartedButton: {
    paddingVertical: 18,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  getStartedText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});

export default OnboardingScreen;

