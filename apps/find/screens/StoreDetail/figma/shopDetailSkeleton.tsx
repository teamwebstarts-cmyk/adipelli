import React from 'react';
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FyngoShimmerBone } from '@/components/skeleton/FyngoShimmer';
import { ShopDetailProductsSkeleton } from '@/components/skeleton/FyngoScreenSkeletons';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';

import { ShopDetailHeroHeader } from './shopDetailFigmaUi';
import { SHOP_DETAIL_LAYOUT } from './shopDetailScreenAssets';

type ShopDetailScreenSkeletonProps = {
  u: (n: number) => number;
  sx: number;
  screenWidth: number;
  topInset: number;
  bottomInset: number;
  onBack: () => void;
};

export function ShopDetailScreenSkeleton({
  u,
  sx,
  screenWidth,
  topInset,
  bottomInset,
  onBack,
}: ShopDetailScreenSkeletonProps) {
  const L = SHOP_DETAIL_LAYOUT;
  const padX = u(L.contentPadX);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomInset + u(16) }}
      >
        <View style={{ width: screenWidth, height: u(L.heroHeight), backgroundColor: '#000' }}>
          <FyngoShimmerBone
            width={screenWidth}
            height={u(L.heroHeight)}
            borderRadius={0}
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.71)', 'rgba(0,0,0,0)']}
            style={[styles.heroOverlay, { height: u(L.heroOverlayHeight) }]}
          />
          <ShopDetailHeroHeader
            u={u}
            topInset={topInset}
            favorited={false}
            onBack={onBack}
          />
          <View
            style={{
              position: 'absolute',
              top: u(L.carouselDotsTop),
              alignSelf: 'center',
              left: 0,
              right: 0,
              alignItems: 'center',
            }}
          >
            <FyngoShimmerBone
              width={u(L.carouselDotsWidth)}
              height={u(L.carouselDotsHeight)}
              borderRadius={u(4)}
            />
          </View>
        </View>

        <View style={{ backgroundColor: '#ffffff' }}>
        <View style={{ paddingHorizontal: padX, marginTop: u(L.categoryMarginTop) }}>
          <FyngoShimmerBone width={u(72)} height={u(14)} borderRadius={u(4)} />
          <FyngoShimmerBone
            width="78%"
            height={u(28)}
            borderRadius={u(6)}
            style={{ marginTop: u(L.categoryToTitleGap) }}
          />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: u(L.addressMarginTop),
              gap: u(L.addressIconGap),
            }}
          >
            <FyngoShimmerBone width={u(13)} height={u(16)} borderRadius={u(4)} />
            <FyngoShimmerBone width="55%" height={u(16)} borderRadius={u(4)} style={{ flex: 1 }} />
            <FyngoShimmerBone
              width={u(L.openBadgeMinWidth)}
              height={u(L.openBadgeHeight)}
              borderRadius={u(L.openBadgeRadius)}
            />
          </View>
        </View>

        <View style={{ marginTop: u(L.statsMarginTop) }}>
          <FyngoShimmerBone width={screenWidth} height={1} borderRadius={0} />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-around',
              height: u(L.statsHeight),
              paddingHorizontal: padX,
            }}
          >
            {[0, 1, 2].map((index) => (
              <React.Fragment key={index}>
                {index > 0 ? (
                  <FyngoShimmerBone width={1} height={u(40)} borderRadius={0} />
                ) : null}
                <View style={{ alignItems: 'center', gap: u(6) }}>
                  <FyngoShimmerBone width={u(56)} height={u(12)} borderRadius={u(4)} />
                  <FyngoShimmerBone width={u(48)} height={u(18)} borderRadius={u(4)} />
                </View>
              </React.Fragment>
            ))}
          </View>
          <FyngoShimmerBone width={screenWidth} height={1} borderRadius={0} />
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: padX,
            marginTop: u(L.actionsMarginTop),
            gap: u(12),
          }}
        >
          <FyngoShimmerBone
            width={u(L.directionsWidth)}
            height={u(L.directionsHeight)}
            borderRadius={u(L.directionsRadius)}
          />
          <FyngoShimmerBone
            width={u(L.shareButtonWidth)}
            height={u(L.shareButtonHeight)}
            borderRadius={u(L.shareButtonRadius)}
          />
        </View>
        </View>

        <View style={{ paddingHorizontal: padX, marginTop: u(L.rewardsMarginTop) }}>
          <FyngoShimmerBone
            width={u(L.rewardsWidth)}
            height={u(L.rewardsHeight)}
            borderRadius={u(L.rewardsRadius)}
          />
        </View>

        <View
          style={{
            marginTop: u(L.productsSheetMarginTop),
            borderTopLeftRadius: u(L.productsSheetRadius),
            borderTopRightRadius: u(L.productsSheetRadius),
            backgroundColor: '#ffffff',
            paddingBottom: u(24),
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: padX,
              marginTop: u(L.productsHeaderMarginTop),
            }}
          >
            <FyngoShimmerBone width={u(120)} height={u(22)} borderRadius={u(6)} />
            <View style={{ flexDirection: 'row', gap: u(8) }}>
              <FyngoShimmerBone width={u(32)} height={u(32)} borderRadius={u(8)} />
              <FyngoShimmerBone width={u(32)} height={u(32)} borderRadius={u(8)} />
            </View>
          </View>

          <View style={{ paddingHorizontal: padX, marginTop: u(L.searchMarginTop) }}>
            <FyngoShimmerBone
              width={u(L.contentWidth)}
              height={u(52)}
              borderRadius={u(12)}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: padX,
              marginTop: u(L.filterMarginTop),
              gap: u(10),
              flexDirection: 'row',
            }}
          >
            {[0, 1, 2, 3].map((index) => (
              <FyngoShimmerBone
                key={index}
                width={u(index === 0 ? 48 : 88)}
                height={u(36)}
                borderRadius={u(100)}
              />
            ))}
          </ScrollView>

          <View style={{ paddingHorizontal: u(L.gridPadX), marginTop: u(L.gridMarginTop) }}>
            <ShopDetailProductsSkeleton u={u} rows={3} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
