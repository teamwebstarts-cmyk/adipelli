import React from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

function u(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};

/**
 * Inventory-style list empty state (Figma): centered icon, title, subtitle, gradient CTA.
 */
export function FigmaListEmptyState({
  sx,
  icon,
  title,
  subtitle,
  primaryLabel,
  onPrimaryPress,
  primaryButtonIcon,
  minHeight,
}: {
  sx: number;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  primaryLabel?: string;
  onPrimaryPress?: () => void;
  primaryButtonIcon?: React.ReactNode;
  minHeight?: number;
}) {
  const showPrimaryCta = Boolean(primaryLabel && onPrimaryPress);
  const maxContentW = u(320, sx);

  return (
    <View
      style={[
        styles.root,
        {
          minHeight,
          paddingVertical: u(80, sx),
          paddingHorizontal: u(24, sx),
        },
      ]}
    >
      <View style={{ marginBottom: u(24, sx) }}>{icon}</View>

      <Text
        style={[
          styles.title,
          {
            fontSize: u(24, sx),
            lineHeight: u(32, sx),
            marginBottom: u(8, sx),
            maxWidth: maxContentW,
          },
        ]}
        {...androidNoFontPadding}
      >
        {title}
      </Text>

      <Text
        style={[
          styles.subtitle,
          {
            fontSize: u(16, sx),
            lineHeight: u(24, sx),
            marginBottom: showPrimaryCta ? u(32, sx) : 0,
            maxWidth: maxContentW,
          },
        ]}
        {...androidNoFontPadding}
      >
        {subtitle}
      </Text>

      {showPrimaryCta ? (
        <Pressable
          accessibilityRole="button"
          onPress={onPrimaryPress}
          style={({ pressed }) => [
            styles.ctaPressable,
            { maxWidth: maxContentW, width: '100%', opacity: pressed ? 0.92 : 1 },
          ]}
        >
          <LinearGradient
            colors={['#ffc508', '#083b30']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[
              styles.ctaGradient,
              {
                paddingVertical: u(14, sx),
                paddingHorizontal: u(20, sx),
                borderRadius: u(18, sx),
                gap: u(8, sx),
              },
            ]}
          >
            {primaryButtonIcon}
            <Text
              style={[
                styles.ctaLabel,
                { fontSize: u(16, sx), letterSpacing: u(0.5, sx) },
              ]}
              {...androidNoFontPadding}
            >
              {primaryLabel}
            </Text>
          </LinearGradient>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  title: {
    fontFamily: 'Parkinsans_700Bold',
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: 'Parkinsans_400Regular',
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  ctaPressable: {
    alignSelf: 'center',
    shadowColor: '#083b30',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 8,
  },
  ctaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  ctaLabel: {
    fontFamily: 'Parkinsans_700Bold',
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
});
