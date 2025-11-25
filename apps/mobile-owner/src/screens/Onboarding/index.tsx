import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { PackageIcon, RefreshIcon, TrendingIcon, ChevronRightIcon } from '../../components/icons/CustomIcons';
import { Slide } from '../../types';
import { styles } from './styles';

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

export default OnboardingScreen;

