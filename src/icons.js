import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { ICONS } from './iconData';

export function Icon({ name, size = 20, color = '#000', style }) {
  const ps = ICONS[name] || [];
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" style={style}>
      {ps.map((p, i) => <Path key={i} d={p[0]} fill={color} opacity={p[1] ? +p[1] : 1} />)}
    </Svg>
  );
}
