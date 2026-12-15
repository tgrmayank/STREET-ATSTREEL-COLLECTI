import React, { useRef, useState, useEffect } from 'react';
import { View, Animated, Easing } from 'react-native';
import Cam from './Cam';
import { Btn, C } from './ui';
import { toast } from './store';

/* Camera card with Start button, a sweeping scan line, and 2s duplicate protection. */
export function CamBox({ onCode, autoStart, onStart }) {
  const [on, setOn] = useState(!!autoStart);
  const last = useRef({ c: '', t: 0 });
  const sweep = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return undefined;
    const a = Animated.loop(Animated.sequence([Animated.timing(sweep, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: false }), Animated.timing(sweep, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: false })]));
    a.start();
    return () => a.stop();
  }, [on]);
  const handle = (c) => {
    const now = Date.now();
    if (c === last.current.c && now - last.current.t < 2000) return;
    last.current = { c, t: now };
    onCode(c);
  };
  if (!on) return <Btn t="Start camera" icon="camera" onPress={() => { onStart && onStart(); setOn(true); }} />;
  return (
    <View style={{ position: 'relative' }}>
      <Cam onCode={handle} onFail={(e) => { setOn(false); toast('Camera did not start: ' + ((e && e.message) || 'allow camera access')); }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: '8%', right: '8%', height: 3, borderRadius: 3, backgroundColor: C.or, top: sweep.interpolate({ inputRange: [0, 1], outputRange: ['12%', '86%'] }) }} />
    </View>
  );
}
