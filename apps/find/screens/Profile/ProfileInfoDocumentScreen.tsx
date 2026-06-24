import React, { useCallback, useMemo } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';

import {
  PROFILE_INFO_LAYOUT,
} from './profileInfoDocumentAssets';
import type {
  InfoContentBlock,
  ProfileInfoDocumentConfig,
} from './profileInfoDocumentContent';
import { SettingsBackButton } from './settingsFigmaUi';

type Props = {
  config: ProfileInfoDocumentConfig;
};

function DotBullet({ u, color }: { u: (n: number) => number; color: string }) {
  const L = PROFILE_INFO_LAYOUT;
  return (
    <View
      style={{
        width: u(L.bulletSize),
        height: u(L.bulletSize),
        borderRadius: u(L.bulletSize / 2),
        backgroundColor: color,
        marginTop: u(7),
      }}
    />
  );
}

function renderBlocks(
  blocks: readonly InfoContentBlock[],
  u: (n: number) => number,
  styles: ReturnType<typeof createDocStyles>,
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  blocks.forEach((block, i) => {
    if (block.type === 'paragraph') {
      nodes.push(
        <Text key={`p-${i}`} style={styles.body}>
          {block.text}
        </Text>,
      );
      return;
    }
    if (block.type === 'paragraphs') {
      block.lines.forEach((line, j) => {
        nodes.push(
          <Text key={`pl-${i}-${j}`} style={[styles.body, j > 0 && styles.paragraphSpaced]}>
            {line}
          </Text>,
        );
      });
      return;
    }
    if (block.type === 'link') {
      nodes.push(
        <Pressable
          key={`link-${i}`}
          onPress={() => Linking.openURL(`mailto:${block.text}`)}
          accessibilityRole="link"
          accessibilityLabel={`Email ${block.text}`}
        >
          <Text style={styles.link}>{block.text}</Text>
        </Pressable>,
      );
      return;
    }
    if (block.type === 'orangeBullets') {
      block.items.forEach((item, j) => {
        nodes.push(
          <View key={`ob-${i}-${j}`} style={styles.orangeBulletRow}>
            <Text style={styles.orangeBulletMark}>•</Text>
            <Text style={[styles.body, styles.orangeBulletText]}>{item}</Text>
          </View>,
        );
      });
      return;
    }
    if (block.type === 'bullets') {
      if (block.intro) {
        nodes.push(
          <Text key={`bi-${i}`} style={styles.body}>
            {block.intro}
          </Text>,
        );
      }
      block.items.forEach((item, j) => {
        nodes.push(
          <View key={`b-${i}-${j}`} style={styles.bulletRow}>
            <DotBullet u={u} color={PROFILE_INFO_LAYOUT.bulletColor} />
            <Text style={styles.bulletText}>{item}</Text>
          </View>,
        );
      });
      if (block.footer) {
        nodes.push(
          <Text key={`bf-${i}`} style={[styles.body, styles.paragraphSpaced]}>
            {block.footer}
          </Text>,
        );
      }
      return;
    }
    if (block.type === 'section') {
      nodes.push(
        <View key={`sec-${i}`} style={styles.section}>
          <Text style={styles.sectionTitle}>{block.title}</Text>
          {block.subtitle ? (
            <Text style={[styles.body, styles.sectionSubtitle]}>{block.subtitle}</Text>
          ) : null}
          {block.body ? <Text style={styles.body}>{block.body}</Text> : null}
          {block.blocks ? renderBlocks(block.blocks, u, styles) : null}
        </View>,
      );
    }
  });
  return nodes;
}

function createDocStyles(u: (n: number) => number) {
  const L = PROFILE_INFO_LAYOUT;
  return StyleSheet.create({
    body: {
      fontFamily: FIGMA_FONT.regular,
      fontSize: u(L.bodySize),
      lineHeight: u(L.bodyLineHeight),
      color: L.bodyColor,
    },
    paragraphSpaced: {
      marginTop: u(L.paragraphGap),
    },
    section: {
      marginTop: u(L.sectionGap),
    },
    sectionTitle: {
      fontFamily: FIGMA_FONT.semibold,
      fontSize: u(L.sectionTitleSize),
      color: L.sectionTitleColor,
      marginBottom: u(6),
    },
    sectionSubtitle: {
      marginBottom: u(4),
    },
    bulletRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: u(L.bulletGap),
      marginTop: u(6),
    },
    bulletText: {
      flex: 1,
      fontFamily: FIGMA_FONT.regular,
      fontSize: u(L.bodySize),
      lineHeight: u(L.bodyLineHeight),
      color: L.bodyColor,
    },
    orangeBulletRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginTop: u(6),
    },
    orangeBulletMark: {
      fontFamily: FIGMA_FONT.regular,
      fontSize: u(L.linkSize),
      lineHeight: u(L.bodyLineHeight),
      color: L.linkColor,
      width: u(14),
    },
    orangeBulletText: {
      flex: 1,
    },
    link: {
      fontFamily: FIGMA_FONT.regular,
      fontSize: u(L.linkSize),
      lineHeight: u(L.bodyLineHeight),
      color: L.linkColor,
      textDecorationLine: 'underline',
      marginTop: u(8),
      marginBottom: u(8),
    },
    cardTitle: {
      fontFamily: FIGMA_FONT.semibold,
      fontSize: u(L.cardTitleSize),
      color: L.cardTitleColor,
      marginBottom: u(12),
    },
    lastUpdated: {
      fontFamily: FIGMA_FONT.regular,
      fontSize: u(L.bodySize),
      lineHeight: u(L.bodyLineHeight),
      color: L.bodyColor,
      marginTop: u(16),
    },
  });
}

export function ProfileInfoDocumentScreen({ config }: Props) {
  const navigation = useNavigation();
  const { u, screenWidth, sx } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const L = PROFILE_INFO_LAYOUT;

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const docStyles = useMemo(() => createDocStyles(u), [u]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(L.headerGradientHeight) + insets.top,
        },
        content: {
          flex: 1,
        },
        stickyHeaderContainer: {
          backgroundColor: '#FFF5EE', // soft peach matching the top gradient
          paddingHorizontal: u(L.contentPadX),
          paddingBottom: u(12),
        },
        headerBlock: {
          paddingTop: insets.top + u(16),
        },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
          textTransform: 'capitalize',
          marginBottom: u(6),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.subtitleSize),
          lineHeight: u(L.subtitleLineHeight),
          color: L.subtitleColor,
          opacity: L.subtitleOpacity,
          marginBottom: u(24),
        },
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(40),
        },
      }),
    [insets.top, insets.bottom, screenWidth, u],
  );

  const bodyNodes = useMemo(
    () => renderBlocks(config.blocks, u, docStyles),
    [config.blocks, u, docStyles],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(L.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={styles.headerGradient}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        stickyHeaderIndices={[0]}
      >
        <View style={styles.stickyHeaderContainer}>
          <View style={styles.headerBlock}>
            <View style={{ marginBottom: u(L.titleGapAfterBackButton) }}>
              <SettingsBackButton u={u} onPress={handleBack} />
            </View>
            <Text style={styles.title}>{config.screenTitle}</Text>
            <Text style={styles.subtitle}>{config.subtitle}</Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: u(L.contentPadX) }}>
          <ProductCardShadowShell
            u={u}
            borderRadius={L.cardRadius}
            style={{
              width: u(L.contentWidth),
              alignSelf: 'center',
            }}
            contentStyle={{
              backgroundColor: '#ffffff',
              borderWidth: 1,
              borderColor: L.cardBorderColor,
              paddingHorizontal: u(L.cardPadX),
              paddingTop: u(L.cardPadTop),
              paddingBottom: u(L.cardPadBottom),
            }}
          >
            <Text style={docStyles.cardTitle}>{config.cardTitle}</Text>
            {bodyNodes}
            {config.lastUpdated ? (
              <Text style={docStyles.lastUpdated}>{config.lastUpdated}</Text>
            ) : null}
          </ProductCardShadowShell>
        </View>
      </ScrollView>
    </View>
  );
}
