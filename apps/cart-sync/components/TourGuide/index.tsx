import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Dimensions,
  Animated,
  ScrollView,
  Platform,
} from 'react-native';
import { X, ChevronRight, ChevronLeft } from 'lucide-react-native';
import { styles } from './styles';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface TourStep {
  id: string;
  title: string;
  description: string;
  targetRef?: React.RefObject<View | null>;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  offset?: { x: number; y: number };
}

interface TourGuideProps {
  steps: TourStep[];
  visible: boolean;
  onComplete: () => void;
  onSkip?: () => void;
}

export const TourGuide: React.FC<TourGuideProps> = ({
  steps,
  visible,
  onComplete,
  onSkip,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetLayout, setTargetLayout] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  const currentStepData = steps[currentStep];
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === steps.length - 1;

  useEffect(() => {
    if (visible) {
      setCurrentStep(0);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.9);
    }
  }, [visible]);

  useEffect(() => {
    if (visible && currentStepData?.targetRef?.current) {
      // Use setTimeout to ensure the component is fully rendered before measuring
      const timer = setTimeout(() => {
        measureTarget();
      }, 100);
      return () => clearTimeout(timer);
    } else if (visible && !currentStepData?.targetRef) {
      // If no target ref, center the tooltip
      setTargetLayout({
        x: SCREEN_WIDTH / 2,
        y: SCREEN_HEIGHT / 2,
        width: 0,
        height: 0,
      });
    }
  }, [visible, currentStep, currentStepData]);

  const measureTarget = () => {
    if (currentStepData?.targetRef?.current) {
      try {
        currentStepData.targetRef.current.measureInWindow((x, y, width, height) => {
          // Ensure valid measurements
          if (width > 0 && height > 0 && x >= 0 && y >= 0) {
            setTargetLayout({ x, y, width, height });
          } else {
            // Retry measurement if invalid
            setTimeout(() => {
              if (currentStepData?.targetRef?.current) {
                currentStepData.targetRef.current.measureInWindow((x2, y2, width2, height2) => {
                  if (width2 > 0 && height2 > 0) {
                    setTargetLayout({ x: x2, y: y2, width: width2, height: height2 });
                  }
                });
              }
            }, 200);
          }
        });
      } catch (error) {
        console.error('[TourGuide] Error measuring target:', error);
        // Fallback to center if measurement fails
        setTargetLayout({
          x: SCREEN_WIDTH / 2,
          y: SCREEN_HEIGHT / 2,
          width: 0,
          height: 0,
        });
      }
    } else {
      // If no target, center the tooltip
      setTargetLayout({
        x: SCREEN_WIDTH / 2,
        y: SCREEN_HEIGHT / 2,
        width: 0,
        height: 0,
      });
    }
  };

  const handleNext = () => {
    if (isLastStep) {
      handleComplete();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.9,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setCurrentStep((prev) => prev + 1);
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 8,
            tension: 40,
            useNativeDriver: true,
          }),
        ]).start();
      });
    }
  };

  const handlePrevious = () => {
    if (!isFirstStep) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.9,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setCurrentStep((prev) => prev - 1);
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 8,
            tension: 40,
            useNativeDriver: true,
          }),
        ]).start();
      });
    }
  };

  const handleComplete = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onComplete();
    });
  };

  const handleSkip = () => {
    if (onSkip) {
      onSkip();
    }
    handleComplete();
  };

  if (!visible || !currentStepData) return null;

  const position = currentStepData.position || 'bottom';
  const offset = currentStepData.offset || { x: 0, y: 0 };

  // Calculate tooltip position based on target layout
  let tooltipX = SCREEN_WIDTH / 2;
  let tooltipY = SCREEN_HEIGHT / 2;

  if (targetLayout) {
    switch (position) {
      case 'top':
        tooltipX = targetLayout.x + targetLayout.width / 2 + offset.x;
        tooltipY = targetLayout.y - 20 + offset.y;
        break;
      case 'bottom':
        tooltipX = targetLayout.x + targetLayout.width / 2 + offset.x;
        tooltipY = targetLayout.y + targetLayout.height + 20 + offset.y;
        break;
      case 'left':
        tooltipX = targetLayout.x - 20 + offset.x;
        tooltipY = targetLayout.y + targetLayout.height / 2 + offset.y;
        break;
      case 'right':
        tooltipX = targetLayout.x + targetLayout.width + 20 + offset.x;
        tooltipY = targetLayout.y + targetLayout.height / 2 + offset.y;
        break;
      case 'center':
        tooltipX = SCREEN_WIDTH / 2 + offset.x;
        tooltipY = SCREEN_HEIGHT / 2 + offset.y;
        break;
    }
  }

  // Ensure tooltip stays within screen bounds
  const tooltipWidth = SCREEN_WIDTH - 40;
  const tooltipLeft = Math.max(20, Math.min(tooltipX - tooltipWidth / 2, SCREEN_WIDTH - tooltipWidth - 20));
  const tooltipTop = Math.max(20, Math.min(tooltipY, SCREEN_HEIGHT - 200));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleSkip}
    >
      <View style={styles.overlay}>
        {/* Highlight overlay with cutout */}
        {targetLayout && (
          <View style={styles.highlightContainer}>
            <View
              style={[
                styles.highlightTop,
                { height: targetLayout.y },
              ]}
            />
            <View style={styles.highlightRow}>
              <View
                style={[
                  styles.highlightLeft,
                  { width: targetLayout.x },
                ]}
              />
              <View
                style={[
                  styles.highlightCutout,
                  {
                    width: targetLayout.width + 16,
                    height: targetLayout.height + 16,
                    borderRadius: 12,
                  },
                ]}
              />
              <View
                style={[
                  styles.highlightRight,
                  {
                    width: SCREEN_WIDTH - targetLayout.x - targetLayout.width,
                  },
                ]}
              />
            </View>
            <View
              style={[
                styles.highlightBottom,
                {
                  height:
                    SCREEN_HEIGHT - targetLayout.y - targetLayout.height,
                },
              ]}
            />
          </View>
        )}

        {/* Tooltip */}
        <Animated.View
          style={[
            styles.tooltip,
            {
              left: tooltipLeft,
              top: tooltipTop,
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <View style={styles.tooltipContent}>
            <View style={styles.tooltipHeader}>
              <View style={styles.stepIndicator}>
                <Text style={styles.stepIndicatorText}>
                  {currentStep + 1} / {steps.length}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleSkip}
                style={styles.closeButton}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <X color="#6B7280" size={20} />
              </TouchableOpacity>
            </View>

            <Text style={styles.tooltipTitle}>{currentStepData.title}</Text>
            <Text style={styles.tooltipDescription}>
              {currentStepData.description}
            </Text>

            <View style={styles.tooltipFooter}>
              {!isFirstStep && (
                <TouchableOpacity
                  onPress={handlePrevious}
                  style={styles.navButton}
                >
                  <ChevronLeft color="#7C3AED" size={20} />
                  <Text style={styles.navButtonText}>Previous</Text>
                </TouchableOpacity>
              )}
              <View style={styles.footerSpacer} />
              <TouchableOpacity
                onPress={handleNext}
                style={styles.nextButton}
              >
                <Text style={styles.nextButtonText}>
                  {isLastStep ? 'Got it!' : 'Next'}
                </Text>
                {!isLastStep && (
                  <ChevronRight color="#FFFFFF" size={20} />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};
