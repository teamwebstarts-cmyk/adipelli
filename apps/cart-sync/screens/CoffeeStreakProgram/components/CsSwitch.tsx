import React from 'react';
import { TouchableWithoutFeedback, View } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';

type Props = {
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
};

/** Figma toggle — 38×23 track with sliding knob (101:13467). */
export function CsSwitch({ value, onValueChange, disabled }: Props) {
  const trackFill = value ? '#04C129' : '#CBD5E1';
  const knobCx = value ? 26.5 : 11.5;

  return (
    <TouchableWithoutFeedback onPress={() => !disabled && onValueChange(!value)}>
      <View style={{ opacity: disabled ? 0.5 : 1 }}>
        <Svg width="38" height="23" viewBox="0 0 38 23" fill="none">
          <Rect width="38" height="23" rx="11.5" fill={trackFill} />
          <Circle cx={knobCx} cy="11.5" r="9.5" fill="#FFFFFF" />
        </Svg>
      </View>
    </TouchableWithoutFeedback>
  );
}
