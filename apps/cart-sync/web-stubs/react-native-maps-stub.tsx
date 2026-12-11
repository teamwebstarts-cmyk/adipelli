/**
 * Web stub for `react-native-maps`.
 *
 * react-native-maps ships native-only modules (codegenNativeCommands) that
 * Metro refuses to bundle for the web platform, which makes `expo start --web`
 * fail with an InternalError. The web build is only used for local preview /
 * QA, where an actual native map is not available anyway, so we render a
 * placeholder that is API-compatible enough not to crash the screen.
 */
import React from "react";
import { View, Text, StyleSheet } from "react-native";

export const PROVIDER_GOOGLE = "google";
export const PROVIDER_DEFAULT = undefined;

type Region = {
  latitude: number;
  longitude: number;
  latitudeDelta?: number;
  longitudeDelta?: number;
};

const Placeholder = ({ style, children }: { style?: any; children?: React.ReactNode }) => (
  <View style={[styles.map, style]}>
    <Text style={styles.label}>Map preview is unavailable on web</Text>
    {children}
  </View>
);

export const Marker = ({ children }: { children?: React.ReactNode }) => <>{children}</>;

const MapView = React.forwardRef<any, any>((props, _ref) => (
  <Placeholder style={props?.style}>{props?.children}</Placeholder>
));

MapView.displayName = "MapViewWebStub";

export default MapView;
export type { Region };

const styles = StyleSheet.create({
  map: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EDEDED",
  },
  label: {
    color: "#666",
    fontSize: 12,
    textAlign: "center",
    paddingHorizontal: 12,
  },
});
