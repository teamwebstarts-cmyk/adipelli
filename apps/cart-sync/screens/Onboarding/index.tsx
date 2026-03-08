import React, { useState, useRef, useEffect } from "react";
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
  BackHandler,
} from "react-native";

const { width, height } = Dimensions.get("window");
const isSmallScreen = width < 375;
const isLargeScreen = width >= 414;
const rs = (s: number, m: number, l?: number) => isSmallScreen ? s : isLargeScreen ? (l ?? m) : m;

import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

// Custom Icon Components (since lucide-react doesn't work in React Native)
const PackageIcon = ({ size = 70, color = "#8B7FFF" }) => (
  <View
    style={{
      width: size,
      height: size,
      justifyContent: "center",
      alignItems: "center",
    }}
  >
    <View
      style={{
        width: size * 0.8,
        height: size * 0.8,
        borderWidth: 3,
        borderColor: color,
        borderRadius: 8,
      }}
    >
      <View
        style={{
          position: "absolute",
          top: -3,
          left: "25%",
          right: "25%",
          height: 3,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: "40%",
          left: 0,
          right: 0,
          height: 3,
          backgroundColor: color,
        }}
      />
    </View>
  </View>
);

const RefreshIcon = ({ size = 70, color = "#FF8B9E" }) => (
  <View
    style={{
      width: size,
      height: size,
      justifyContent: "center",
      alignItems: "center",
    }}
  >
    <View
      style={{
        width: size * 0.7,
        height: size * 0.7,
        borderWidth: 3,
        borderColor: color,
        borderRadius: size * 0.35,
        borderTopColor: "transparent",
        transform: [{ rotate: "45deg" }],
      }}
    />
    <View
      style={{
        position: "absolute",
        top: size * 0.15,
        right: size * 0.28,
        width: 12,
        height: 12,
        borderTopWidth: 3,
        borderRightWidth: 3,
        borderColor: color,
        transform: [{ rotate: "45deg" }],
      }}
    />
  </View>
);

const TrendingIcon = ({ size = 70, color = "#5EC4FF" }) => (
  <View
    style={{
      width: size,
      height: size,
      justifyContent: "center",
      alignItems: "center",
    }}
  >
    <View style={{ width: size * 0.8, height: size * 0.6 }}>
      <View
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          width: 3,
          height: "40%",
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: "absolute",
          bottom: 0,
          left: "30%",
          width: 3,
          height: "70%",
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: "absolute",
          bottom: 0,
          left: "60%",
          width: 3,
          height: "90%",
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: 5,
          right: 0,
          width: 12,
          height: 12,
          borderTopWidth: 3,
          borderRightWidth: 3,
          borderColor: color,
          transform: [{ rotate: "45deg" }],
        }}
      />
    </View>
  </View>
);

// Chevron Right Icon for Next button
const ChevronRightIcon = ({ size = 24, color = "#FFFFFF" }) => (
  <View
    style={{
      width: size,
      height: size,
      justifyContent: "center",
      alignItems: "center",
    }}
  >
    <View
      style={{
        width: size * 0.6,
        height: size * 0.6,
        borderTopWidth: 3,
        borderRightWidth: 3,
        borderColor: color,
        transform: [{ rotate: "45deg" }],
      }}
    />
  </View>
);

const OnboardingScreen = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef<any>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const navigation = useNavigation<NavProp>();

  // Prevent back navigation to authenticated screens after logout
  // This is critical for security - users should not be able to go back to the app after logging out
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      // If on first slide, exit the app
      // Otherwise, go to previous slide
      if (currentIndex === 0) {
        BackHandler.exitApp();
        return true;
      } else {
        // Go to previous slide
        const prevIndex = currentIndex - 1;
        setCurrentIndex(prevIndex);
        scrollViewRef.current?.scrollTo({
          x: prevIndex * width,
          animated: true,
        });
        return true;
      }
    });

    return () => backHandler.remove();
  }, [currentIndex]);

  const slides = [
    {
      id: 1,
      title: "Manage Store Inventory",
      description:
        "Track all your products in one place with real-time inventory updates and easy management",
      icon: "package",
      color: "#8B7FFF",
      bgColor: "#F0EEFF",
    },
    {
      id: 2,
      title: "Restock Easily",
      description:
        "Quick reorder with just a few taps. Never run out of stock with automated alerts",
      icon: "refresh",
      color: "#FF8B9E",
      bgColor: "#FFF0F3",
    },
    {
      id: 3,
      title: "Smart Insights",
      description:
        "Get intelligent reorder suggestions based on sales trends and inventory patterns",
      icon: "trending",
      color: "#5EC4FF",
      bgColor: "#EFF9FF",
    },
  ];


  // Handle scroll end to update current index based on swipe gesture
  const handleScrollEnd = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const newIndex = Math.round(offsetX / width);
    
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < slides.length) {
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
      
      setCurrentIndex(newIndex);
    }
  };

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      scrollViewRef.current?.scrollTo({
        x: nextIndex * width,
        animated: true,
      });
    }
  };

  const handleSkip = () => {
    navigation.navigate("sign-in");
  };

  const handleGetStarted = () => {
    console.log("Get Started pressed!");
    // Navigate to main app screen
    navigation.navigate("sign-in");
  };

  const renderIcon = (iconType:string, color:string) => {
    switch (iconType) {
      case "package":
        return <PackageIcon size={70} color={color} />;
      case "refresh":
        return <RefreshIcon size={70} color={color} />;
      case "trending":
        return <TrendingIcon size={70} color={color} />;
      default:
        return null;
    }
  };

  const currentSlide = slides[currentIndex];
  const isLastSlide = currentIndex === slides.length - 1;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f0fdf4" />

      {/* Scrollable Content */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={true}
        onMomentumScrollEnd={handleScrollEnd}
        decelerationRate="fast"
        snapToInterval={width}
        snapToAlignment="center"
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
              {/* Illustration Container */}
              <View style={styles.illustrationContainer}>
                <View
                  style={[
                    styles.illustrationCircle,
                    { backgroundColor: slide.bgColor },
                  ]}
                >
                  {/* Decorative circles */}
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

                  {/* Main Icon */}
                  <View style={styles.mainIconContainer}>
                    {renderIcon(slide.icon, slide.color)}
                  </View>

                  {/* Small floating element */}
                  <View style={styles.floatingCard}>
                    <View style={{ transform: [{ scale: 0.35 }] }}>
                      {renderIcon(slide.icon, slide.color)}
                    </View>
                  </View>
                </View>
              </View>

              {/* Content */}
              <View style={styles.textContent}>
                {/* Progress Indicators */}
                <View style={styles.progressContainer}>
                  {slides.map((_, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.progressDot,
                        {
                          width: idx === currentIndex ? 32 : 8,
                          backgroundColor:
                            idx === currentIndex ? slide.color : "#D1D5DB",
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

      {/* Bottom Navigation */}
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
              <ChevronRightIcon size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const circleSize = rs(240, 300, 340);
const iconContainerSize = rs(110, 140, 160);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f0fdf4",
  },
  scrollView: {
    flex: 1,
  },
  slide: {
    flex: 1,
  },
  slideContent: {
    flex: 1,
    paddingHorizontal: rs(22, 30, 36),
    paddingTop: rs(32, 40, 48),
  },
  illustrationContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: rs(28, 40, 48),
  },
  illustrationCircle: {
    width: circleSize,
    height: circleSize,
    borderRadius: circleSize / 2,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  decorCircle1: {
    position: "absolute",
    top: rs(14, 20, 24),
    left: rs(14, 20, 24),
    width: rs(48, 60, 70),
    height: rs(48, 60, 70),
    borderRadius: rs(24, 30, 35),
  },
  decorCircle2: {
    position: "absolute",
    bottom: rs(28, 40, 48),
    right: rs(22, 30, 36),
    width: rs(32, 40, 48),
    height: rs(32, 40, 48),
    borderRadius: rs(16, 20, 24),
  },
  decorCircle3: {
    position: "absolute",
    top: rs(44, 60, 72),
    right: rs(28, 40, 48),
    width: rs(16, 20, 24),
    height: rs(16, 20, 24),
    borderRadius: rs(8, 10, 12),
  },
  mainIconContainer: {
    width: iconContainerSize,
    height: iconContainerSize,
    borderRadius: iconContainerSize / 2,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  floatingCard: {
    position: "absolute",
    top: rs(22, 30, 36),
    right: rs(44, 60, 72),
    backgroundColor: "#FFFFFF",
    padding: rs(9, 12, 14),
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  textContent: {
    paddingBottom: rs(100, 120, 140),
  },
  progressContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: rs(24, 32, 40),
  },
  progressDot: {
    height: rs(6, 8, 10),
    borderRadius: rs(3, 4, 5),
  },
  title: {
    fontSize: rs(24, 28, 32),
    fontWeight: "700",
    textAlign: "center",
    color: "#1F2937",
    marginBottom: rs(12, 16, 20),
    letterSpacing: -0.5,
  },
  description: {
    fontSize: rs(14, 16, 17),
    textAlign: "center",
    color: "#6B7280",
    lineHeight: rs(21, 24, 26),
    paddingHorizontal: rs(6, 10, 16),
  },
  bottomNav: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: rs(22, 30, 36),
    paddingBottom: rs(36, 50, 60),
    paddingTop: rs(16, 20, 24),
  },
  navContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  skipButton: {
    paddingVertical: 12,
    paddingHorizontal: rs(16, 20, 24),
  },
  skipText: {
    fontSize: rs(14, 16, 17),
    fontWeight: "600",
    color: "#6B7280",
  },
  nextButton: {
    width: rs(48, 56, 64),
    height: rs(48, 56, 64),
    borderRadius: rs(24, 28, 32),
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  getStartedButton: {
    paddingVertical: rs(15, 18, 20),
    borderRadius: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  getStartedText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: rs(16, 18, 20),
    fontWeight: "600",
    letterSpacing: 0.5,
  },
});

export default OnboardingScreen;
