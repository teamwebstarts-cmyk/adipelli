import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import {
  SELECT_ON_MAP_LAYOUT,
  SELECT_ON_MAP_MARKER_ASSETS,
  type SelectOnMapPlace,
} from './selectOnMapScreenAssets';

/** Figma 517:3619–3622 — stacked PNG rings (exported from Figma, not SVG). */
export function SelectOnMapMarker({ u }: { u: (n: number) => number }) {
  const L = SELECT_ON_MAP_LAYOUT;
  const outer = u(L.markerOuterSize);

  return (
    <View
      style={[styles.markerRoot, { width: outer, height: outer }]}
      pointerEvents="none"
      accessibilityLabel="Map location pin"
    >
      <Image
        source={SELECT_ON_MAP_MARKER_ASSETS.ringOuter}
        style={{ position: 'absolute', width: outer, height: outer }}
        resizeMode="contain"
        accessibilityLabel="Location range outer ring"
      />
      <Image
        source={SELECT_ON_MAP_MARKER_ASSETS.ringMid}
        style={{
          position: 'absolute',
          width: u(L.markerRing2),
          height: u(L.markerRing2),
        }}
        resizeMode="contain"
      />
      <Image
        source={SELECT_ON_MAP_MARKER_ASSETS.ringInner}
        style={{
          position: 'absolute',
          width: u(L.markerRing3),
          height: u(L.markerRing3),
        }}
        resizeMode="contain"
      />
      <Image
        source={SELECT_ON_MAP_MARKER_ASSETS.dot}
        style={{
          position: 'absolute',
          width: u(L.markerDot),
          height: u(L.markerDot),
        }}
        resizeMode="contain"
        accessibilityLabel="Selected location center"
      />
    </View>
  );
}

export function SelectOnMapSearchSuggestions({
  u,
  width,
  results,
  onSelect,
}: {
  u: (n: number) => number;
  width: number;
  results: SelectOnMapPlace[];
  onSelect: (place: SelectOnMapPlace) => void;
}) {
  if (results.length === 0) return null;

  return (
    <View
      style={[
        styles.suggestionsWrap,
        {
          width: u(width),
          borderRadius: u(SELECT_ON_MAP_LAYOUT.searchRadius),
          marginTop: u(8),
          maxHeight: u(220),
        },
      ]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {results.map((place, index) => (
          <Pressable
            key={place.id}
            onPress={() => onSelect(place)}
            accessibilityRole="button"
            accessibilityLabel={`${place.title}, ${place.subtitle}`}
            style={({ pressed }) => [
              styles.suggestionRow,
              {
                paddingVertical: u(12),
                paddingHorizontal: u(16),
                borderBottomWidth: index < results.length - 1 ? 1 : 0,
              },
              pressed && styles.suggestionPressed,
            ]}
          >
            <Text style={[styles.suggestionTitle, { fontSize: u(15), lineHeight: u(20) }]}>
              {place.title}
            </Text>
            <Text style={[styles.suggestionSubtitle, { fontSize: u(13), lineHeight: u(18) }]}>
              {place.subtitle}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  markerRoot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionsWrap: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#eeeeee',
    overflow: 'hidden',
    zIndex: 3,
    shadowColor: '#22183F',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  suggestionRow: {
    borderBottomColor: '#f0f0f0',
  },
  suggestionPressed: {
    backgroundColor: '#fff8f4',
  },
  suggestionTitle: {
    fontFamily: FIGMA_FONT.medium,
    color: '#101010',
    textTransform: 'capitalize',
  },
  suggestionSubtitle: {
    fontFamily: FIGMA_FONT.regular,
    color: '#8a8a8a',
    marginTop: 2,
    textTransform: 'capitalize',
  },
});
