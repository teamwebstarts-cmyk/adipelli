import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';
import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';

/** Figma: Help Center — frame help center 101:17191 */
const FIGMA_W = 428;

const C = {
  headerGreen: '#083b30',
  questionText: '#011410',
  answerMuted: '#838383',
  sectionKicker: '#7c7c7c',
  cardBorder: '#dddddd',
  questionStripBg: '#f0f0f0',
  screenBg: '#ffffff',
};

const ASSETS = {
  headerBg: require('../assets/images/header-bg.png'),
  bodyGradientBg: require('../assets/images/body-gradient-bg.png'),
  backChevron: require('../assets/images/back-chevron-figma.png'),
};

export type FAQBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'bullets'; lines: string[] };

export type FAQItem = {
  question: string;
  blocks: FAQBlock[];
};

export const HELP_CENTER_FAQ_ITEMS: FAQItem[] = [
  {
    question: '1. What is link stores?',
    blocks: [
      {
        type: 'paragraph',
        text:
          'Link Stores is a platform that connects convenience stores and customers in one app. Store owners can manage inventory, promote products, and increase sales, while customers can find nearby stores, deals, and rewards.',
      },
    ],
  },
  {
    question: '2. Who can use Link Stores?',
    blocks: [
      {
        type: 'bullets',
        lines: [
          'Convenience store owners',
          'Gas station stores',
          'Small retail stores',
          'Customers looking for nearby products and deals.',
        ],
      },
    ],
  },
  {
    question: '3. How do i add my store to link stores?',
    blocks: [
      {
        type: 'bullets',
        lines: [
          'Create a store owner account',
          'Go to My Stores',
          'Tap Add Store',
          'Enter store details like name, address, and contact information',
          'Submit for verification',
          'Once approved, your store will appear in the app.',
        ],
      },
    ],
  },
];

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function faqCardShadow(sx: number) {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: u(15, sx), height: u(20, sx) },
    shadowOpacity: 0.62,
    shadowRadius: u(45, sx),
    elevation: 6,
  };
}

function FAQCard({
  sx,
  contentW,
  item,
  style,
}: {
  sx: number;
  contentW: number;
  item: FAQItem;
  style?: object;
}) {
  const radius = u(10, sx);
  return (
    <View
      style={[
        {
          width: contentW,
          alignSelf: 'center',
          borderRadius: radius,
          borderWidth: 1,
          borderColor: C.cardBorder,
          backgroundColor: '#ffffff',
          overflow: 'hidden',
        },
        faqCardShadow(sx),
        style,
      ]}
    >
      <View
        style={{
          backgroundColor: C.questionStripBg,
          paddingVertical: u(15, sx),
          paddingHorizontal: u(14, sx),
        }}
      >
        <Text
          style={[
            styles.questionText,
            {
              fontSize: u(12, sx),
              lineHeight: u(17, sx),
            },
          ]}
        >
          {item.question}
        </Text>
      </View>

      <View style={{ paddingHorizontal: u(14, sx), paddingTop: u(12, sx), paddingBottom: u(14, sx) }}>
        {item.blocks.map((block, i) =>
          block.type === 'paragraph' ? (
            <Text
              key={i}
              style={[
                styles.answerText,
                {
                  fontSize: u(12, sx),
                  lineHeight: u(17, sx),
                },
              ]}
            >
              {block.text}
            </Text>
          ) : (
            <View key={i}>
              {block.lines.map((line, j) => (
                <Text
                  key={j}
                  style={[
                    styles.answerText,
                    {
                      fontSize: u(12, sx),
                      lineHeight: u(17, sx),
                      marginTop: j > 0 ? u(4, sx) : 0,
                    },
                  ]}
                >
                  • {line}
                </Text>
              ))}
            </View>
          ),
        )}
      </View>
    </View>
  );
}

type Props = {
  onBack: () => void;
};

/** Full-screen Help Center (wrap with `Modal` from Settings). Figma 101:17191. */
export default function HelpCenterScreen({ onBack }: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const contentW = u(385, sx);
  const insetX = u(22.03, sx);
  const headerImgH = u(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const backIconH = u(15, sx);
  const bodyGradH = screenW * (1040 / 428);
  const navInset = bottomNavContentInset(sx, insets.bottom);
  const cardGap = u(16, sx);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBlockH }]}>
          <View style={[styles.headerStatusFill, { height: insets.top, width: screenW }]} />
          <View style={[styles.headerImageWell, { width: screenW, height: headerImgH }]}>
            <Image
              source={ASSETS.headerBg}
              style={{ width: screenW, height: headerImgH }}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
            />
          </View>
          <View
            style={[
              styles.headerOverlay,
              {
                paddingTop: insets.top,
                paddingBottom: headerOverlayBottomPad,
              },
            ]}
            pointerEvents="box-none"
          >
            <View style={[styles.headerInner, { paddingHorizontal: insetX }]}>
              <View style={[styles.headerTopRow, { marginTop: u(8, sx), marginBottom: u(6, sx) }]}>
                <Pressable
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  onPress={onBack}
                  style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
                >
                  <Image
                    source={ASSETS.backChevron}
                    style={{ height: backIconH, aspectRatio: 23 / 18 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Pressable>
              </View>
              <Text
                style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx), marginTop: u(6, sx) }]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Help Center
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  {
                    marginTop: u(4, sx),
                    fontSize: u(16, sx),
                    lineHeight: u(25, sx),
                    letterSpacing: 0.32,
                  },
                ]}
              >
                FAQ’s and guides
              </Text>
            </View>
          </View>
        </View>
        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: cardGap,
            paddingBottom: navInset + u(28, sx),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image
            source={ASSETS.bodyGradientBg}
            style={{ width: screenW, height: bodyGradH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>

        <View style={{ width: screenW, paddingHorizontal: insetX }}>
          <Text
            style={[
              styles.sectionKicker,
              {
                fontSize: u(14, sx),
                lineHeight: u(20, sx),
                marginBottom: u(10, sx),
                alignSelf: 'center',
              },
            ]}
          >
            LINK STORES - FAQ
          </Text>

          {HELP_CENTER_FAQ_ITEMS.map((item, index) => (
            <FAQCard
              key={index}
              sx={sx}
              contentW={contentW}
              item={item}
              style={index > 0 ? { marginTop: cardGap } : undefined}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screenBg },
  stickyHeaderWrap: { zIndex: 10, elevation: 10, backgroundColor: C.screenBg },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: -1 },
  headerBlock: { width: '100%', zIndex: 1, overflow: 'hidden', backgroundColor: C.headerGreen },
  headerImageWell: { overflow: 'hidden', backgroundColor: C.headerGreen },
  headerStatusFill: { backgroundColor: '#083b30' },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: { width: '100%' },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  backHit: { paddingVertical: 4, paddingRight: 8 },
  heroTitle: { fontFamily: 'Parkinsans_700Bold', color: '#ffffff', textTransform: 'capitalize' },
  subtitle: { fontFamily: 'Inter_400Regular', color: '#ffffff' },
  sectionKicker: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.sectionKicker,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  questionText: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.questionText,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  answerText: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.answerMuted,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
});
