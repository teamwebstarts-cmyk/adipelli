import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  FIGMA_TOAST_CLOSE_HIT_PT,
  FIGMA_TOAST_CLOSE_PT,
  FIGMA_TOAST_CONTENT_GAP_PT,
  FIGMA_TOAST_GRADIENT,
  FIGMA_TOAST_ICON_GLYPH_PT,
  FIGMA_TOAST_ICON_PT,
  FIGMA_TOAST_ICON_RADIUS_PT,
  FIGMA_TOAST_MIN_HEIGHT_PT,
  FIGMA_TOAST_RADIUS_PT,
  FIGMA_TOAST_THEMES,
  FIGMA_TOAST_WIDTH_PT,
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
  const toastW = width ?? uFigmaToast(FIGMA_TOAST_WIDTH_PT, sx);
  const iconGlyph = uFigmaToast(FIGMA_TOAST_ICON_GLYPH_PT, sx);
  const closeGlyph = uFigmaToast(FIGMA_TOAST_CLOSE_PT, sx);
  const closeHit = uFigmaToast(FIGMA_TOAST_CLOSE_HIT_PT, sx);

  return (
    <LinearGradient
      colors={[...theme.colors]}
      locations={[...theme.locations]}
      start={FIGMA_TOAST_GRADIENT.start}
      end={FIGMA_TOAST_GRADIENT.end}
      style={[
        styles.toast,
        {
          width: toastW,
          minHeight: uFigmaToast(FIGMA_TOAST_MIN_HEIGHT_PT, sx),
          borderRadius: uFigmaToast(FIGMA_TOAST_RADIUS_PT, sx),
          paddingHorizontal: uFigmaToast(16, sx),
          paddingVertical: uFigmaToast(14, sx),
        },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          {
            width: uFigmaToast(FIGMA_TOAST_ICON_PT, sx),
            height: uFigmaToast(FIGMA_TOAST_ICON_PT, sx),
            borderRadius: uFigmaToast(FIGMA_TOAST_ICON_RADIUS_PT, sx),
            marginRight: uFigmaToast(FIGMA_TOAST_CONTENT_GAP_PT, sx),
            borderColor: theme.iconBorder,
          },
        ]}
      >
        <FigmaToastTypeIcon type={type} size={iconGlyph} />
      </View>

      <View style={styles.textCol}>
        {title ? (
          <Text
            style={[
              styles.title,
              {
                fontSize: uFigmaToast(14, sx),
                lineHeight: uFigmaToast(20, sx),
                color: theme.titleColor,
              },
            ]}
            numberOfLines={1}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          >
            {title}
          </Text>
        ) : null}
        {body ? (
          <Text
            style={[
              title ? styles.body : styles.title,
              {
                fontSize: title ? uFigmaToast(13, sx) : uFigmaToast(14, sx),
                lineHeight: title ? uFigmaToast(19, sx) : uFigmaToast(20, sx),
                marginTop: title ? uFigmaToast(4, sx) : 0,
                color: title ? theme.bodyColor : theme.titleColor,
              },
            ]}
            numberOfLines={3}
          >
            {body}
          </Text>
        ) : null}
      </View>

      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
          style={({ pressed }) => [
            styles.closeBtn,
            {
              width: closeHit,
              height: closeHit,
              marginLeft: uFigmaToast(FIGMA_TOAST_CONTENT_GAP_PT, sx),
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
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 6,
  },
  iconBox: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: 'Parkinsans_600SemiBold',
    textTransform: 'capitalize',
  },
  body: {
    fontFamily: 'Parkinsans_400Regular',
  },
  closeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
