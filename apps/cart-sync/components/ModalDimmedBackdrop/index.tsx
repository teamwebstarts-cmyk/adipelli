import React from "react";
import { View, Pressable, StyleSheet, StyleProp, ViewStyle } from "react-native";

const DEFAULT_BACKDROP = "rgba(0, 0, 0, 0.5)";

type Props = {
  onRequestClose: () => void;
  children: React.ReactNode;
  /** 'center' — small centered card; 'bottom' — content anchored to the bottom (half-sheets) */
  contentLayout?: "center" | "bottom";
  /** Default `rgba(0, 0, 0, 0.5)` */
  backdropColor?: string;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

/**
 * Dismissible dimmed backdrop: taps pass through the inner layer to the `Pressable` when they miss
 * interactive children, because the inner `View` uses `pointerEvents="box-none"`.
 * Children should be a compact card or sheet, not a full-bleed layer (see Store Setup store-hours).
 */
export function ModalDimmedBackdrop({
  onRequestClose,
  children,
  contentLayout = "center",
  backdropColor = DEFAULT_BACKDROP,
  contentContainerStyle,
}: Props) {
  return (
    <View style={styles.root}>
      <Pressable
        accessibilityLabel="Close"
        accessibilityRole="button"
        onPress={onRequestClose}
        style={[StyleSheet.absoluteFillObject, { backgroundColor: backdropColor }]}
      />
      <View
        style={[
          styles.contentLayer,
          contentLayout === "bottom" ? styles.contentBottom : styles.contentCenter,
          contentContainerStyle,
        ]}
        pointerEvents="box-none"
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: "100%",
  },
  contentLayer: {
    flex: 1,
    width: "100%",
  },
  contentCenter: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  contentBottom: {
    justifyContent: "flex-end",
  },
});
