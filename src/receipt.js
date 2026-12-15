import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Image } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';
import { S, getDB, METHOD, balance } from './store';
import { LOGO, logoSrc } from './assets';
import { money, dt, bytesToB64 } from './util';
import { code128 } from './code128';

/* ===== offscreen host: renders a React tree and captures it as a PNG ===== */
let host = null;
let chain = Promise.resolve();
let jobSeq = 0;

export function renderToImage(makeEl, W) {
  const p = chain.then(() => new Promise((resolve, reject) => {
    if (!host) return reject(new Error('Receipt renderer is not ready'));
    host.show({ id: ++jobSeq, makeEl, W, resolve, reject });
  }));
  chain = p.catch(() => {});
  return p;
}

function pngSize(b64) {
  // IHDR width/height live at bytes 16..23
  const head = b64.slice(0, 44);
  const s = atobSafe(head);
  const w = (s.charCodeAt(16) << 24) | (s.charCodeAt(17) << 16) | (s.charCodeAt(18) << 8) | s.charCodeAt(19);
  const h = (s.charCodeAt(20) << 24) | (s.charCodeAt(21) << 16) | (s.charCodeAt(22) << 8) | s.charCodeAt(23);
  return { w, h };
}
function atobSafe(b) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < b.length; i += 4) {
    const n = [0, 1, 2, 3].map((k) => A.indexOf(b[i + k]));
    out += String.fromCharCode((n[0] << 2) | (n[1] >> 4));
    if (n[2] >= 0) out += String.fromCharCode(((n[1] & 15) << 4) | (n[2] >> 2));
    if (n[3] >= 0) out += String.fromCharCode(((n[2] & 3) << 6) | n[3]);
  }
  return out;
}

export function ReceiptHost() {
  const [job, setJob] = useState(null);
  const ref = useRef(null);
  const busy = useRef(false);
  useEffect(() => { host = { show: setJob }; return () => { host = null; }; }, []);
  // safety net: never leave the queue stuck if a render does not finish
  useEffect(() => {
    if (!job) return undefined;
    const t = setTimeout(() => { if (!busy.current) { job.reject(new Error('Bill preview timed out')); setJob(null); } }, 10000);
    return () => clearTimeout(t);
  }, [job && job.id]);

  const onReady = (h) => {
    if (busy.current || !job) return;
    busy.current = true;
    const cur = job;
    setTimeout(async () => {
      try {
        const base64 = await captureRef(ref.current, { format: 'png', result: 'base64', quality: 1, width: cur.W, height: Math.ceil(h) });
        const { w, h: ph } = pngSize(base64);
        cur.resolve({ base64, uri: 'data:image/png;base64,' + base64, w, h: ph, W: cur.W });
      } catch (e) { cur.reject(e); }
      busy.current = false;
      setJob(null);
    }, 120);
  };

  if (!job) return null;
  return (
    <View key={job.id} pointerEvents="none" style={{ position: 'absolute', left: -20000, top: 0, width: job.W }}>
      <View ref={ref} collapsable={false} style={{ width: job.W, backgroundColor: '#fff' }}>
        {job.makeEl(onReady)}
      </View>
    </View>
  );
}

/* ===== helpers ===== */
function useLogoDims(src, isDefault) {
  const [d, setD] = useState(isDefault ? { w: 480, h: 460 } : null);
  useEffect(() => {
    if (isDefault) return;
    let live = true;
    Image.getSize(src.uri, (w, h) => live && setD({ w, h }), () => live && setD({ w: 0, h: 0 }));
    return () => { live = false; };
  }, [src && src.uri]);
  return d;
}

/* ===== bill receipt (same layout as the HTML canvas) ===== */
export function ReceiptView({ bill: b, W = 384, onReady }) {
  const k = W / 384, P = 8 * k;
  const set = S();
  const src = logoSrc();
  const isDefault = src === LOGO;
  const dims = useLogoDims(src, isDefault);
  const [logoOk, setLogoOk] = useState(false);
  const [h, setH] = useState(0);
  const fired = useRef(false);
  const ready = h > 0 && dims && (dims.w === 0 || logoOk);
  useEffect(() => {
    if (ready && !fired.current) { fired.current = true; onReady && onReady(h); }
  }, [ready, h]);

  const tx = (s, w = '500') => ({ fontSize: s * k, fontWeight: w, color: '#000', lineHeight: (s + 5) * k });
  const Center = ({ t, s, w }) => <Text allowFontScaling={false} style={[tx(s, w), { textAlign: 'center', paddingHorizontal: P }]}>{t}</Text>;
  const Pair = ({ a, r = '', s = 18, w = '500' }) => (
    <View style={{ flexDirection: 'row', paddingHorizontal: P }}>
      <Text allowFontScaling={false} style={[tx(s, w), { flex: 1, lineHeight: (s + 6) * k }]}>{a}</Text>
      {r !== '' ? <Text allowFontScaling={false} style={[tx(s, w), { flexShrink: 0, marginLeft: 6 * k, lineHeight: (s + 6) * k }]}>{r}</Text> : null}
    </View>
  );
  const Rule = () => (
    <View style={{ marginTop: 4 * k, marginBottom: 10 * k, marginHorizontal: P, height: 2 * k }}>
      <Svg width={W - 2 * P} height={2 * k}>
        <Line x1="0" y1={k} x2={W} y2={k} stroke="#000" strokeWidth={2 * k} strokeDasharray={`${6 * k} ${4 * k}`} />
      </Svg>
    </View>
  );
  const cu = getDB().customers.find((c) => c.id === b.custId);
  let logo = null;
  if (dims && dims.w > 0) {
    const s = Math.min((170 * k) / dims.w, (160 * k) / dims.h);
    logo = <Image source={src} onLoad={() => setLogoOk(true)} onError={() => setLogoOk(true)} style={{ width: dims.w * s, height: dims.h * s, alignSelf: 'center', marginBottom: 8 * k }} />;
  }
  return (
    <View onLayout={(e) => setH(e.nativeEvent.layout.height)} style={{ width: W, backgroundColor: '#fff', paddingTop: 10 * k, paddingBottom: 16 * k }}>
      {logo}
      <Center t={set.name} s={24} w="800" />
      <Center t={set.address} s={17} />
      <Center t={'Ph: ' + set.phone} s={17} />
      <Rule />
      <Pair a={'Bill No: ' + b.no} />
      <Pair a={dt(b.at)} />
      {b.cname ? <Pair a={'Customer: ' + b.cname} /> : null}
      {b.cphone ? <Pair a={'Mobile: ' + b.cphone} /> : null}
      <Rule />
      <Pair a="Item" r="Amount" s={18} w="800" />
      {b.items.map((i, n) => (
        <View key={n}>
          <Pair a={i.name} r={money(i.price * i.qty)} s={19} w="700" />
          <Pair a={`${i.qty} × ${money(i.price)}${i.category ? '  (' + i.category + ')' : ''}`} s={16} />
        </View>
      ))}
      <Rule />
      <Pair a="Total items" r={String(b.items.reduce((s, i) => s + i.qty, 0))} />
      <Pair a="TOTAL" r={money(b.total)} s={27} w="800" />
      <Pair a="Payment" r={METHOD[b.method]} />
      {b.method === 'credit' && cu ? <Pair a="Total due now" r={money(balance(cu))} s={19} w="800" /> : null}
      {b.void ? <View style={{ marginTop: 6 * k }}><Center t="CANCELLED BILL" s={24} w="800" /></View> : null}
      <Rule />
      <Center t={set.footer} s={18} w="600" />
    </View>
  );
}

/* ===== barcode label ===== */
export function BarcodeBars({ code, height = 90, maxW = 376 }) {
  const bars = code128(code);
  const units = bars.reduce((a, b) => a + b, 0);
  const quiet = 10;
  const total = units + quiet * 2;
  const mw = Math.min(2, maxW / total);
  let x = quiet;
  const rects = [];
  bars.forEach((w, i) => { if (i % 2 === 0) rects.push(<Rect key={i} x={x} y={0} width={w} height={height} fill="#000" />); x += w; });
  return (
    <Svg width={total * mw} height={height} viewBox={`0 0 ${total} ${height}`}>
      {rects}
    </Svg>
  );
}

export function LabelView({ p, onReady }) {
  const fired = useRef(false);
  useEffect(() => { if (!fired.current) { fired.current = true; setTimeout(() => onReady && onReady(230), 30); } }, []);
  return (
    <View style={{ width: 384, height: 230, backgroundColor: '#fff', alignItems: 'center', paddingTop: 6 }}>
      <Text allowFontScaling={false} numberOfLines={1} style={{ fontSize: 20, fontWeight: '700', color: '#000', maxWidth: 370 }}>{S().name}</Text>
      <Text allowFontScaling={false} numberOfLines={1} style={{ fontSize: 20, fontWeight: '500', color: '#000', maxWidth: 370, marginTop: 2 }}>{p.name}</Text>
      <View style={{ marginTop: 6 }}><BarcodeBars code={p.barcode} /></View>
      <Text allowFontScaling={false} style={{ fontSize: 18, color: '#000', marginTop: 2 }}>{p.barcode}</Text>
      <Text allowFontScaling={false} style={{ fontSize: 28, fontWeight: '800', color: '#000' }}>{money(p.price)}</Text>
    </View>
  );
}

/* ===== convenience wrappers ===== */
export const renderBill = (bill, W = 384) =>
  renderToImage((onReady) => <ReceiptView bill={bill} W={W} onReady={onReady} />, W);
export const renderLabel = (p) =>
  renderToImage((onReady) => <LabelView p={p} onReady={onReady} />, 384);
