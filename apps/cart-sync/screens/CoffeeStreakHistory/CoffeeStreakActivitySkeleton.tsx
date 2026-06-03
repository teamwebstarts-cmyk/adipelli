import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { ProductDetailShadowCard } from "../Inventory/ProductDetailShadowCard";
import { CS_FIGMA, csU } from "../CoffeeStreakProgram/coffeeStreakFigmaTheme";

type Props = {
  sx: number;
};

export function CoffeeStreakActivitySkeleton({ sx }: Props) {
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.0,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulseAnim]);

  const animatedStyle = {
    opacity: pulseAnim,
  };

  const renderSkeletonRow = (index: number) => {
    const radius = csU(10, sx);
    const avatar = csU(45, sx);
    const marginTop = index === 0 ? csU(4, sx) : csU(12, sx);

    return (
      <ProductDetailShadowCard
        key={index}
        shadow="soft"
        sx={sx}
        style={{ alignSelf: "stretch", marginTop }}
        surfaceStyle={[
          styles.cardSurface,
          {
            borderRadius: radius,
            borderColor: CS_FIGMA.cardBorder,
            minHeight: csU(98, sx),
          },
        ]}
      >
        <View style={[styles.rowInner, { paddingHorizontal: csU(15, sx), paddingVertical: csU(18, sx) }]}>
          {/* Avatar Ring Skeleton */}
          <View
            style={[
              styles.avatarRingPlaceholder,
              {
                width: avatar,
                height: avatar,
                borderRadius: csU(8, sx),
                marginRight: csU(15, sx),
              },
            ]}
          >
            <Animated.View
              style={[
                styles.avatarPlaceholder,
                animatedStyle,
                {
                  borderRadius: csU(8, sx),
                },
              ]}
            />
          </View>

          {/* Body Skeleton */}
          <View style={styles.body}>
            <Animated.View
              style={[
                styles.linePlaceholder,
                animatedStyle,
                {
                  width: "55%",
                  height: csU(18, sx),
                  borderRadius: csU(4, sx),
                  marginBottom: csU(8, sx),
                },
              ]}
            />
            <Animated.View
              style={[
                styles.linePlaceholder,
                animatedStyle,
                {
                  width: "70%",
                  height: csU(14, sx),
                  borderRadius: csU(4, sx),
                  marginBottom: csU(6, sx),
                },
              ]}
            />
            <Animated.View
              style={[
                styles.linePlaceholder,
                animatedStyle,
                {
                  width: "35%",
                  height: csU(12, sx),
                  borderRadius: csU(4, sx),
                },
              ]}
            />
          </View>

          {/* Right Content Skeleton */}
          <View style={styles.rightContent}>
            <Animated.View
              style={[
                styles.badgePlaceholder,
                animatedStyle,
                {
                  width: csU(60, sx),
                  height: csU(20, sx),
                  borderRadius: csU(6, sx),
                },
              ]}
            />
          </View>
        </View>
      </ProductDetailShadowCard>
    );
  };

  return (
    <View style={styles.container}>
      {/* Title / kicker header placeholder */}
      <View style={[styles.headerPlaceholderWrap, { paddingTop: csU(12, sx), paddingBottom: csU(14, sx) }]}>
        <Animated.View
          style={[
            styles.headerTitlePlaceholder,
            animatedStyle,
            {
              width: csU(120, sx),
              height: csU(18, sx),
              borderRadius: csU(4, sx),
            },
          ]}
        />
        <Animated.View
          style={[
            styles.headerTitlePlaceholder,
            animatedStyle,
            {
              width: csU(60, sx),
              height: csU(14, sx),
              borderRadius: csU(4, sx),
            },
          ]}
        />
      </View>

      {/* 3 cards */}
      {renderSkeletonRow(0)}
      {renderSkeletonRow(1)}
      {renderSkeletonRow(2)}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "stretch",
  },
  cardSurface: {
    alignSelf: "stretch",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    overflow: "hidden",
  },
  rowInner: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  avatarRingPlaceholder: {
    backgroundColor: "#F2F4F7",
    overflow: "hidden",
  },
  avatarPlaceholder: {
    flex: 1,
    backgroundColor: "#E4E7EC",
  },
  body: {
    flex: 1,
    minWidth: 0,
    justifyContent: "flex-start",
    paddingTop: 1,
  },
  linePlaceholder: {
    backgroundColor: "#E4E7EC",
  },
  rightContent: {
    marginLeft: 12,
    alignItems: "flex-end",
    justifyContent: "flex-start",
    paddingTop: 2,
  },
  badgePlaceholder: {
    backgroundColor: "#E4E7EC",
  },
  headerPlaceholderWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  headerTitlePlaceholder: {
    backgroundColor: "#E4E7EC",
  },
});
