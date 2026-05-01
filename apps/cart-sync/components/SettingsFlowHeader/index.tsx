import React from "react";
import { View, Text, TouchableOpacity, StyleProp, ViewStyle } from "react-native";
import { ChevronLeft } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { isSmallScreen } from "../../utils/responsive";
import { settingsFlowHeaderStyles as styles } from "./styles";

export type SettingsFlowHeaderProps = {
  title: string;
  subtitle?: string;
  /** Applied after base header styles (e.g. safe-area `paddingTop`). */
  headerStyle?: StyleProp<ViewStyle>;
  /** When set (e.g. full-screen Modal), runs instead of `navigation.goBack()`. */
  onPressBack?: () => void;
};

// Inner component that can safely call useNavigation() — only mounted when navigation context exists
function SettingsFlowHeaderWithNav({ title, subtitle, headerStyle, onPressBack }: SettingsFlowHeaderProps) {
  const navigation = useNavigation();

  const handleBack = () => {
    if (onPressBack) {
      onPressBack();
    } else {
      navigation.goBack();
    }
  };

  return <SettingsFlowHeaderUI title={title} subtitle={subtitle} headerStyle={headerStyle} handleBack={handleBack} />;
}

// Pure UI — no navigation hooks, safe inside native Modals
function SettingsFlowHeaderUI({
  title,
  subtitle,
  headerStyle,
  handleBack,
}: {
  title: string;
  subtitle?: string;
  headerStyle?: StyleProp<ViewStyle>;
  handleBack: () => void;
}) {
  return (
    <View style={[styles.header, headerStyle]}>
      <LinearGradient
        colors={["#15803d", "#166534", "#14532d"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      />
      <View style={styles.headerPattern} pointerEvents="none">
        <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
        <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
        <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
      </View>
      <View style={styles.headerContent}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ChevronLeft size={isSmallScreen ? 22 : 24} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{title}</Text>
          {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
        </View>
        <View style={styles.placeholder} />
      </View>
    </View>
  );
}

/**
 * SettingsFlowHeader
 *
 * When `onPressBack` is provided (e.g. inside a native Modal that breaks the
 * React Navigation context), we skip useNavigation() entirely so we don't get
 * "Couldn't find a 'route' in context" errors.
 *
 * When `onPressBack` is NOT provided, we fall through to the nav-aware variant
 * so the default goBack() still works in regular screens.
 */
export function SettingsFlowHeader(props: SettingsFlowHeaderProps) {
  if (props.onPressBack) {
    // Safe path — no React Navigation hooks needed
    return (
      <SettingsFlowHeaderUI
        title={props.title}
        subtitle={props.subtitle}
        headerStyle={props.headerStyle}
        handleBack={props.onPressBack}
      />
    );
  }
  // Nav-aware path — requires React Navigation context
  return <SettingsFlowHeaderWithNav {...props} />;
}
