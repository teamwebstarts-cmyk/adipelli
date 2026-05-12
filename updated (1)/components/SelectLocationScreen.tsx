import React, { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HEADER_BAND_SCALE, HEADER_BACK_MARGIN_LEFT_PT } from '../constants/screenHeader';

/**
 * Figma: "Select Location" — frame 101:1893 (node 101-1893).
 * Map is a static raster (no react-native-maps in project); pan/zoom can be added later.
 */

const FIGMA_W = 428;

const S = {
  headerGreen: '#083b30',
  labelMuted: '#9f9e9e',
  value: '#070606',
  panelBg: '#ffffff',
  useLocBg: '#f5f5f5',
  line: '#e8e8e8',
};

const ASSETS = {
  headerBg: require('../assets/images/header-bg.png'),
  backChevron: require('../assets/images/back-chevron-figma.png'),
  mapImage: require('../assets/images/map-preview-figma.png'),
  pinUseCurrent: require('../assets/images/location-pin-use-current-figma.png'),
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

type Props = {
  onBack: () => void;
  /** Optional: wire to store address / coords later */
  onConfirmLocation?: (payload: { lat: string; lng: string; address: string }) => void;
};

export default function SelectLocationScreen({ onBack, onConfirmLocation }: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const contentW = u(385, sx);
  const contentInsetX = (screenW - contentW) / 2;
  /** Match StoreSetup / AddNewProduct header inner inset (Figma ~21.38). */
  const headerInsetX = u(21.37939453125, sx);

  const headerBandH = u(227.816 * HEADER_BAND_SCALE, sx);
  const searchH = u(55, sx);
  const headerTotalH = insets.top + headerBandH;

  const [lat] = useState('22.964796');
  const [lng] = useState('76.048160');
  const [addr] = useState('AD Road, 01, Indore, Madya Pradesh, 452002');

  const btnW = u(185.5, sx);
  const btnH = u(45, sx);
  const btnGap = contentW - btnW * 2;

  const confirm = () => {
    onConfirmLocation?.({ lat, lng, address: addr });
    onBack();
  };

  return (
    <View style={[styles.root, { minHeight: screenH }]}>
      <View style={styles.stickyHeaderWrap} pointerEvents="box-none">
      <View
        style={[styles.headerBlock, { width: screenW, height: headerTotalH }]}
      >
        <View
          style={[styles.headerStatusFill, { height: insets.top, width: screenW }]}
        />
        <View style={[styles.headerImageWell, { width: screenW, height: headerBandH }]}>
          <Image
            source={ASSETS.headerBg}
            style={{ width: screenW, height: headerBandH }}
            resizeMode="stretch"
            accessibilityIgnoresInvertColors
          />
        </View>
        <View
          style={[
            styles.headerOverlay,
            {
              paddingTop: insets.top,
              paddingBottom: u(18, sx),
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={[styles.headerInner, { paddingHorizontal: headerInsetX }]}>
            <Pressable
              hitSlop={14}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={onBack}
              style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
            >
              <Image
                source={ASSETS.backChevron}
                style={{ height: u(15, sx), aspectRatio: 23 / 18 }}
                resizeMode="contain"
              />
            </Pressable>
            <Text
              style={[
                styles.heroTitle,
                {
                  marginTop: u(18, sx),
                  fontSize: u(24, sx),
                  lineHeight: u(33, sx),
                },
              ]}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              Select Location
            </Text>

            <View
              style={[
                styles.searchShell,
                {
                  marginTop: u(16, sx),
                  width: '100%',
                  height: searchH,
                  borderRadius: u(10, sx),
                  paddingLeft: u(14, sx),
                  paddingRight: u(12, sx),
                },
              ]}
            >
              <Ionicons name="search-outline" size={Math.round(u(20, sx))} color={S.labelMuted} />
              <TextInput
                placeholder="search for an address or place..."
                placeholderTextColor={S.labelMuted}
                style={[
                  styles.searchInput,
                  { marginLeft: u(8, sx), fontSize: u(14, sx), flex: 1 },
                ]}
                editable
              />
            </View>
          </View>
        </View>
      </View>
      </View>

      <View style={{ flex: 1, width: screenW, minHeight: u(180, sx), backgroundColor: '#c8c8c8' }}>
        <Image
          source={ASSETS.mapImage}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          accessibilityLabel="Map preview"
        />
      </View>

      <View style={[styles.bottomPanel, { width: screenW, paddingBottom: Math.max(insets.bottom, u(12, sx)) }]}>
        <View style={[styles.hairline, { width: screenW }]} />

        <View style={{ paddingHorizontal: contentInsetX, paddingTop: u(14, sx) }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ flex: 1, marginRight: u(8, sx) }}>
              <Text style={[styles.label, { fontSize: u(14, sx) }]}>Latitude:</Text>
              <Text style={[styles.value, { fontSize: u(14, sx), marginTop: u(4, sx) }]}>{lat}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: u(8, sx) }}>
              <Text style={[styles.label, { fontSize: u(14, sx) }]}>Longitude:</Text>
              <Text style={[styles.value, { fontSize: u(14, sx), marginTop: u(4, sx) }]}>{lng}</Text>
            </View>
          </View>
          <View style={{ marginTop: u(14, sx) }}>
            <Text style={[styles.label, { fontSize: u(14, sx) }]}>Address:</Text>
            <Text style={[styles.value, { fontSize: u(14, sx), marginTop: u(4, sx) }]}>{addr}</Text>
          </View>
        </View>

        <View style={[styles.hairline, { width: screenW, marginTop: u(14, sx) }]} />

        <View
          style={{
            flexDirection: 'row',
            width: contentW,
            alignSelf: 'center',
            marginTop: u(14, sx),
            justifyContent: 'space-between',
            gap: btnGap > 0 ? btnGap : u(8, sx),
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Use current location"
            style={[
              styles.useLocBtn,
              {
                width: btnW,
                height: btnH,
                borderRadius: u(10, sx),
              },
            ]}
          >
            <Image
              source={ASSETS.pinUseCurrent}
              style={{ width: u(16, sx), height: u(18, sx), marginRight: u(6, sx) }}
              resizeMode="contain"
            />
            <Text style={[styles.useLocLabel, { fontSize: u(12, sx) }]} numberOfLines={1}>
              Use Current Location
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Confirm location"
            onPress={confirm}
            style={{ width: btnW, height: btnH, borderRadius: u(10, sx), overflow: 'hidden' }}
          >
            <LinearGradient
              colors={['#083b30', '#375528', '#ffc508']}
              locations={[0, 0.45, 1]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{
                width: '100%',
                height: '100%',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: u(6, sx),
              }}
            >
              <Ionicons name="hand-left-outline" size={Math.round(u(16, sx))} color="#ffffff" style={{ marginRight: u(4, sx) }} />
              <Text style={[styles.confirmLabel, { fontSize: u(12, sx) }]} numberOfLines={1}>
                Confirm Location
              </Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: S.panelBg,
  },
  stickyHeaderWrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: S.panelBg,
  },
  headerBlock: {
    zIndex: 2,
    overflow: 'hidden',
    backgroundColor: S.headerGreen,
  },
  headerImageWell: {
    overflow: 'hidden',
    backgroundColor: S.headerGreen,
  },
  headerStatusFill: {
    backgroundColor: S.headerGreen,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 3,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: {
    width: '100%',
  },
  backHit: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
    paddingRight: 12,
  },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  searchShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  searchInput: {
    fontFamily: 'Parkinsans_400Regular',
    color: S.value,
    paddingVertical: 0,
  },
  bottomPanel: {
    backgroundColor: S.panelBg,
  },
  hairline: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: S.line,
    alignSelf: 'center',
  },
  label: {
    fontFamily: 'Parkinsans_400Regular',
    color: S.labelMuted,
  },
  value: {
    fontFamily: 'Parkinsans_500Medium',
    color: S.value,
  },
  useLocBtn: {
    backgroundColor: S.useLocBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  useLocLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#000000',
    flexShrink: 1,
  },
  confirmLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#ffffff',
    flexShrink: 1,
  },
});
