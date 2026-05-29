import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  FIGMA_TOAST_CLOSE_HIT_PT,
  FIGMA_TOAST_CLOSE_PT,
  FIGMA_TOAST_CONTENT_GAP_PT,
  FIGMA_TOAST_ICON_GLYPH_PT,
  FIGMA_TOAST_ICON_PT,
  FIGMA_TOAST_ICON_RADIUS_PT,
  FIGMA_TOAST_LAYOUT_GRADIENT_ANGLE,
  FIGMA_TOAST_LAYOUT_PADDING_Y,
  FIGMA_TOAST_MAX_LINES,
  FIGMA_TOAST_PADDING_H_PT,
  FIGMA_TOAST_RADIUS_PT,
  FIGMA_TOAST_THEMES,
  FIGMA_TOAST_WIDTH_PT,
  figmaToastGradientEndpoints,
  resolveFigmaToastContent,
  type FigmaToastLayout,
  type FigmaToastVariant,
  uFigmaToast,
} from '../constants/figmaToastTheme';
import { FigmaToastCloseIcon, FigmaToastTypeIcon } from './toastSvgAssets';

export type FigmaToastContentProps = {
  title: string;
  body: string;
  type: FigmaToastVariant;
  scale: number;
  width?: number;
  onDismiss?: () => void;
};

const androidTextFix =
  Platform.OS === 'android' ? ({ includeFontPadding: false } as const) : {};

function isMultiLineLayout(layout: FigmaToastLayout): boolean {
  return layout === 'title-body' || layout === 'stacked' || layout === 'inline-rich';
}

/** Static Figma toast card — used by animated overlay and react-native-toast-message. */
export function FigmaToastContent({
  title,
  body,
  type,
  scale: sx,
  width,
  onDismiss,
}: FigmaToastContentProps) {
  const theme = FIGMA_TOAST_THEMES[type];
  const resolved = useMemo(
    () => resolveFigmaToastContent(type, title, body),
    [type, title, body],
  );
  const { layout, line1, line2 } = resolved;
  const lineLimits = FIGMA_TOAST_MAX_LINES[layout];

  const toastW = width ?? uFigmaToast(FIGMA_TOAST_WIDTH_PT, sx);
  const iconGlyph = uFigmaToast(FIGMA_TOAST_ICON_GLYPH_PT, sx);
  const closeGlyph = uFigmaToast(FIGMA_TOAST_CLOSE_PT, sx);
  const closeHit = uFigmaToast(FIGMA_TOAST_CLOSE_HIT_PT, sx);
  const paddingY = uFigmaToast(FIGMA_TOAST_LAYOUT_PADDING_Y[layout], sx);
  const paddingH = uFigmaToast(FIGMA_TOAST_PADDING_H_PT, sx);
  const gap = uFigmaToast(FIGMA_TOAST_CONTENT_GAP_PT, sx);
  const iconSize = uFigmaToast(FIGMA_TOAST_ICON_PT, sx);

  const gradientAngle = FIGMA_TOAST_LAYOUT_GRADIENT_ANGLE[layout];
  const gradient = figmaToastGradientEndpoints(gradientAngle);
  const multiLine = isMultiLineLayout(layout);

  const renderText = () => {
    switch (layout) {
      case 'title-body':
        return (
          <View style={styles.textCol}>
            {line1 ? (
              <Text
                style={[
                  styles.titleBodyTitle,
                  {
                    fontSize: uFigmaToast(14, sx),
                    lineHeight: uFigmaToast(20, sx),
                    color: theme.titleColor,
                    textTransform: type === 'success' ? 'none' : 'capitalize',
                  },
                ]}
                numberOfLines={lineLimits.primary}
                ellipsizeMode="tail"
                {...androidTextFix}
              >
                {line1}
              </Text>
            ) : null}
            {line2 ? (
              <Text
                style={[
                  styles.titleBodyBody,
                  {
                    fontSize: uFigmaToast(13, sx),
                    lineHeight: uFigmaToast(19, sx),
                    marginTop: line1 ? uFigmaToast(4, sx) : 0,
                    color: theme.bodyColor,
                  },
                ]}
                numberOfLines={lineLimits.secondary}
                ellipsizeMode="tail"
                {...androidTextFix}
              >
                {line2}
              </Text>
            ) : null}
          </View>
        );

      case 'inline-rich':
        return (
          <View style={styles.textCol}>
            <Text
              style={{
                fontSize: uFigmaToast(14, sx),
                lineHeight: uFigmaToast(22, sx),
                color: theme.bodyColor,
              }}
              numberOfLines={lineLimits.primary}
              ellipsizeMode="tail"
              {...androidTextFix}
            >
              <Text
                style={[
                  styles.inlineRichBold,
                  { color: theme.titleColor },
                ]}
              >
                {line1}
              </Text>
              <Text style={styles.inlineRichRegular}>{line2}</Text>
            </Text>
          </View>
        );

      case 'stacked':
        return (
          <View style={styles.textCol}>
            <Text
              style={[
                styles.stackedLine1,
                {
                  fontSize: uFigmaToast(14, sx),
                  lineHeight: uFigmaToast(20, sx),
                  color: theme.bodyColor,
                },
              ]}
              numberOfLines={lineLimits.primary}
              ellipsizeMode="tail"
              {...androidTextFix}
            >
              {line1}
            </Text>
            <Text
              style={[
                styles.stackedLine2,
                {
                  fontSize: uFigmaToast(14, sx),
                  lineHeight: uFigmaToast(20, sx),
                  color: theme.bodyColor,
                },
              ]}
              numberOfLines={lineLimits.secondary}
              ellipsizeMode="tail"
              {...androidTextFix}
            >
              {line2}
            </Text>
          </View>
        );

      case 'single-line':
      default:
        return (
          <View style={styles.textCol}>
            <Text
              style={[
                styles.singleLine,
                {
                  fontSize: uFigmaToast(14, sx),
                  lineHeight: uFigmaToast(22, sx),
                  color: theme.bodyColor,
                },
              ]}
              numberOfLines={lineLimits.primary}
              ellipsizeMode="tail"
              {...androidTextFix}
            >
              {line1}
            </Text>
          </View>
        );
    }
  };

  return (
    <LinearGradient
      colors={[...theme.colors]}
      locations={[...theme.locations]}
      start={gradient.start}
      end={gradient.end}
      style={[
        styles.toast,
        multiLine ? styles.toastMultiLine : styles.toastSingleLine,
        {
          width: toastW,
          borderRadius: uFigmaToast(FIGMA_TOAST_RADIUS_PT, sx),
          paddingHorizontal: paddingH,
          paddingVertical: paddingY,
        },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          multiLine ? { marginTop: uFigmaToast(2, sx) } : null,
          {
            width: iconSize,
            height: iconSize,
            borderRadius: uFigmaToast(FIGMA_TOAST_ICON_RADIUS_PT, sx),
            marginRight: gap,
            borderColor: theme.iconBorder,
          },
        ]}
      >
        <FigmaToastTypeIcon type={type} size={iconGlyph} />
      </View>

      {renderText()}

      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
          style={({ pressed }) => [
            styles.closeBtn,
            multiLine ? { marginTop: uFigmaToast(2, sx) } : null,
            {
              width: closeHit,
              height: closeHit,
              marginLeft: gap,
              opacity: pressed ? 0.6 : 1,
            },
          ]}
        >
          <FigmaToastCloseIcon size={closeGlyph} />
        </Pressable>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  toast: {
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 6,
  },
  toastSingleLine: {
    alignItems: 'center',
  },
  toastMultiLine: {
    alignItems: 'flex-start',
  },
  iconBox: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  titleBodyTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
  },
  titleBodyBody: {
    fontFamily: 'Parkinsans_400Regular',
  },
  inlineRichBold: {
    fontFamily: 'Parkinsans_500Medium',
  },
  inlineRichRegular: {
    fontFamily: 'Parkinsans_400Regular',
  },
  stackedLine1: {
    fontFamily: 'Parkinsans_600SemiBold',
  },
  stackedLine2: {
    fontFamily: 'Parkinsans_400Regular',
  },
  singleLine: {
    fontFamily: 'Parkinsans_400Regular',
  },
  closeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
