import React, { useEffect, useMemo } from 'react';
import * as NavigationBar from 'expo-navigation-bar';
import {
  Dimensions,
  Image,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { LinkStoresMarkSvg } from './splash/LinkStoresMarkSvg';

const FIGMA_W = 428;
const FIGMA_H = 926;

const BRAND_X = 93.02227783203125;
const BRAND_Y = 384.83349609375;
const BRAND_W = 241.9554443359375;
const BRAND_H = 156.33297729492188;

const DECORATION_NATURAL_H = 706;
const DECORATION_TOP = 165.16854858398438;

const HOME_PILL_W = 148.37335205078125;
const HOME_PILL_H = 5.706666946411133;
const HOME_BAND_H = 35.3813362121582;
const HOME_PILL_TOP_FROM_BAND = 905.45654296875 - 890.61865234375;

function useSplashMetrics() {
  const { width: winW, height: winH } = useWindowDimensions();
  const screen = Dimensions.get('screen');

  return useMemo(() => {
    const layoutW = Math.max(winW, screen.width);
    const layoutH = Math.max(winH, screen.height);
    const scale = layoutW / FIGMA_W;
    const canvasH = FIGMA_H * scale;
    const canvasTop = (layoutH - canvasH) / 2;
    const androidBleed =
      Platform.OS === 'android' && screen.width > winW + 0.5
        ? screen.width / winW
        : 1;

    return {
      layoutW,
      layoutH,
      scale,
      canvasH,
      canvasTop,
      androidBleed,
      winW,
    };
  }, [winW, winH, screen.width, screen.height]);
}

export default function SplashScreen() {
  const { layoutW, layoutH, scale, canvasH, canvasTop, androidBleed, winW } =
    useSplashMetrics();

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void NavigationBar.setBackgroundColorAsync('#012c23');
    void NavigationBar.setButtonStyleAsync('light');
  }, []);

  const logoW = BRAND_W * scale;

  const bleedTransform =
    androidBleed > 1
      ? ([
        { translateX: -winW / 2 },
        { scaleX: androidBleed },
        { translateX: winW / 2 },
      ] as const)
      : undefined;

  return (
    <View style={[styles.root, { width: layoutW, height: layoutH }]}>
      <View
        style={[
          styles.bleedWrap,
          { width: androidBleed > 1 ? winW : layoutW },
          bleedTransform ? { transform: [...bleedTransform] } : null,
        ]}>
        <View
          style={[
            styles.canvas,
            {
              left: 0,
              top: canvasTop,
              width: layoutW,
              height: canvasH,
            },
          ]}>
          <Image
            accessibilityIgnoresInvertColors
            accessibilityRole="image"
            source={require('../assets/images/splash-hero-figma.png')}
            style={styles.canvasFill}
            resizeMode="cover"
          />

          <View
            pointerEvents="none"
            style={[
              styles.homeBand,
              { height: HOME_BAND_H * scale, paddingTop: HOME_PILL_TOP_FROM_BAND * scale },
            ]}>
            <View
              style={[
                styles.homePill,
                { width: HOME_PILL_W * scale, height: HOME_PILL_H * scale },
              ]}
            />
          </View>

          <LinearGradient
            colors={[
              'rgba(1, 44, 35, 0)',
              'rgba(1, 44, 35, 0.55)',
              'rgba(1, 44, 35, 0.98)',
              '#012c23',
              '#012c23',
            ]}
            end={{ x: 0.5, y: 1 }}
            locations={[0.041491, 0.33723, 0.62517, 0.7471, 1]}
            pointerEvents="none"
            start={{ x: 0.5, y: 0 }}
            style={[styles.gradient, { top: 272 * scale }]}
          />

          <View
            style={[
              styles.brandRegion,
              {
                left: BRAND_X * scale,
                top: BRAND_Y * scale,
                width: BRAND_W * scale,
                minHeight: BRAND_H * scale,
              },
            ]}>
            <LinkStoresMarkSvg width={logoW} />
          </View>

          <Image
            accessibilityIgnoresInvertColors
            source={require('../assets/images/splash-decoration-figma.png')}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: DECORATION_TOP * scale,
              height: DECORATION_NATURAL_H * scale,
            }}
            resizeMode="cover"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#012c23',
    overflow: 'hidden',
  },
  bleedWrap: {
    flex: 1,
    backgroundColor: '#012c23',
    overflow: 'hidden',
  },
  canvas: {
    position: 'absolute',
    overflow: 'hidden',
  },
  canvasFill: {
    ...StyleSheet.absoluteFillObject,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  homeBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  homePill: {
    borderRadius: 100,
    backgroundColor: 'rgba(143, 143, 143, 0.15)',
  },
  brandRegion: {
    position: 'absolute',
    alignItems: 'center',
  },
});
