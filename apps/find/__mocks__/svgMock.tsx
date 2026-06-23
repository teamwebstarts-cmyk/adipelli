import React from "react";
import { View } from "react-native";

/** ponytail: jest stub for react-native-svg-transformer imports */
export default function SvgMock(props: Record<string, unknown>) {
  return <View {...props} />;
}
