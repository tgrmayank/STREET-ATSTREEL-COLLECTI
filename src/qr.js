import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import qrcode from 'qrcode-generator';

export function QR({ text, size = 236 }) {
  const { d, n } = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(String(text));
    q.make();
    const n = q.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { d, n };
  }, [text]);
  return (
    <View style={{ backgroundColor: '#fff', padding: 12, borderRadius: 6, borderWidth: 1.5, borderColor: '#ddd7cc', alignSelf: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${n} ${n}`}>
        <Rect width={n} height={n} fill="#fff" />
        <Path d={d} fill="#000" shapeRendering="crispEdges" />
      </Svg>
    </View>
  );
}
