import React from 'react';
import { StyleSheet, View } from 'react-native';

import { FyngoShimmerBone } from '@/components/skeleton/FyngoShimmer';

import { RATINGS_REVIEWS_LAYOUT } from './ratingsReviewsScreenAssets';

type RatingsReviewsSkeletonProps = {
  u: (n: number) => number;
};

export function RatingsReviewsSkeleton({ u }: RatingsReviewsSkeletonProps) {
  const L = RATINGS_REVIEWS_LAYOUT;

  return (
    <View style={styles.wrap}>
      <FyngoShimmerBone
        width={u(L.summaryCardWidth)}
        height={u(L.summaryCardHeight)}
        borderRadius={u(L.summaryCardRadius)}
        style={{ alignSelf: 'center' }}
      />

      <View style={{ marginTop: u(24), paddingHorizontal: u(L.contentPadX) }}>
        {Array.from({ length: 3 }, (_, index) => (
          <View key={index} style={{ marginBottom: u(L.reviewSectionGap) }}>
            <View style={styles.reviewRow}>
              <FyngoShimmerBone
                width={u(L.reviewAvatarSize)}
                height={u(L.reviewAvatarSize)}
                borderRadius={u(L.reviewAvatarSize / 2)}
              />
              <View style={{ flex: 1, marginLeft: u(8) }}>
                <FyngoShimmerBone width={u(120)} height={u(16)} borderRadius={u(4)} />
                <FyngoShimmerBone
                  width={u(160)}
                  height={u(14)}
                  borderRadius={u(4)}
                  style={{ marginTop: u(8) }}
                />
              </View>
            </View>
            <FyngoShimmerBone
              width={u(L.contentWidth)}
              height={u(48)}
              borderRadius={u(8)}
              style={{ marginTop: u(12) }}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
});
