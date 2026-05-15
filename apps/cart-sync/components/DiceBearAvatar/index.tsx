/**
 * DiceBearAvatar
 *
 * Generates a deterministic avatar via DiceBear's HTTP API.
 * Uses the "initials" style to show stylized letters.
 * Returns a PNG because React Native Image handles PNGs perfectly.
 *
 * If the image fails to load (e.g., no internet), it falls back
 * to perfectly centered initials using standard React Native View/Text.
 */

import React, { useState } from 'react';
import { Image, Text, View, ViewStyle } from 'react-native';

type Shape = 'circle' | 'square';

type Props = {
  /** The string used to deterministically generate the avatar (full name or email). */
  seed: string;
  /** Width and height in logical pixels. */
  size: number;
  /** Circle or rounded-square. Defaults to 'circle'. */
  shape?: Shape;
  /** Corner radius for 'square' shape. Defaults to size * 0.23. */
  borderRadius?: number;
  /** Optional container style overrides. */
  style?: ViewStyle;
};

// ─── helpers ────────────────────────────────────────────────────────────────

/** Extracts up to 2 initials (e.g., "John Doe" -> "JD", "store@mail.com" -> "ST") */
function getInitials(seed: string): string {
  const s = (seed || '').trim();
  if (!s) return '?';

  const name = s.includes('@') ? s.split('@')[0] : s;
  const parts = name.replace(/[^a-zA-Z\s]/g, ' ').trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return '?';
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Builds the URL for the stylized "initials" style */
function buildAvatarUrl(seed: string): string {
  const encoded = encodeURIComponent((seed || 'U').trim());
  // Using 'initials' style. Returning PNG size=128
  return `https://api.dicebear.com/9.x/initials/png?seed=${encoded}&size=128`;
}

// ─── component ──────────────────────────────────────────────────────────────

export function DiceBearAvatar({
  seed,
  size,
  shape = 'circle',
  borderRadius,
  style,
}: Props) {
  const [failed, setFailed] = useState(false);

  const containerRadius = shape === 'circle' 
    ? size / 2 
    : (borderRadius ?? Math.round(size * 0.23));

  const initials = getInitials(seed);
  const uri = buildAvatarUrl(seed);

  const containerStyle: ViewStyle = {
    width: size,
    height: size,
    borderRadius: containerRadius,
    overflow: 'hidden',
    backgroundColor: '#EEEEEE',
    ...(shape === 'square' && {
      borderWidth: 1.5,
      borderColor: '#DADADA',
    }),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...(style as object),
  };

  return (
    <View style={containerStyle}>
      {!failed ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          resizeMode="cover"
          onError={() => setFailed(true)}
          accessibilityLabel={`Avatar for ${seed}`}
          accessibilityIgnoresInvertColors
        />
      ) : (
        // BULLETPROOF FALLBACK: Standard RN Text centered with Flexbox
        <Text
          style={{
            color: '#666666',
            fontSize: Math.round(size * 0.36),
            fontWeight: '700',
            letterSpacing: 1,
            textAlign: 'center',
            includeFontPadding: false,
            textAlignVertical: 'center',
          }}
          numberOfLines={1}
        >
          {initials}
        </Text>
      )}
    </View>
  );
}

export function DiceBearAvatarCircle(props: Omit<Props, 'shape'>) {
  return <DiceBearAvatar {...props} shape="circle" />;
}

export function DiceBearAvatarSquare(props: Omit<Props, 'shape'>) {
  return <DiceBearAvatar {...props} shape="square" />;
}
