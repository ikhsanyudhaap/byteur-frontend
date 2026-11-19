import React from 'react';
import Svg, { Circle } from 'react-native-svg';

interface Props {
  size?: number;
  color?: string;
}

// ByteUR's logomark ("Signal Pulse"): a grounded dot with three radiating
// arcs, reusing the same radar-ping visual language as the Home screen's
// hero animation. Exact geometry recorded in docs/branding/ — keep this in
// sync with assets/images/icon.png / android-icon-*.png if it ever changes.
export function LogoMark({ size = 24, color = '#FFFFFF' }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Circle cx={50} cy={82} r={7} fill={color} />
      <Circle
        cx={50}
        cy={82}
        r={16}
        stroke={color}
        strokeWidth={8}
        strokeLinecap="round"
        strokeDasharray="50.27 50.27"
        rotation={180}
        origin="50, 82"
      />
      <Circle
        cx={50}
        cy={82}
        r={30}
        stroke={color}
        strokeWidth={8}
        strokeLinecap="round"
        strokeDasharray="94.25 94.25"
        rotation={180}
        origin="50, 82"
      />
      <Circle
        cx={50}
        cy={82}
        r={44}
        stroke={color}
        strokeWidth={8}
        strokeLinecap="round"
        strokeDasharray="138.23 138.23"
        rotation={180}
        origin="50, 82"
      />
    </Svg>
  );
}
