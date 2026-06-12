import React from "react";
import Svg, { Path } from "react-native-svg";

type CoffeeCupBadgeIconProps = {
  size?: number;
  color?: string;
};

export function CoffeeCupBadgeIcon({
  size = 34,
  color = "#fe5200",
}: CoffeeCupBadgeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path
        d="M16 9c0-1.7 1.3-3 3-3"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <Path
        d="M24 8c0-2 1.4-3.5 3-4"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <Path
        d="M32 10c0-1.7 1-3 2.3-4"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <Path
        d="M11 18h22v5c0 6.6-5.4 12-12 12h-1c-6.1 0-11-4.9-11-11v-6Z"
        stroke={color}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      <Path
        d="M33 20h2.5a5.5 5.5 0 1 1 0 11H33"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M11 38h27"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <Path
        d="M16 41h17"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}
