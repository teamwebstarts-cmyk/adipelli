import React, { useMemo, useState } from 'react';
import {
  Image,
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import MainAppShell from './MainAppShell';
import SelectLocationScreen from './SelectLocationScreen';
import { HEADER_BAND_PT, HEADER_BACK_MARGIN_LEFT_PT, HEADER_PROGRESS_ANCHOR_PT } from '../constants/screenHeader';

/**
 * Figma: frame "Store Setup" 101:1017 — 428 × 1019
 * Horizontal scale: screenWidth / 428 (preserves layout proportions).
 */
const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  accentYellow: '#ffc508',
  border: '#dddddd',
  label: '#282727',
  hint: '#acacac',
  placeholder: '#c7c7c7',
  chipText: '#acacac',
  successBorder: '#04c129',
  successBg: 'rgba(4, 193, 41, 0.1)',
  successBgIcon: 'rgba(4, 193, 41, 0.06)',
  successText: '#0b671d',
  mutedDay: 'rgba(0, 0, 0, 0.5)',
  /** Figma step 3 — hint / file meta */
  docHint: '#9f9e9e',
  docUploadTitle: '#2a2929',
  /** Step 4 review card */
  reviewLabel: '#4d4d4d',
  reviewValue: '#070606',
  reviewSectionHeading: '#1a1a1a',
  reviewIntroSubtitle: '#676767',
  termsBoxBg: 'rgba(255, 140, 8, 0.11)',
  termsBoxBorder: 'rgba(255, 131, 8, 0.48)',
  termsText: '#974b00',
};

const ASSETS = {
  /** Figma MCP screenshots — ditto gradients vs RN LinearGradient */
  headerBg: require('../assets/images/header-bg.png'),
  ctaBg: require('../assets/images/cta-bg.png'),
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
  /** Figma node 101:1032 "Vector 190" — exported MCP PNG (transparent), natural 23×18 */
  backChevronFigma: require('../assets/images/back-chevron-figma.png'),
  /** Figma group 101:1052 — full 50×50 rounded tile + glyph (not tintable) */
  storeInformationIconFigma: require('../assets/images/store-information-icon-figma.png'),
  dropdown: require('../assets/images/dropdown.png'),
  check: require('../assets/images/check.png'),
  /** Figma frame "Store Setup" step 2 — 101:1843 / 101:1883 / map / dual CTAs */
  addressLocationIconFigma: require('../assets/images/address-location-icon-figma.png'),
  mapPreviewFigma: require('../assets/images/map-preview-figma.png'),
  ctaContinueStep2Figma: require('../assets/images/cta-continue-step2-figma.png'),
  /** Figma 101:1883 / 101:1889 — pin glyph per row (PNG; MCP vector is SVG) */
  locationPinUseCurrentFigma: require('../assets/images/location-pin-use-current-figma.png'),
  locationPinSetMapFigma: require('../assets/images/location-pin-set-map-figma.png'),
  /** Figma "Store Setup" step 3 — 101:1939 */
  uploadDocIconFigma: require('../assets/images/upload-doc-icon-figma.png'),
  certificateDocIconFigma: require('../assets/images/certificate-doc-icon-figma.png'),
  addPhotoUploadIconFigma: require('../assets/images/add-photo-upload-icon-figma.png'),
  /** Figma step 4 — 101:2209 */
  reviewCheckIconFigma: require('../assets/images/review-check-icon-figma.png'),
};

type CategoryId =
  | 'convenience'
  | 'smoke'
  | 'liquor'
  | 'gas'
  | 'dispenser';

/** Chip widths & x-offsets inside categories frame (Figma 101:1071). */
const CATEGORIES: {
  id: CategoryId;
  label: string;
  width: number;
}[] = [
  { id: 'convenience', label: 'Convenience Store', width: 185 },
  { id: 'smoke', label: 'Smoke Shop', width: 135 },
  { id: 'liquor', label: 'Liquor Store', width: 125 },
  { id: 'gas', label: 'Gas Station', width: 131.03857421875 },
  { id: 'dispenser', label: 'Dispenser', width: 106.484375 },
];

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 6,
  };
}

function innerSegmentShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

type NeueBodyProps = {
  sx: number;
  style?: object;
  children: React.ReactNode;
};

/** Figma: Neue Montreal Regular — Inter substitute until licensed `.ttf` is bundled. */
function NeueBodyText({ sx, style, children }: NeueBodyProps) {
  return (
    <Text
      style={[
        {
          fontFamily: 'Inter_400Regular',
          fontSize: u(16, sx),
          letterSpacing: 0.32,
          lineHeight: u(25, sx),
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

function CategoryChip({
  label,
  width,
  height,
  sx,
  selected,
  onPress,
}: {
  label: string;
  width: number;
  height: number;
  sx: number;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chipOuter,
        { width, height, borderRadius: u(10, sx) },
        selected && styles.chipSelected,
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { fontSize: u(16, sx), lineHeight: u(20, sx) },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function StoreSetupScreen() {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const contentW = u(385, sx);
  /** Centered 385px block inset from frame edges */
  const contentInsetX = (screenW - contentW) / 2;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  /** Figma 101:15348 — shown after "Submit for review". */
  const [setupComplete, setSetupComplete] = useState(false);
  /** Figma 101:1893 — full-screen map picker from step 2 "Set Location on Map". */
  const [selectLocationOpen, setSelectLocationOpen] = useState(false);

  /** Demo defaults — UI-only flow, no validation */
  const [storeName, setStoreName] = useState('Signature Store');
  const [company, setCompany] = useState('7-Eleven');
  const [selectedCats, setSelectedCats] = useState<Set<CategoryId>>(
    () => new Set<CategoryId>(['convenience']),
  );
  const [hoursMode, setHoursMode] = useState<'open247' | 'byDay'>('open247');

  const [address, setAddress] = useState('Indore, Madhya Pradesh 450023, India');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('Indore');
  const [stateField, setStateField] = useState('Madhya Pradesh');
  const [zip, setZip] = useState('607106');

  const toggleCat = (id: CategoryId) => {
    setSelectedCats((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const categoryLabels = useMemo(
    () =>
      [...selectedCats]
        .map((id) => CATEGORIES.find((c) => c.id === id)?.label)
        .filter(Boolean)
        .join(', '),
    [selectedCats],
  );

  /** Figma: step 1 → 107, step 2 → 214, step 3 → 321, step 4 101:2427 → full 428 */
  const progressW =
    step === 1
      ? u(107, sx)
      : step === 2
        ? u(214, sx)
        : step === 3
          ? u(321, sx)
          : screenW;
  const progressH = u(4, sx);
  /** Shorter than 193pt Figma — matches other non-dashboard screens. */
  const HEADER_PX = HEADER_BAND_PT;

  const chipsGap = u(10.451171875, sx);
  const iconBox = u(50, sx);

  /** Body glow — taller on steps 2–3 */
  const bodyGradH =
    screenW *
    (step === 1
      ? 608 / 428
      : step === 2
        ? 920 / 428
        : step === 3
          ? 960 / 428
          : 1040 / 428);

  const hoursBlockBottomFigma =
    hoursMode === 'open247' ? 771 + 53.622314453125 : 694.263671875 + 60;
  const ctaMarginTop = u(844.3583374023438 - hoursBlockBottomFigma, sx);

  const headerYOffset = insets.top;

  /** Figma 101:1032 — arrow ~20×15 in frame; PNG 23×18 preserves stroke weight */
  const backIconH = u(15, sx);

  const segmentsMeta = useMemo(
    () => ({
      shellPadX: u(29.25244140625 - 21.25244140625, sx),
      shellPadY: u((60 - 45) / 2, sx),
      segmentW: u(182.5, sx),
      segmentGap: u(
        215.09765625 - (29.25244140625 + 182.5),
        sx,
      ),
    }),
    [sx],
  );

  if (selectLocationOpen) {
    return (
      <SelectLocationScreen
        onBack={() => setSelectLocationOpen(false)}
        onConfirmLocation={({ address: nextAddr }) => {
          setAddress(nextAddr);
        }}
      />
    );
  }

  if (setupComplete) {
    return (
      <MainAppShell
        storeName={storeName}
        onResetSetup={() => {
          setSetupComplete(false);
        }}
      />
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerYOffset + HEADER_PX }]}>
          <View
            style={[styles.headerStatusFill, { height: headerYOffset, width: screenW }]}
          />
          <View
            style={[
              styles.headerImageWell,
              { width: screenW, height: HEADER_PX },
            ]}
          >
            <Image
              source={ASSETS.headerBg}
              style={{ width: screenW, height: HEADER_PX }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>

          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: headerYOffset,
                paddingBottom: u(18, sx),
              },
            ]}
            pointerEvents="box-none"
          >
            <View
              style={[
                styles.headerInner,
                {
                  paddingHorizontal: u(21.37939453125, sx),
                },
              ]}
            >
              <Pressable
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={
                  step === 1
                    ? undefined
                    : () =>
                        setStep(
                          step === 4 ? 3 : step === 3 ? 2 : 1,
                        )
                }
                style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
              >
                <Image
                  source={ASSETS.backChevronFigma}
                  style={{
                    height: backIconH,
                    aspectRatio: 23 / 18,
                  }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              </Pressable>

              <View style={[styles.headerTitleRow, { marginTop: u(18, sx) }]}>
                <Text
                  style={[
                    styles.heroTitleFlex,
                    {
                      fontSize: u(24, sx),
                      lineHeight: u(33, sx),
                      flexShrink: 1,
                    },
                  ]}
                >
                  Store Setup
                </Text>
                <View style={styles.headerTitleRowSpacer} />
                <Text
                  style={[
                    styles.stepNavText,
                    {
                      fontSize: u(16, sx),
                      lineHeight: u(20, sx),
                    },
                  ]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  adjustsFontSizeToFit={Platform.OS === 'ios'}
                  minimumFontScale={0.82}
                >
                  Step {step} of 4
                </Text>
              </View>

              <NeueBodyText
                sx={sx}
                style={{
                  marginTop: u(2, sx),
                  maxWidth: u(309.145263671875, sx),
                  color: '#ffffff',
                }}
              >
                Set up your store in minutes.
              </NeueBodyText>
            </View>
          </View>
        </View>

        <View style={[styles.progressTrack, { height: progressH, width: screenW }]}>
          <View
            style={[
              styles.progressFillBar,
              { width: progressW, height: progressH, marginLeft: u(-0.375, sx) },
            ]}
          />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            /** Design: tight bottom — small inset + safe area only */
            paddingBottom:
              step === 4
                ? Math.max(insets.bottom, u(24, sx)) + u(32, sx)
                : Math.max(insets.bottom, u(16, sx)),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Bottom decorative gradient — masked stack per Figma 101:1018 */}
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        {/* ——— Body ——— */}
        <View style={{ width: screenW, position: 'relative', zIndex: 1 }}>
          {step === 1 ? (
            <>
          {/* Icon + titles — positions from 101:1052, 1039, 1031 */}
          <View
            style={[
              styles.introRow,
              {
                marginTop: u(241.29005432128906 - HEADER_PROGRESS_ANCHOR_PT, sx),
                paddingLeft: u(20.75244140625, sx),
                paddingRight: contentInsetX,
              },
            ]}
          >
            <View
              style={[
                styles.storeIconWrap,
                {
                  width: iconBox,
                  height: iconBox,
                  borderRadius: u(14, sx),
                  flexShrink: 0,
                  overflow: 'hidden',
                },
              ]}
            >
              <Image
                source={ASSETS.storeInformationIconFigma}
                style={{ width: '100%', height: '100%' }}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
            </View>
            <View
              style={[
                styles.introTextCol,
                {
                  marginLeft: u(80.625 - 20.75244140625 - 50, sx),
                  flex: 1,
                  minWidth: 0,
                },
              ]}
            >
              <Text style={[styles.storeInfoTitle, { fontSize: u(22, sx), lineHeight: u(33, sx) }]}>
                Store Information
              </Text>
              <NeueBodyText
                sx={sx}
                style={{
                  marginTop: u(268.4931640625 - (236.2568359375 + 33), sx),
                  color: '#000000',
                }}
              >
                Tell us about your store
              </NeueBodyText>
            </View>
          </View>

          <View style={{ marginTop: u(324.02001953125 - (268.4931640625 + 25), sx), paddingHorizontal: contentInsetX }}>
            <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>Store Name*</Text>
            <TextInput
              value={storeName}
              onChangeText={setStoreName}
              placeholder="enter your store name"
              placeholderTextColor={C.placeholder}
              style={[
                styles.input,
                {
                  width: contentW,
                  height: u(55, sx),
                  marginTop: u(352.02001953125 - 324.02001953125 - 22, sx),
                  paddingLeft: u(44.365234375 - 21.25, sx),
                  paddingRight: u(16, sx),
                  fontSize: u(16, sx),
                  borderRadius: u(10, sx),
                },
                cardShadow(),
              ]}
            />
          </View>

          <View style={{ marginTop: u(430.6318359375 - (352.02001953125 + 55), sx), paddingHorizontal: contentInsetX }}>
            <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>Categories*</Text>
            <NeueBodyText
              sx={sx}
              style={{
                marginTop: u(458.39501953125 - 430.6318359375 - 22 * 0.35, sx),
                color: C.hint,
                lineHeight: u(20, sx),
                letterSpacing: 0,
              }}
            >
              Select one or more categories for your store
            </NeueBodyText>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: u(494 - (458.39501953125 + 20), sx) }}
            contentContainerStyle={{
              paddingLeft: u(21, sx),
              paddingRight: u(21, sx),
              alignItems: 'center',
              gap: chipsGap,
              flexDirection: 'row',
            }}
          >
            {CATEGORIES.map((c) => (
              <CategoryChip
                key={c.id}
                label={c.label}
                width={u(c.width, sx)}
                height={u(46, sx)}
                sx={sx}
                selected={selectedCats.has(c.id)}
                onPress={() => toggleCat(c.id)}
              />
            ))}
          </ScrollView>

          <View style={{ marginTop: u(559.01708984375 - (494 + 46), sx), paddingHorizontal: contentInsetX }}>
            <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>Company*</Text>
            <View
              style={[
                styles.inputWrap,
                {
                  width: contentW,
                  height: u(55, sx),
                  marginTop: u(587.01708984375 - 559.01708984375 - 22, sx),
                  paddingRight: u(21.25 + 385 - 372.55615234375 - 15.098100096276994, sx),
                  borderRadius: u(10, sx),
                  position: 'relative',
                },
                cardShadow(),
              ]}
            >
              <TextInput
                value={company}
                onChangeText={setCompany}
                placeholder="Search or select company"
                placeholderTextColor={C.placeholder}
                style={[
                  styles.inputInner,
                  {
                    paddingLeft: u(43.68359375 - 21.25, sx),
                    paddingRight: u(40, sx),
                    fontSize: u(16, sx),
                  },
                ]}
              />
              <Image
                source={ASSETS.dropdown}
                style={{
                  width: u(15.098100096276994, sx),
                  height: u(8.870000545517996, sx),
                  position: 'absolute',
                  right: u(21.25 + 385 - 372.55615234375 - 15.098100096276994, sx),
                  top: '50%',
                  marginTop: u(-4.435000272758998, sx),
                }}
                resizeMode="contain"
              />
            </View>
          </View>

          <View style={{ marginTop: u(666.263671875 - (587.01708984375 + 55), sx), paddingHorizontal: contentInsetX }}>
            <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>Store Hours</Text>

            <View
              style={[
                styles.hoursShell,
                {
                  width: contentW,
                  height: u(60, sx),
                  marginTop: u(694.263671875 - 666.263671875 - 22, sx),
                  paddingHorizontal: segmentsMeta.shellPadX,
                  paddingVertical: segmentsMeta.shellPadY,
                },
                cardShadow(),
              ]}
            >
              <View style={[styles.hoursRow, { gap: segmentsMeta.segmentGap }]}>
                <Pressable
                  onPress={() => setHoursMode('open247')}
                  style={[
                    styles.segmentFixed,
                    {
                      width: segmentsMeta.segmentW,
                      height: u(45, sx),
                      borderRadius: u(10, sx),
                    },
                    hoursMode === 'open247' ? styles.segmentActive : styles.segmentInactive,
                    innerSegmentShadow(),
                  ]}
                >
                  <Text
                    style={[
                      styles.segment247,
                      { fontSize: u(16, sx), lineHeight: u(20, sx) },
                      hoursMode !== 'open247' && styles.segment247Muted,
                    ]}
                  >
                    24/7 Open
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setHoursMode('byDay')}
                  style={[
                    styles.segmentFixed,
                    {
                      width: segmentsMeta.segmentW,
                      height: u(45, sx),
                      borderRadius: u(10, sx),
                    },
                    hoursMode === 'byDay' ? styles.segmentActive : styles.segmentInactive,
                    innerSegmentShadow(),
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentByDay,
                      { fontSize: u(16, sx), lineHeight: u(20, sx) },
                      hoursMode === 'byDay' && styles.segmentByDayOn,
                    ]}
                  >
                    By Day
                  </Text>
                </Pressable>
              </View>
            </View>

            {hoursMode === 'open247' && (
              <View
                style={[
                  styles.notice,
                  {
                    width: contentW,
                    height: u(53.622314453125, sx),
                    marginTop: u(771 - (694.263671875 + 60), sx),
                    paddingLeft: u(36.36669921875 - 21.125, sx),
                    paddingRight: u(14, sx),
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: u(
                      59.6669921875 -
                        36.36669921875 -
                        15.707874298095703,
                      sx,
                    ),
                  },
                  cardShadow(),
                ]}
              >
                <Image
                  source={ASSETS.check}
                  style={{
                    width: u(15.707874298095703, sx),
                    height: u(15.707874298095703, sx),
                  }}
                  resizeMode="contain"
                />
                <Text
                  style={[
                    styles.noticeText,
                    {
                      flex: 1,
                      fontSize: u(14, sx),
                      lineHeight: u(18, sx),
                      paddingTop: u(1, sx),
                    },
                  ]}
                >
                  Open 24 hours, every day of the week
                </Text>
              </View>
            )}
          </View>

          {/* CTA 101:1081 — group x 22.5 */}
          <View
            style={{
              marginTop: ctaMarginTop,
              alignSelf: 'center',
              width: contentW,
            }}
          >
            <View style={{ width: contentW, height: u(55, sx) }}>
              <Pressable
                onPress={() => setStep(2)}
                style={[
                  styles.ctaGradient,
                  {
                    width: '100%',
                    height: '100%',
                    borderRadius: u(10, sx),
                    overflow: 'hidden',
                  },
                ]}
              >
                <Image
                  source={ASSETS.ctaBg}
                  style={StyleSheet.absoluteFillObject}
                  resizeMode="stretch"
                  accessibilityIgnoresInvertColors
                />
                <Text
                  style={[
                    styles.ctaLabel,
                    {
                      letterSpacing: u(1, sx),
                      fontSize: u(16, sx),
                      lineHeight: u(23, sx),
                      color: '#ffffff',
                      zIndex: 1,
                    },
                  ]}
                >
                  CONTINUE
                </Text>
              </Pressable>
            </View>
          </View>
            </>
          ) : step === 2 ? (
            <>
              <View
                style={[
                  styles.introRow,
                  {
                    marginTop: u(241.29005432128906 - HEADER_PROGRESS_ANCHOR_PT, sx),
                    paddingLeft: u(20.75244140625, sx),
                    paddingRight: contentInsetX,
                  },
                ]}
              >
                <View
                  style={[
                    styles.storeIconWrap,
                    {
                      width: iconBox,
                      height: iconBox,
                      borderRadius: u(14, sx),
                      flexShrink: 0,
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.addressLocationIconFigma}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                  />
                </View>
                <View
                  style={[
                    styles.introTextCol,
                    {
                      marginLeft: u(80.625 - 20.75244140625 - 50, sx),
                      flex: 1,
                      minWidth: 0,
                    },
                  ]}
                >
                  <Text
                    style={[styles.storeInfoTitle, { fontSize: u(22, sx), lineHeight: u(33, sx) }]}
                    numberOfLines={2}
                    adjustsFontSizeToFit={Platform.OS === 'ios'}
                    minimumFontScale={0.85}
                  >
                    Address Location Details
                  </Text>
                  <NeueBodyText
                    sx={sx}
                    style={{
                      marginTop: u(268.4931640625 - (236.2568359375 + 33), sx),
                      color: '#000000',
                    }}
                  >
                    Where is your store located?
                  </NeueBodyText>
                </View>
              </View>

              <View
                style={{ marginTop: u(324.02001953125 - (268.4931640625 + 25), sx), paddingHorizontal: contentInsetX }}
              >
                <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>Address*</Text>
                <TextInput
                  value={address}
                  onChangeText={setAddress}
                  placeholder="start typing address for suggestions"
                  placeholderTextColor={C.placeholder}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.input,
                    styles.inputStep2,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(352.02001953125 - 324.02001953125 - 22, sx),
                      paddingLeft: u(46.63 - 21.38, sx),
                      paddingRight: u(16, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                  ]}
                />
              </View>

              <View style={{ marginTop: u(12.48, sx), paddingHorizontal: contentInsetX }}>
                <TextInput
                  value={addressLine2}
                  onChangeText={setAddressLine2}
                  placeholder="c/o, apartment, floor"
                  placeholderTextColor={C.placeholder}
                  autoCapitalize="none"
                  style={[
                    styles.input,
                    styles.inputStep2,
                    {
                      width: contentW,
                      height: u(55, sx),
                      paddingLeft: u(46.63 - 21.38, sx),
                      paddingRight: u(16, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                  ]}
                />
              </View>

              <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>City*</Text>
                <TextInput
                  value={city}
                  onChangeText={setCity}
                  placeholder="enter city"
                  placeholderTextColor={C.placeholder}
                  autoCapitalize="words"
                  style={[
                    styles.input,
                    styles.inputStep2,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(522.5 - 494.5 - 22, sx),
                      paddingLeft: u(46.63 - 21.38, sx),
                      paddingRight: u(16, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                  ]}
                />
              </View>

              <View style={{ marginTop: u(20.76, sx), paddingHorizontal: contentInsetX }}>
                <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>State*</Text>
                <View
                  style={[
                    styles.inputWrap,
                    styles.inputWrapStep2,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(626.26 - 598.26 - 22, sx),
                      paddingRight: u(21.38 + 385 - 372.55615234375 - 15.098100096276994, sx),
                      borderRadius: u(10, sx),
                      position: 'relative',
                    },
                  ]}
                >
                  <TextInput
                    value={stateField}
                    onChangeText={setStateField}
                    placeholder="select state"
                    placeholderTextColor={C.placeholder}
                    style={[
                      styles.inputInner,
                      {
                        paddingLeft: u(43.81 - 21.38, sx),
                        paddingRight: u(40, sx),
                        fontSize: u(16, sx),
                      },
                    ]}
                  />
                  <Image
                    source={ASSETS.dropdown}
                    style={{
                      width: u(15.098100096276994, sx),
                      height: u(8.870000545517996, sx),
                      position: 'absolute',
                      right: u(21.38 + 385 - 372.55615234375 - 15.098100096276994, sx),
                      top: '50%',
                      marginTop: u(-4.435000272758998, sx),
                    }}
                    resizeMode="contain"
                  />
                </View>
              </View>

              <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>Zip Code*</Text>
                <TextInput
                  value={zip}
                  onChangeText={setZip}
                  placeholder="enter zip code"
                  placeholderTextColor={C.placeholder}
                  keyboardType="number-pad"
                  style={[
                    styles.input,
                    styles.inputStep2,
                    {
                      width: contentW,
                      height: u(55, sx),
                      marginTop: u(729.26 - 701.26 - 22, sx),
                      paddingLeft: u(46.63 - 21.38, sx),
                      paddingRight: u(16, sx),
                      fontSize: u(16, sx),
                      borderRadius: u(10, sx),
                    },
                  ]}
                />
              </View>

              <View
                style={{
                  marginTop: u(11.32, sx),
                  paddingHorizontal: contentInsetX,
                  alignSelf: 'center',
                  width: contentW,
                  borderRadius: u(16, sx),
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: C.border,
                  backgroundColor: '#ffffff',
                }}
              >
                <Image
                  source={ASSETS.mapPreviewFigma}
                  style={{ width: '100%', height: u(232.863, sx) }}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                  accessibilityLabel="Map preview"
                />
              </View>

              <Pressable
                style={[
                  styles.locationActionBase,
                  {
                    backgroundColor: 'transparent',
                    width: u(383.981, sx),
                    height: u(55, sx),
                    marginTop: u(12.99, sx),
                    borderRadius: u(10, sx),
                    gap: u(10, sx),
                  },
                ]}
              >
                <Image
                  source={ASSETS.locationPinUseCurrentFigma}
                  style={{ width: u(18, sx), height: u(20, sx) }}
                  resizeMode="contain"
                />
                <Text style={[styles.locationActionLabel, { fontSize: u(16, sx), color: C.headerGreen }]}>
                  Use Current Location
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setSelectLocationOpen(true)}
                style={[
                  styles.locationActionBase,
                  {
                    backgroundColor: 'transparent',
                    width: u(383.981, sx),
                    height: u(55, sx),
                    marginTop: u(12.63, sx),
                    borderRadius: u(10, sx),
                    gap: u(10, sx),
                  },
                ]}
              >
                <Image
                  source={ASSETS.locationPinSetMapFigma}
                  style={{ width: u(18, sx), height: u(20, sx) }}
                  resizeMode="contain"
                />
                <Text style={[styles.locationActionLabel, { fontSize: u(16, sx), color: C.headerGreen }]}>
                  Set Location on Map
                </Text>
              </Pressable>

              <View
                style={{
                  marginTop: u(22.82, sx),
                  marginBottom: u(8, sx),
                  width: contentW,
                  alignSelf: 'center',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  /** Figma: 385 − 180×2 = 25px between BACK and CONTINUE */
                  gap: u(25, sx),
                }}
              >
                <Pressable
                  onPress={() => setStep(1)}
                  style={[
                    styles.footerBackBtn,
                    { width: u(180, sx), height: u(55, sx), borderRadius: u(10, sx) },
                  ]}
                >
                  <Text
                    style={[
                      styles.footerBackLabel,
                      {
                        fontSize: u(16, sx),
                        lineHeight: u(23, sx),
                        letterSpacing: u(1, sx),
                        color: '#282727',
                      },
                    ]}
                  >
                    BACK
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setStep(3)}
                  style={[
                    styles.ctaGradient,
                    {
                      width: u(180, sx),
                      height: u(55, sx),
                      borderRadius: u(10, sx),
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <ImageBackground
                    source={ASSETS.ctaContinueStep2Figma}
                    style={styles.ctaImageBgFill}
                    imageStyle={{ borderRadius: u(10, sx) }}
                    resizeMode="stretch"
                  >
                    <Text
                      style={[
                        styles.ctaLabel,
                        {
                          letterSpacing: u(1, sx),
                          fontSize: u(16, sx),
                          lineHeight: u(23, sx),
                          color: '#ffffff',
                          textAlign: 'center',
                        },
                      ]}
                    >
                      CONTINUE
                    </Text>
                  </ImageBackground>
                </Pressable>
              </View>
            </>
          ) : step === 3 ? (
            <>
              <View
                style={[
                  styles.introRow,
                  {
                    marginTop: u(241.29005432128906 - HEADER_PROGRESS_ANCHOR_PT, sx),
                    paddingLeft: u(20.75244140625, sx),
                    paddingRight: contentInsetX,
                  },
                ]}
              >
                <View
                  style={[
                    styles.storeIconWrap,
                    {
                      width: iconBox,
                      height: iconBox,
                      borderRadius: u(14, sx),
                      flexShrink: 0,
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.uploadDocIconFigma}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                  />
                </View>
                <View
                  style={[
                    styles.introTextCol,
                    {
                      marginLeft: u(80.625 - 20.75244140625 - 50, sx),
                      flex: 1,
                      minWidth: 0,
                    },
                  ]}
                >
                  <Text style={[styles.storeInfoTitle, { fontSize: u(22, sx), lineHeight: u(33, sx) }]}>
                    Upload Document
                  </Text>
                  <NeueBodyText
                    sx={sx}
                    style={{
                      marginTop: u(268.4931640625 - (236.2568359375 + 33), sx),
                      color: '#000000',
                    }}
                  >
                    Add Photos and verification documents
                  </NeueBodyText>
                </View>
              </View>

              <View style={{ marginTop: u(324.02001953125 - (268.4931640625 + 25), sx), paddingHorizontal: contentInsetX }}>
                <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>Store Photo*</Text>
                <Text
                  style={[
                    styles.step3Hint,
                    { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(4, sx) },
                  ]}
                >
                  Upload at least 3 photos of your store
                </Text>
                <Pressable
                  style={[
                    styles.dashedPhotoCard,
                    {
                      width: u(120, sx),
                      height: u(120, sx),
                      marginTop: u(393.26 - 324.02 - 22 - 4 - 20, sx),
                      borderRadius: u(15, sx),
                      borderWidth: u(1.5, sx),
                      paddingTop: u(8, sx),
                      paddingBottom: u(10, sx),
                    },
                    cardShadow(),
                  ]}
                >
                  <Image
                    source={ASSETS.addPhotoUploadIconFigma}
                    style={{ width: u(32, sx), height: u(31, sx) }}
                    resizeMode="contain"
                  />
                  <Text style={[styles.addPhotoLabel, { fontSize: u(15, sx), marginTop: u(8, sx) }]}>Add Photo</Text>
                </Pressable>
              </View>

              <View style={{ marginTop: u(21, sx), paddingHorizontal: contentInsetX }}>
                <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>GST Certificate*</Text>
                <Pressable
                  style={[
                    styles.uploadDocRow,
                    {
                      width: contentW,
                      minHeight: u(80.938, sx),
                      marginTop: u(6, sx),
                      borderRadius: u(10, sx),
                      paddingVertical: u(10, sx),
                      paddingRight: u(14, sx),
                    },
                    cardShadow(),
                  ]}
                >
                  <View
                    style={[
                      styles.uploadDocIconBg,
                      {
                        width: u(60, sx),
                        height: u(60, sx),
                        borderRadius: u(11, sx),
                        marginLeft: u(11.5, sx),
                      },
                    ]}
                  >
                    <Image
                      source={ASSETS.certificateDocIconFigma}
                      style={{ width: u(28, sx), height: u(28, sx) }}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: u(11.75, sx), justifyContent: 'center' }}>
                    <Text style={[styles.uploadDocTitle, { fontSize: u(16, sx) }]}>Upload GST Certificate</Text>
                    <Text style={[styles.uploadDocSub, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(4, sx) }]}>
                      PDF,JPG or PNG (Max 10MB)
                    </Text>
                  </View>
                </Pressable>
              </View>

              <View style={{ marginTop: u(20, sx), paddingHorizontal: contentInsetX }}>
                <Text style={[styles.fieldLabel, { fontSize: u(16, sx) }]}>Business License*</Text>
                <Pressable
                  style={[
                    styles.uploadDocRow,
                    {
                      width: contentW,
                      minHeight: u(80.938, sx),
                      marginTop: u(6, sx),
                      borderRadius: u(10, sx),
                      paddingVertical: u(10, sx),
                      paddingRight: u(14, sx),
                    },
                    cardShadow(),
                  ]}
                >
                  <View
                    style={[
                      styles.uploadDocIconBg,
                      {
                        width: u(60, sx),
                        height: u(60, sx),
                        borderRadius: u(11, sx),
                        marginLeft: u(11.5, sx),
                      },
                    ]}
                  >
                    <Image
                      source={ASSETS.certificateDocIconFigma}
                      style={{ width: u(28, sx), height: u(28, sx) }}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: u(11.75, sx), justifyContent: 'center' }}>
                    <Text style={[styles.uploadDocTitle, { fontSize: u(16, sx) }]}>Upload Business License</Text>
                    <Text style={[styles.uploadDocSub, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(4, sx) }]}>
                      PDF,JPG or PNG (Max 10MB)
                    </Text>
                  </View>
                </Pressable>
              </View>

              <View
                style={{
                  marginTop: u(790.68 - (691.19 + 80.938), sx),
                  marginBottom: u(8, sx),
                  width: contentW,
                  alignSelf: 'center',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: u(25, sx),
                }}
              >
                <Pressable
                  onPress={() => setStep(2)}
                  style={[
                    styles.footerBackBtn,
                    { width: u(180, sx), height: u(55, sx), borderRadius: u(10, sx) },
                  ]}
                >
                  <Text
                    style={[
                      styles.footerBackLabel,
                      {
                        fontSize: u(16, sx),
                        lineHeight: u(23, sx),
                        letterSpacing: u(1, sx),
                        color: '#282727',
                      },
                    ]}
                  >
                    BACK
                  </Text>
                </Pressable>
                <Pressable onPress={() => setStep(4)} style={[
                    styles.ctaGradient,
                    {
                      width: u(180, sx),
                      height: u(55, sx),
                      borderRadius: u(10, sx),
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <ImageBackground
                    source={ASSETS.ctaContinueStep2Figma}
                    style={styles.ctaImageBgFill}
                    imageStyle={{ borderRadius: u(10, sx) }}
                    resizeMode="stretch"
                  >
                    <Text
                      style={[
                        styles.ctaLabel,
                        {
                          letterSpacing: u(1, sx),
                          fontSize: u(16, sx),
                          lineHeight: u(23, sx),
                          color: '#ffffff',
                          textAlign: 'center',
                        },
                      ]}
                    >
                      CONTINUE
                    </Text>
                  </ImageBackground>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              {/* Step 4 — Figma frame 101:2209 */}
              <View
                style={[
                  styles.introRow,
                  {
                    marginTop: u(225.26 - HEADER_PROGRESS_ANCHOR_PT, sx),
                    paddingLeft: u(20.75244140625, sx),
                    paddingRight: contentInsetX,
                  },
                ]}
              >
                <View
                  style={[
                    styles.storeIconWrap,
                    {
                      width: iconBox,
                      height: iconBox,
                      borderRadius: u(14, sx),
                      flexShrink: 0,
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <Image
                    source={ASSETS.reviewCheckIconFigma}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                  />
                </View>
                <View
                  style={[
                    styles.introTextCol,
                    {
                      marginLeft: u(80.625 - 20.75244140625 - 50, sx),
                      flex: 1,
                      minWidth: 0,
                    },
                  ]}
                >
                  <Text style={[styles.storeInfoTitle, { fontSize: u(22, sx), lineHeight: u(33, sx) }]}>
                    Review & Submit
                  </Text>
                  <Text
                    style={[
                      styles.reviewIntroSubtitle,
                      {
                        marginTop: u(268.4931640625 - (236.2568359375 + 33), sx),
                        fontSize: u(16, sx),
                        lineHeight: u(25, sx),
                      },
                    ]}
                  >
                    Please Review your information
                  </Text>
                </View>
              </View>

              <View style={{ marginTop: u(299.23 - (225.26 + 50), sx), paddingHorizontal: contentInsetX }}>
                <View
                  style={[
                    styles.reviewCard,
                    {
                      width: contentW,
                      borderRadius: u(10, sx),
                      paddingHorizontal: u(19, sx),
                      paddingTop: u(18, sx),
                      paddingBottom: u(22, sx),
                    },
                    cardShadow(),
                  ]}
                >
                  <View style={[styles.reviewSectionTitleRow, { marginBottom: u(10, sx) }]}>
                    <View
                      style={[
                        styles.reviewGreenBar,
                        {
                          width: u(3, sx),
                          height: u(20.592, sx),
                          marginRight: u(16, sx),
                          borderTopRightRadius: u(5, sx),
                          borderBottomRightRadius: u(5, sx),
                        },
                      ]}
                    />
                    <Text style={[styles.reviewSectionHeading, { fontSize: u(18, sx) }]}>Store Information</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: u(10, sx) }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Store Name</Text>
                      <Text style={[styles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>
                        {storeName}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Categories</Text>
                      <Text style={[styles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>
                        {categoryLabels}
                      </Text>
                    </View>
                  </View>
                  <View style={{ marginTop: u(14, sx) }}>
                    <Text style={[styles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Company</Text>
                    <Text style={[styles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>
                      {company}
                    </Text>
                  </View>

                  <View style={[styles.reviewDivider, { marginVertical: u(16, sx) }]} />

                  <View style={[styles.reviewSectionTitleRow, { marginBottom: u(10, sx) }]}>
                    <View
                      style={[
                        styles.reviewGreenBar,
                        {
                          width: u(3, sx),
                          height: u(20.592, sx),
                          marginRight: u(16, sx),
                          borderTopRightRadius: u(5, sx),
                          borderBottomRightRadius: u(5, sx),
                        },
                      ]}
                    />
                    <Text style={[styles.reviewSectionHeading, { fontSize: u(18, sx) }]}>Location</Text>
                  </View>
                  <View style={{ marginTop: u(4, sx) }}>
                    <Text style={[styles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Address Line 1</Text>
                    <Text style={[styles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>
                      {[address, addressLine2].filter((t) => t.trim()).join(', ') || address}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: u(8, sx), marginTop: u(14, sx) }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.reviewFieldLabel, { fontSize: u(14, sx) }]}>City</Text>
                      <Text style={[styles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>
                        {city}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.reviewFieldLabel, { fontSize: u(14, sx) }]}>State</Text>
                      <Text style={[styles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>
                        {stateField}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.reviewFieldLabel, { fontSize: u(14, sx) }]}>ZIP Code</Text>
                      <Text style={[styles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>
                        {zip}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.reviewDivider, { marginVertical: u(16, sx) }]} />

                  <View style={[styles.reviewSectionTitleRow, { marginBottom: u(10, sx) }]}>
                    <View
                      style={[
                        styles.reviewGreenBar,
                        {
                          width: u(3, sx),
                          height: u(20.592, sx),
                          marginRight: u(16, sx),
                          borderTopRightRadius: u(5, sx),
                          borderBottomRightRadius: u(5, sx),
                        },
                      ]}
                    />
                    <Text style={[styles.reviewSectionHeading, { fontSize: u(18, sx) }]}>Documents</Text>
                  </View>
                  <View>
                    <Text style={[styles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Store Photos</Text>
                    <Text style={[styles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>
                      3 Photos Uploaded
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: u(10, sx), marginTop: u(14, sx) }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.reviewFieldLabel, { fontSize: u(14, sx) }]}>GST Certificate</Text>
                      <Text style={[styles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>
                        Uploaded
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.reviewFieldLabel, { fontSize: u(14, sx) }]}>Business License</Text>
                      <Text style={[styles.reviewFieldValue, { fontSize: u(14, sx), marginTop: u(5, sx) }]}>
                        Uploaded
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <View style={{ marginTop: u(16, sx), paddingHorizontal: contentInsetX, width: screenW }}>
                <View style={[styles.reviewTermsBox, { width: contentW, alignSelf: 'center', borderRadius: u(10, sx) }]}>
                  <Text style={[styles.reviewTermsText, { fontSize: u(12, sx), lineHeight: u(18, sx) }]}>
                    By submitting, you agree to our terms of service and confirm that all information provided is
                    accurate
                  </Text>
                </View>
              </View>

              {/** Step 4: narrower BACK leaves room for SUBMIT label (385 − gap − back) */}
              <View
                style={{
                  marginTop: u(22, sx),
                  marginBottom: u(8, sx),
                  width: contentW,
                  alignSelf: 'center',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: u(25, sx),
                }}
              >
                <Pressable
                  onPress={() => setStep(3)}
                  style={[
                    styles.footerBackBtn,
                    {
                      width: u(118, sx),
                      height: u(55, sx),
                      borderRadius: u(10, sx),
                      borderColor: 'rgba(8, 59, 48, 0.17)',
                      flexShrink: 0,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.footerBackLabel,
                      {
                        fontSize: u(16, sx),
                        lineHeight: u(23, sx),
                        letterSpacing: u(1, sx),
                        color: C.headerGreen,
                      },
                    ]}
                  >
                    BACK
                  </Text>
                </Pressable>
                <View
                  style={{
                    width: contentW - u(25, sx) - u(118, sx),
                    height: u(55, sx),
                    flexShrink: 0,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Submit for review"
                    onPress={() => {
                      setSetupComplete(true);
                    }}
                    style={[
                      styles.ctaGradient,
                      {
                        width: '100%',
                        height: '100%',
                        borderRadius: u(10, sx),
                        overflow: 'hidden',
                      },
                    ]}
                  >
                    <Image
                      source={ASSETS.ctaBg}
                      style={StyleSheet.absoluteFillObject}
                      resizeMode="stretch"
                      accessibilityIgnoresInvertColors
                    />
                    <Text
                      style={[
                        styles.ctaLabel,
                        {
                          letterSpacing: u(1, sx),
                          fontSize: u(16, sx),
                          lineHeight: u(23, sx),
                          color: '#ffffff',
                          zIndex: 1,
                          textAlign: 'center',
                        },
                      ]}
                      numberOfLines={2}
                    >
                      SUBMIT FOR REVIEW
                    </Text>
                  </Pressable>
                </View>
              </View>
            </>
          )}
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
  /** Header + progress stay fixed; body scrolls underneath. */
  stickyHeaderWrap: {
    zIndex: 10,
    elevation: 10,
    backgroundColor: '#ffffff',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  decorAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  headerBlock: {
    width: '100%',
    zIndex: 1,
    overflow: 'hidden',
    /** PNG ke peeche hamesha Figma jaisa solid green — gap/transparency par white nahi */
    backgroundColor: C.headerGreen,
  },
  headerImageWell: {
    overflow: 'hidden',
    backgroundColor: C.headerGreen,
  },
  headerStatusFill: {
    backgroundColor: '#083b30',
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: {
    width: '100%',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    width: '100%',
  },
  headerTitleRowSpacer: {
    flex: 1,
    minWidth: 10,
  },
  backHit: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
    paddingRight: 12,
  },
  stepNavText: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#ffffff',
    flexShrink: 0,
    textAlign: 'right',
  },
  heroTitleFlex: {
    fontFamily: 'Parkinsans_700Bold',
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  progressTrack: {
    backgroundColor: '#ffffff',
    zIndex: 1,
  },
  progressFillBar: {
    backgroundColor: C.accentYellow,
    marginLeft: 0,
  },
  introRow: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'visible',
    zIndex: 2,
  },
  /** Composite PNG from Figma includes fill + border */
  storeIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  introTextCol: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 50,
  },
  storeInfoTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#000000',
    textTransform: 'capitalize',
  },
  fieldLabel: {
    fontFamily: 'Parkinsans_400Regular',
    letterSpacing: 0.16,
    color: C.label,
  },
  input: {
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#ffffff',
    fontFamily: 'Parkinsans_400Regular',
    color: '#000000',
  },
  /** Step 2 — reference UI: crisp borders, minimal elevation vs step 1 card shadow */
  inputStep2: {
    ...Platform.select({
      ios: {
        shadowColor: 'transparent',
        shadowOpacity: 0,
        shadowRadius: 0,
        shadowOffset: { width: 0, height: 0 },
      },
      android: { elevation: 0 },
      default: {},
    }),
  },
  inputWrap: {
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
  },
  inputWrapStep2: {
    ...Platform.select({
      ios: {
        shadowColor: 'transparent',
        shadowOpacity: 0,
        shadowRadius: 0,
        shadowOffset: { width: 0, height: 0 },
      },
      android: { elevation: 0 },
      default: {},
    }),
  },
  inputInner: {
    flex: 1,
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: '#000000',
    paddingVertical: 0,
    paddingHorizontal: 14,
  },
  chipOuter: {
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    ...cardShadow(),
  },
  chipSelected: {
    borderColor: C.successBorder,
    backgroundColor: C.successBgIcon,
  },
  pressed: {
    opacity: 0.94,
  },
  chipText: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.chipText,
    textAlign: 'center',
  },
  hoursShell: {
    alignSelf: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  segmentFixed: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: C.accentYellow,
  },
  segmentInactive: {
    backgroundColor: '#ffffff',
  },
  segment247: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#000000',
    textTransform: 'lowercase',
  },
  segment247Muted: {
    opacity: 0.45,
  },
  segmentByDay: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.mutedDay,
    textTransform: 'capitalize',
  },
  segmentByDayOn: {
    color: '#000000',
    fontFamily: 'Parkinsans_500Medium',
  },
  notice: {
    alignSelf: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.successBorder,
    backgroundColor: C.successBg,
  },
  noticeText: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.successText,
  },
  ctaGradient: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Fill Pressable — avoids 0-height layout when children are only absolutely positioned */
  ctaImageBgFill: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  ctaLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  locationActionBase: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#04c129',
  },
  locationActionLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#000000',
  },
  footerBackBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.border,
  },
  footerBackLabel: {
    fontFamily: 'Parkinsans_500Medium',
    textTransform: 'uppercase',
  },
  /** Step 3 — Figma 101:1939 */
  step3Hint: {
    fontFamily: 'Inter_400Regular',
    letterSpacing: 0.28,
    color: C.docHint,
  },
  dashedPhotoCard: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(4, 193, 41, 0.09)',
    borderColor: C.headerGreen,
    borderStyle: 'dashed',
  },
  addPhotoLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.headerGreen,
    textAlign: 'center',
  },
  uploadDocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#ffffff',
  },
  uploadDocIconBg: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(4, 193, 41, 0.06)',
  },
  uploadDocTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.docUploadTitle,
  },
  uploadDocSub: {
    fontFamily: 'Inter_400Regular',
    letterSpacing: 0.28,
    color: C.docHint,
  },
  /** Step 4 — Figma 101:2209 */
  reviewIntroSubtitle: {
    fontFamily: 'Inter_400Regular',
    letterSpacing: 0.32,
    color: C.reviewIntroSubtitle,
  },
  reviewCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.border,
    alignSelf: 'center',
  },
  reviewSectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewGreenBar: {
    backgroundColor: C.successBorder,
  },
  reviewSectionHeading: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.reviewSectionHeading,
  },
  reviewFieldLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.reviewLabel,
    textTransform: 'capitalize',
  },
  reviewFieldValue: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: C.reviewValue,
    textTransform: 'capitalize',
  },
  reviewDivider: {
    height: 1,
    width: '100%',
    backgroundColor: C.border,
  },
  reviewTermsBox: {
    backgroundColor: C.termsBoxBg,
    borderWidth: 1,
    borderColor: C.termsBoxBorder,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  reviewTermsText: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.termsText,
  },
});
