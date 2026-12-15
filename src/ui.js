import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View, Text, Pressable, TextInput, ScrollView, Image, Animated, Easing, Alert, Platform,
  useWindowDimensions, KeyboardAvoidingView, StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './icons';
import { sfx } from './sound';
import { S, sess, nav, back, tabTo, closeModal } from './store';
import { markSrc } from './assets';
import { money } from './util';

export const C = {
  navy: '#06264a', navy2: '#0b3a6b', or: '#ff8a00', or2: '#ff6a00', bg: '#f1eee8', card: '#fbf9f5',
  ink: '#12233b', mut: '#65748b', line: '#ddd7cc', ok: '#138a4b', bad: '#c92a2a', ph: '#eef1f6', phIcon: '#9aa8bd',
};

/* ---------- text ---------- */
export function T({ style, b, mut, bad, ok, big, children, ...p }) {
  return (
    <Text {...p} style={[{ color: C.ink, fontSize: 15 }, mut && { color: C.mut, fontSize: 13 }, b && { fontWeight: '700' },
      bad && { color: C.bad }, ok && { color: C.ok }, big && { fontSize: 30, fontWeight: '800' }, style]}>
      {children}
    </Text>
  );
}
export const H2 = ({ children, icon, style }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }, style]}>
    {icon ? <Icon name={icon} size={22} color={C.navy} /> : null}
    <T b style={{ fontSize: 15 }}>{children}</T>
  </View>
);

/* ---------- layout ---------- */
export const Row = ({ style, children, ...p }) => <View {...p} style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
export const Card = ({ style, children }) => (
  <View style={[{ backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 6, padding: 14, marginBottom: 12 }, style]}>{children}</View>
);
export const Hr = ({ style }) => <View style={[{ height: 1, backgroundColor: C.line }, style]} />;
export const Gap = ({ h = 10 }) => <View style={{ height: h }} />;

/* ---------- buttons ---------- */
const BV = {
  navy: { bg: C.navy, fg: '#fff' }, or: { bg: C.or, fg: '#1d1200' },
  line: { bg: C.card, fg: C.navy, bd: C.line }, bad: { bg: C.card, fg: C.bad, bd: '#f3c4c4' }, ok: { bg: C.ok, fg: '#fff' },
};
export function Btn({ t, icon, onPress, v = 'navy', sm, disabled, style, silent, iconRight }) {
  const col = BV[v];
  return (
    <Pressable
      disabled={disabled}
      onPress={() => { if (!silent) sfx('tap'); onPress && onPress(); }}
      style={({ pressed }) => [{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        paddingVertical: sm ? 8 : 13, paddingHorizontal: sm ? 12 : 16, borderRadius: 6,
        backgroundColor: col.bg, borderWidth: col.bd ? 1.5 : 0, borderColor: col.bd,
        opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.98 : 1 }],
      }, sm && { alignSelf: 'flex-start' }, style]}
    >
      {icon && !iconRight ? <Icon name={icon} size={20} color={col.fg} /> : null}
      <Text style={{ color: col.fg, fontWeight: '700', fontSize: sm ? 13 : 15 }}>{t}</Text>
      {icon && iconRight ? <Icon name={icon} size={20} color={col.fg} /> : null}
    </Pressable>
  );
}
export function IconBtn({ name, onPress, color = C.navy, size = 22, style, label }) {
  return (
    <Pressable onPress={() => { sfx('tap'); onPress && onPress(); }} accessibilityLabel={label} hitSlop={6}
      style={({ pressed }) => [{ padding: 8, borderRadius: 6, opacity: pressed ? 0.6 : 1 }, style]}>
      <Icon name={name} size={size} color={color} />
    </Pressable>
  );
}
export function Chip({ t, on, onPress }) {
  return (
    <Pressable onPress={() => { sfx('tap'); onPress(); }}
      style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 6, backgroundColor: on ? C.navy : C.card, borderWidth: 1.5, borderColor: on ? C.navy : C.line }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: on ? '#fff' : C.ink }}>{t}</Text>
    </Pressable>
  );
}
export function Chips({ items, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 10 }} contentContainerStyle={{ gap: 8, paddingBottom: 2 }} keyboardShouldPersistTaps="handled">
      {items.map((c) => <Chip key={c} t={c} on={c === value} onPress={() => onChange(c)} />)}
    </ScrollView>
  );
}
export function Switch({ on, onPress }) {
  return (
    <Pressable onPress={() => { sfx('tap'); onPress(); }} style={{ width: 52, height: 30, borderRadius: 30, backgroundColor: on ? C.ok : '#c7d0de', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: C.card, top: 3, left: on ? 25 : 3 }} />
    </Pressable>
  );
}

/* ---------- inputs ---------- */
export const Inp = React.forwardRef(function Inp({ style, ...p }, ref) {
  return (
    <TextInput ref={ref} placeholderTextColor="#9aa8bd" autoCorrect={false} {...p}
      style={[{ borderWidth: 1.5, borderColor: C.line, borderRadius: 6, backgroundColor: C.card, color: C.ink, fontSize: 16, paddingVertical: 11, paddingHorizontal: 12 }, style]} />
  );
});
export function Field({ label, style, ...p }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <T mut>{label}</T>
      <Inp {...p} style={[{ marginTop: 4 }, style]} />
    </View>
  );
}

/* ---------- misc ---------- */
export function Empty({ icon, text, children }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 30, paddingHorizontal: 10 }}>
      <Icon name={icon} size={40} color={C.mut} />
      <T mut style={{ marginTop: 8, textAlign: 'center' }}>{text}</T>
      {children}
    </View>
  );
}
export function Thumb({ p, size = 52, fill }) {
  const st = fill ? { width: '100%', aspectRatio: 1 } : { width: size, height: size, borderRadius: 6 };
  return (
    <View style={[{ backgroundColor: C.ph, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, st]}>
      {p && p.img ? <Image source={{ uri: p.img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Icon name="package" size={fill ? 34 : 24} color={C.phIcon} />}
    </View>
  );
}
export function Meter({ pct }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: Math.max(0, Math.min(100, pct)), duration: 900, delay: 250, easing: Easing.out(Easing.quad), useNativeDriver: false }).start(); }, [pct]);
  return (
    <View style={{ height: 8, backgroundColor: C.ph, borderRadius: 6, overflow: 'hidden', marginTop: 4 }}>
      <Animated.View style={{ height: '100%', backgroundColor: C.navy2, borderRadius: 6, width: a.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}

/* count-up for big numbers, same idea as the HTML */
export function Count({ value, isMoney = true, style }) {
  const [x, setX] = useState(0);
  useEffect(() => {
    const end = Math.round(value);
    if (!end) { setX(0); return undefined; }
    let raf, t0;
    const step = (t) => {
      if (!t0) t0 = t;
      const k = Math.min(1, (t - t0) / 800);
      setX(Math.round(end * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [Math.round(value)]);
  const done = Math.round(value) === x || !value;
  const v = done ? value : x;
  return <Text style={style}>{isMoney ? money(v) : String(v)}</Text>;
}

export function Fade({ children, style, delay = 0 }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: 480, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
  return (
    <Animated.View style={[{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }] }, style]}>
      {children}
    </Animated.View>
  );
}

/* ---------- confirm ---------- */
export function ask(msg, yes) {
  if (Platform.OS === 'web') { if (window.confirm(msg)) yes(); return; }
  Alert.alert('Please confirm', msg, [{ text: 'No', style: 'cancel' }, { text: 'Yes', onPress: yes }]);
}

/* ---------- screen shell ---------- */
const NAV = [['dash', 'home', 'Home'], ['products', 'package', 'Products'], ['sell', 'receipt', 'New Bill'], ['book', 'book-open', 'Accounts'], ['settings', 'settings', 'Settings']];

export function NavBar() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: C.card, borderTopWidth: 1, borderColor: C.line, flexDirection: 'row', justifyContent: 'center', paddingBottom: insets.bottom }}>
      {NAV.map(([v, i, l]) => {
        const on = nav.view === v;
        return (
          <Pressable key={v} onPress={() => { sfx('tap'); tabTo(v); }} style={{ flex: 1, maxWidth: 150, alignItems: 'center', gap: 2, paddingVertical: 9, paddingHorizontal: 4 }}>
            <Icon name={on ? i + '-fill' : i} size={22} color={on ? C.or2 : C.mut} />
            <Text style={{ fontSize: 11, color: on ? C.or2 : C.mut, fontWeight: on ? '700' : '400' }}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Shell({ title, children, home: isHome, right, bar, nav: showNav, noScroll, onBack }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: C.card, borderBottomWidth: 2, borderColor: C.or, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 10, paddingTop: insets.top + 10 }}>
        {isHome
          ? <Image source={markSrc()} style={{ height: 38, width: 62 }} resizeMode="contain" />
          : <IconBtn name="arrow-left" onPress={onBack || back} label="Back" style={{ marginLeft: -8 }} />}
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 17, fontWeight: '800', color: C.navy }}>{title}</Text>
        {right}
      </View>
      <Fade style={{ flex: 1 }}>
        {noScroll ? children : (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, paddingBottom: 24, alignItems: 'center' }}>
            <View style={{ width: '100%', maxWidth: 900 }}>{children}</View>
          </ScrollView>
        )}
      </Fade>
      {bar ? (
        <View style={{ backgroundColor: C.card, borderTopWidth: 1, borderColor: C.line, paddingTop: 10, paddingHorizontal: 14, paddingBottom: showNav ? 10 : 10 + insets.bottom }}>
          <View style={{ width: '100%', maxWidth: 872, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10 }}>{bar}</View>
        </View>
      ) : null}
      {showNav ? <NavBar /> : null}
    </View>
  );
}

/* ---------- bottom sheet ---------- */
export function Sheet({ title, children, onClose }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 700;
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[StyleSheet.absoluteFill, { zIndex: 20, justifyContent: wide ? 'center' : 'flex-end', alignItems: 'center', backgroundColor: 'rgba(0,0,0,.6)' }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose || closeModal} />
      <Animated.View style={{
        backgroundColor: C.card, width: '100%', maxWidth: 520, maxHeight: height * 0.92, padding: 18, paddingBottom: 18 + (wide ? 0 : insets.bottom),
        borderTopLeftRadius: wide ? 6 : 20, borderTopRightRadius: wide ? 6 : 6, borderRadius: wide ? 6 : undefined,
        opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }],
      }}>
        <Row style={{ marginBottom: 12 }}>
          <T b style={{ flex: 1, fontSize: 18, fontWeight: '800' }}>{title}</T>
          <IconBtn name="x" onPress={onClose || closeModal} label="Close" />
        </Row>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

/* ---------- toast ---------- */
export function Toast() {
  if (!sess.toast) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 90, alignItems: 'center', zIndex: 40 }}>
      <View style={{ backgroundColor: '#101c30', paddingVertical: 11, paddingHorizontal: 18, borderRadius: 6, maxWidth: '90%' }}>
        <Text style={{ color: '#fff', textAlign: 'center' }}>{sess.toast}</Text>
      </View>
    </View>
  );
}

/* ---------- confetti ---------- */
export function Confetti() {
  const { width, height } = useWindowDimensions();
  const prog = useRef(new Animated.Value(0)).current;
  const bits = useMemo(() => {
    const out = [];
    for (let i = 0; i < 70; i++) {
      let x = 0, y = 0, vx = (Math.random() - 0.5) * 13, vy = -Math.random() * 11 - 2, a = Math.random() * 6;
      const xs = [0], ys = [0], as = [a];
      for (let f = 1; f <= 144; f++) {
        x += vx; y += vy; vy += 0.3; vx *= 0.985; a += 0.2;
        if (f % 12 === 0) { xs.push(x); ys.push(y); as.push(a); }
      }
      out.push({ xs, ys, as, c: i % 2 ? C.navy : C.or });
    }
    return out;
  }, []);
  useEffect(() => { Animated.timing(prog, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: true }).start(); }, []);
  const inp = bits[0].xs.map((_, i) => i / (bits[0].xs.length - 1));
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 15 }]}>
      {bits.map((b, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', left: width / 2, top: height * 0.22, width: 8, height: 5, backgroundColor: b.c,
          opacity: prog.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateX: prog.interpolate({ inputRange: inp, outputRange: b.xs }) },
            { translateY: prog.interpolate({ inputRange: inp, outputRange: b.ys }) },
            { rotate: prog.interpolate({ inputRange: inp, outputRange: b.as.map((r) => r + 'rad') }) },
          ],
        }} />
      ))}
    </View>
  );
}

/* grid helper: number of columns for 140px min cards */
export function useCols(pad = 28, min = 140, gap = 10) {
  const { width } = useWindowDimensions();
  const avail = Math.min(width, 900) - pad;
  const cols = Math.max(2, Math.floor((avail + gap) / (min + gap)));
  return { cols, cell: (avail - gap * (cols - 1)) / cols, gap };
}
