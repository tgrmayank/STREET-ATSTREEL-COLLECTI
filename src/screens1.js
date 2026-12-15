import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, Image, Pressable, Animated, Easing, TextInput, ScrollView, useWindowDimensions, Platform, StyleSheet,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './icons';
import { QR } from './qr';
import { CamBox } from './CamBox';
import { ReceiptImg, BillButtons, autoPrint } from './bill';
import { logoSrc } from './assets';
import {
  C, T, H2, Row, Card, Btn, IconBtn, Chips, Inp, Field, Empty, Thumb, Shell, Count, Confetti, useCols, Hr, Fade,
} from './ui';
import {
  S, METHOD, sess, nav, go, back, home, setView, notify, toast, getDB, prod, cats, cartTotal, cartCount, inCart, cleanCart,
  addToCart, decFromCart, scanAdd, commitBill, upiLink, startBill, newBillAfterDone, balance, totalDue, liveBills, sum, bk, mutate,
} from './store';
import { sfx } from './sound';
import { money, ymd } from './util';
import { startHost } from './linkApi';
import { openPrivacy } from './screens3';

/* ============ login / intro / loading ============ */
export function Intro({ onDone }) {
  const { width } = useWindowDimensions();
  const own = !!S().logo;
  const src = logoSrc();
  const w = Math.min(300, width * 0.78), h = (w * 460) / 480;
  const roll = useRef(new Animated.Value(0)).current;
  const w1 = useRef(new Animated.Value(0)).current;
  const w2 = useRef(new Animated.Value(0)).current;
  const road = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (own) Animated.timing(fade, { toValue: 1, duration: 800, useNativeDriver: true }).start();
    else {
      Animated.timing(roll, { toValue: 1, duration: 1150, delay: 100, easing: Easing.bezier(0.25, 0.8, 0.35, 1), useNativeDriver: true }).start();
      Animated.timing(w1, { toValue: 1, duration: 550, delay: 1000, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
      Animated.timing(w2, { toValue: 1, duration: 550, delay: 1250, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
      Animated.timing(road, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    }
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, []);
  const layer = (top, bottom, anim) => (
    <Animated.View style={{ position: 'absolute', left: 0, top: top * h, height: (bottom - top) * h, width: anim ? anim.interpolate({ inputRange: [0, 1], outputRange: [0, w] }) : w, overflow: 'hidden' }}>
      <Image source={src} style={{ position: 'absolute', left: 0, top: -top * h, width: w, height: h }} />
    </Animated.View>
  );
  return (
    <Pressable onPress={onDone} style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      {own ? (
        <Animated.Image source={src} resizeMode="contain" style={{ width: w, height: h, opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }] }} />
      ) : (
        <View style={{ width: w, height: h }}>
          <Animated.View style={{
            position: 'absolute', left: 0, top: 0, width: w, height: h,
            transform: [
              { translateX: roll.interpolate({ inputRange: [0, 0.68, 0.8, 1], outputRange: [-width * 1.1, 12, 0, 0] }) },
              { rotate: roll.interpolate({ inputRange: [0, 0.68, 0.8, 0.91, 1], outputRange: ['-9deg', '0deg', '7deg', '-2deg', '0deg'] }) },
            ],
          }}>{layer(0, 0.65)}</Animated.View>
          {layer(0.65, 0.805, w1)}
          {layer(0.805, 0.93, w2)}
          <Animated.View style={{
            position: 'absolute', left: '14%', right: '14%', top: '63.6%', height: 3, backgroundColor: C.or,
            opacity: road.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1, 1, 0] }),
            transform: [{ translateX: -w * 0.36 }, { scaleX: road.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0.001, 1, 1] }) }, { translateX: w * 0.36 }],
          }} />
        </View>
      )}
    </Pressable>
  );
}

export function Login() {
  const insets = useSafeAreaInsets();
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const shake = useRef(new Animated.Value(0)).current;
  const submit = () => {
    if (pw === S().password) { nav.authed = true; setView('loading'); }
    else {
      setErr('Wrong password. Try again.');
      shake.setValue(0);
      Animated.sequence([-8, 8, -8, 8, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 80, useNativeDriver: true }))).start();
    }
  };
  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: C.bg }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, paddingTop: 24 + insets.top, gap: 14 }}>
      <Image source={logoSrc()} resizeMode="contain" style={{ width: 220, maxWidth: '70%', height: 210 }} />
      <Animated.View style={{ width: '100%', maxWidth: 340, transform: [{ translateX: shake }] }}>
        <View style={{ marginBottom: 12, justifyContent: 'center' }}>
          <Inp value={pw} onChangeText={setPw} secureTextEntry={!show} placeholder="Enter password" onSubmitEditing={submit} style={{ paddingRight: 48 }} autoCapitalize="none" />
          <Pressable onPress={() => setShow(!show)} style={{ position: 'absolute', right: 8, padding: 6 }}><Icon name="eye" size={22} color={C.mut} /></Pressable>
        </View>
        <Btn t="Unlock" icon="lock" v="or" onPress={submit} />
        <T bad style={{ marginTop: 8, minHeight: 20 }}>{err}</T>
      </Animated.View>
      <View style={{ width: '100%', maxWidth: 340 }}>
        <Btn t="QR login: use as phone scanner" icon="qr-code" v="line" onPress={() => setView('scanner', {})} />
        <Pressable onPress={() => openPrivacy()} style={{ marginTop: 10, alignSelf: 'center' }}>
          <T style={{ color: C.navy, textDecorationLine: 'underline', fontSize: 13 }}>Privacy policy</T>
        </Pressable>
      </View>
    </ScrollView>
  );
}

export function Loading() {
  const [msg, setMsg] = useState('Opening your shop...');
  const p = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    sfx('start');
    Animated.timing(p, { toValue: 1, duration: 2000, easing: Easing.linear, useNativeDriver: false }).start();
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();
    const a = setTimeout(() => setMsg('Getting your dashboard ready...'), 1000);
    const b = setTimeout(() => { home(); if (S().linkOn) startHost(); }, 2100);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 }}>
      <Animated.Image source={logoSrc()} resizeMode="contain" style={{ width: 190, height: 182, opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }} />
      <View style={{ width: 220, height: 8, borderRadius: 6, backgroundColor: C.line, overflow: 'hidden' }}>
        <Animated.View style={{ height: '100%', backgroundColor: C.or, width: p.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
      </View>
      <T mut>{msg}</T>
    </View>
  );
}

/* ============ cart rows ============ */
export function CartRows() {
  return sess.cart.map((c) => {
    const p = prod(c.id);
    if (!p) return null;
    return (
      <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line }}>
        <Thumb p={p} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T b numberOfLines={1}>{p.name}</T>
          <T mut>{money(p.price)} × {c.qty} = <Text style={{ fontWeight: '700' }}>{money(p.price * c.qty)}</Text></T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: C.line, borderRadius: 6 }}>
          <Pressable onPress={() => decFromCart(c.id)} style={{ padding: 9 }}><Icon name={c.qty > 1 ? 'minus' : 'trash-2'} size={20} color={C.ink} /></Pressable>
          <T b style={{ minWidth: 30, textAlign: 'center' }}>{c.qty}</T>
          <Pressable onPress={() => addToCart(c.id)} style={{ padding: 9 }}><Icon name="plus" size={20} color={C.ink} /></Pressable>
        </View>
      </View>
    );
  });
}

export function SellBar({ next = 'cart' }) {
  return (
    <>
      <View style={{ flex: 1 }}>
        <T mut>{cartCount()} item(s)</T>
        <T b style={{ fontSize: 20 }}>{money(cartTotal())}</T>
      </View>
      <Btn t="Next" icon="arrow-right" iconRight v="or" disabled={!sess.cart.length} onPress={() => go(next)} style={{ minWidth: 140 }} />
    </>
  );
}

/* ============ product grid (home + new bill + pick) ============ */
function ProductCard({ p, cell }) {
  const n = inCart(p.id);
  const bump = useRef(new Animated.Value(1)).current;
  useEffect(() => { if (n) { bump.setValue(1.7); Animated.spring(bump, { toValue: 1, friction: 4, useNativeDriver: true }).start(); } }, [n]);
  return (
    <Pressable disabled={p.stock <= 0} onPress={() => addToCart(p.id)}
      style={({ pressed }) => ({ width: cell, backgroundColor: C.card, borderWidth: 1.5, borderColor: n ? C.or : C.line, borderRadius: 6, overflow: 'hidden', opacity: p.stock <= 0 ? 0.45 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <Thumb p={p} fill />
      <View style={{ padding: 8, paddingHorizontal: 10 }}>
        <T b numberOfLines={1}>{p.name}</T>
        <Row style={{ gap: 4 }}>
          <T b style={{ flex: 1 }}>{money(p.price)}</T>
          <T mut>{p.stock <= 0 ? 'Out' : p.stock + ' left'}</T>
        </Row>
      </View>
      {n ? (
        <Animated.View style={{ position: 'absolute', top: 6, right: 6, backgroundColor: C.or, borderRadius: 6, minWidth: 26, height: 26, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, transform: [{ scale: bump }] }}>
          <Text style={{ fontWeight: '800', color: '#1d1200' }}>{n}</Text>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

export function EmptyProducts() {
  return (
    <Card>
      <Empty icon="package" text="No products yet.">
        <Btn t="Add your first product" icon="plus" v="or" onPress={() => go('pform')} style={{ marginTop: 12, alignSelf: 'stretch' }} />
      </Empty>
    </Card>
  );
}

export function ProductGrid({ q, cat, setQ, setCat, onAdd }) {
  const db = getDB();
  const { cell, gap } = useCols();
  if (!db.products.length) return <EmptyProducts />;
  const ql = q.toLowerCase();
  const list = db.products.filter((p) => (cat === 'All' || p.category === cat) && (p.name + ' ' + p.barcode + ' ' + p.category).toLowerCase().includes(ql));
  return (
    <>
      <Inp value={q} onChangeText={setQ} placeholder="Search product or barcode" style={{ marginBottom: 10 }} />
      <Chips items={['All', ...cats()]} value={cat} onChange={setCat} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {list.map((p) => <ProductCard key={p.id} p={p} cell={cell} />)}
      </View>
      {!list.length ? <T mut>No matching product.</T> : null}
    </>
  );
}

function GridScreen({ title, top, home: isHome, nav: showNav, right, bar }) {
  const [, force] = useState(0);
  cleanCart();
  return (
    <Shell title={title} home={isHome} nav={showNav} right={right} bar={bar}>
      {top}
      <ProductGrid q={sess.sellQ} cat={sess.sellCat} setQ={(v) => { sess.sellQ = v; force((x) => x + 1); }} setCat={(v) => { sess.sellCat = v; force((x) => x + 1); }} />
    </Shell>
  );
}

/* ============ dashboard (the billing counter) ============ */
export function Dash() {
  cleanCart();
  const today = liveBills().filter((b) => ymd(b.at) === ymd(Date.now()));
  const Op = ({ icon, label, onPress }) => (
    <Pressable onPress={() => { sfx('tap'); onPress(); }} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 6, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <Icon name={icon} size={24} color={C.or2} />
      <T style={{ fontSize: 12, fontWeight: '600' }}>{label}</T>
    </Pressable>
  );
  const lock = () => { nav.stack = []; nav.authed = false; setView('login'); };
  const top = (
    <>
      <Pressable onPress={() => { sfx('tap'); bk.period = 'day'; bk.day = ymd(Date.now()); bk.tab = 'sales'; go('book'); }}
        style={{ backgroundColor: C.navy, borderRadius: 6, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <T style={{ color: '#fff', fontSize: 13 }}>Today <Text style={{ fontWeight: '800', fontSize: 15 }}>{money(sum(today, (b) => b.total))}</Text></T>
        <T style={{ color: '#b9cbe4', fontSize: 13 }}>{today.length} bill(s)</T>
        <T style={{ color: '#fff', fontSize: 13 }}>Udhaar <Text style={{ fontWeight: '800', fontSize: 15 }}>{money(totalDue())}</Text></T>
      </Pressable>
      <Row style={{ marginBottom: 12 }}>
        <Op icon="plus" label="Add item" onPress={() => go('pform')} />
        <Op icon="scan-barcode" label="Scan" onPress={() => { sess.draft.cam = true; go('sell', { scan: true }); }} />
        <Op icon="wallet" label="Udhaar" onPress={() => { bk.tab = 'customers'; go('book'); }} />
        <Op icon="receipt" label="Bills" onPress={() => { bk.tab = 'sales'; go('book'); }} />
      </Row>
    </>
  );
  return (
    <GridScreen title={S().name} home nav top={top} right={<IconBtn name="log-out" onPress={lock} label="Lock" />}
      bar={sess.cart.length ? <SellBar /> : null} />
  );
}

/* ============ new bill: grid or scanner ============ */
export function Sell({ params }) {
  cleanCart();
  if (S().scan || params.scan) return <ScanBill />;
  return <GridScreen title="New Bill" bar={<SellBar />} />;
}
export function Pick() {
  cleanCart();
  return <GridScreen title="Choose Items" bar={<SellBar />} />;
}
function ScanBill() {
  const [code, setCode] = useState('');
  const add = () => { const v = code.trim(); if (v) { scanAdd(v); setCode(''); } };
  return (
    <Shell title="Scan Barcode" bar={<SellBar />}>
      <Card>
        <CamBox autoStart={!!sess.draft.cam} onStart={() => { sess.draft.cam = true; }} onCode={(c) => scanAdd(c)} />
        <Row style={{ marginTop: 10 }}>
          <Inp value={code} onChangeText={setCode} placeholder="Type or scan barcode" onSubmitEditing={add} style={{ flex: 1 }} autoCapitalize="none" />
          <Btn t="Add" sm onPress={add} />
        </Row>
        <T mut style={{ marginTop: 8 }}>USB or Bluetooth barcode scanners also work on this screen (PC / web).</T>
      </Card>
      {sess.cart.length ? (
        <Card><H2 icon="shopping-cart">Scanned products</H2><CartRows /></Card>
      ) : <Empty icon="scan-barcode" text="Scan a product to show it here." />}
      <Btn t="Pick from list instead" icon="layout-grid" v="line" onPress={() => go('pick')} />
    </Shell>
  );
}

/* ============ cart ============ */
export function Cart() {
  cleanCart();
  return (
    <Shell title="Check Quantity" bar={<SellBar next="checkout" />}>
      {sess.cart.length ? (
        <>
          <Card><CartRows /></Card>
          <Btn t="Add more items" icon="plus" v="line" onPress={back} />
        </>
      ) : <Empty icon="shopping-cart" text="The bill is empty." />}
    </Shell>
  );
}

/* ============ checkout ============ */
export function Checkout() {
  const [, force] = useState(0);
  const re = () => force((x) => x + 1);
  const d = sess.draft;
  const db = getDB();
  useEffect(() => { if (!sess.cart.length) home(); }, []);
  if (!sess.cart.length) return null;
  const byPhone = db.customers.find((c) => c.phone === d.phone);
  const sugg = d.cust && d.name.trim() ? db.customers.filter((c) => c.name.toLowerCase().startsWith(d.name.trim().toLowerCase()) && c.name !== d.name).slice(0, 5) : [];
  const pays = [['cash', 'banknote', 'Cash'], ['online', 'qr-code', 'Online'], ['credit', 'notebook-pen', 'Credit (Udhaar)']];
  const bad = (m) => { toast(m); if (!d.cust) { d.cust = true; re(); } };
  const pay = () => {
    d.name = d.name.trim();
    if (d.method === 'credit' && (!d.name || d.phone.length !== 10)) return bad('Udhaar needs the customer name and 10 digit number');
    if (d.cust && d.phone && d.phone.length !== 10) return bad('Mobile number must be 10 digits');
    if (d.method === 'online') {
      if (!S().upi) { toast('Add your UPI ID in Settings first'); return go('settings'); }
      return go('upi');
    }
    go('gen');
  };
  return (
    <Shell title="Customer and Payment" bar={<Btn t={d.method === 'online' ? 'Show payment QR' : 'Generate bill'} icon="arrow-right" iconRight v="or" disabled={!d.method} onPress={pay} style={{ flex: 1 }} />}>
      <Card>
        <Pressable onPress={() => { sfx('tap'); d.cust = !d.cust; re(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="user-plus" size={22} color={C.navy} />
          <View style={{ flex: 1 }}>
            <T b>Customer details</T>
            <T mut>{d.method === 'credit' ? 'Required for udhaar' : 'Optional, tap to add'}</T>
          </View>
          <Icon name={d.cust ? 'chevron-up' : 'chevron-down'} size={20} color={C.ink} />
        </Pressable>
        {d.cust ? (
          <View style={{ marginTop: 12 }}>
            <Field label="Name" value={d.name} onChangeText={(v) => {
              d.name = v; const c = db.customers.find((x) => x.name === v); if (c) d.phone = c.phone; re();
            }} />
            {sugg.length ? (
              <Row style={{ flexWrap: 'wrap', marginTop: -4, marginBottom: 10, gap: 6 }}>
                {sugg.map((c) => (
                  <Pressable key={c.id} onPress={() => { d.name = c.name; d.phone = c.phone; re(); }} style={{ paddingVertical: 6, paddingHorizontal: 10, borderWidth: 1, borderColor: C.line, borderRadius: 6, backgroundColor: '#fff' }}>
                    <T style={{ fontSize: 13 }}>{c.name} {c.phone ? '· ' + c.phone : ''}</T>
                  </Pressable>
                ))}
              </Row>
            ) : null}
            <Field label="Mobile number" value={d.phone} keyboardType="number-pad" maxLength={10} onChangeText={(v) => {
              d.phone = v.replace(/\D/g, ''); const c = db.customers.find((x) => x.phone === d.phone); if (c && !d.name) d.name = c.name; re();
            }} />
            {byPhone && balance(byPhone) > 0 ? <T bad b>Old udhaar: {money(balance(byPhone))}</T> : null}
          </View>
        ) : null}
      </Card>
      <T b style={{ marginTop: 4, marginBottom: 8 }}>Payment method</T>
      <Row style={{ marginBottom: 12, alignItems: 'stretch' }}>
        {pays.map(([k, i, l]) => (
          <Pressable key={k} onPress={() => { sfx('tap'); d.method = k; if (k === 'credit') d.cust = true; re(); }}
            style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: 6, borderRadius: 6, borderWidth: 2, borderColor: d.method === k ? C.or : C.line, backgroundColor: d.method === k ? '#f6e6d2' : C.card }}>
            <Icon name={i} size={30} color={C.navy} />
            <T b style={{ textAlign: 'center' }}>{l}</T>
          </Pressable>
        ))}
      </Row>
      <Card>
        {sess.cart.map((c) => { const p = prod(c.id); return p ? (
          <Row key={c.id} style={{ marginBottom: 4 }}><T style={{ flex: 1 }}>{p.name} × {c.qty}</T><T>{money(p.price * c.qty)}</T></Row>
        ) : null; })}
        <Row style={{ borderTopWidth: 1, borderColor: C.line, borderStyle: 'dashed', marginTop: 8, paddingTop: 8 }}>
          <T b style={{ flex: 1 }}>Total</T>
          <T b style={{ fontSize: 22 }}>{money(cartTotal())}</T>
        </Row>
      </Card>
    </Shell>
  );
}

/* ============ UPI QR ============ */
export function Upi() {
  useEffect(() => { if (!sess.cart.length) home(); }, []);
  if (!sess.cart.length) return null;
  const t = cartTotal();
  return (
    <Shell title="Online Payment" bar={<Btn t="Payment received" icon="circle-check" v="ok" onPress={() => go('gen')} style={{ flex: 1 }} silent />}>
      <Card style={{ alignItems: 'center' }}>
        <T mut>Scan with any UPI app to pay</T>
        <T big style={{ marginVertical: 8 }}>{money(t)}</T>
        <QR text={upiLink(t, 'Bill ' + getDB().seq)} size={236} />
        <T b style={{ marginTop: 10 }}>{S().upi}</T>
        <T mut style={{ textAlign: 'center' }}>Check that the money reached your bank or UPI app before you tap the button.</T>
      </Card>
    </Shell>
  );
}

/* ============ generating + done ============ */
export function Gen() {
  const done = useRef(false);
  const feed = useRef(new Animated.Value(0)).current;
  const track = useRef(new Animated.Value(0)).current;
  const [bill, setBill] = useState(null);
  useEffect(() => {
    if (done.current) return undefined;
    done.current = true;
    const b = commitBill();
    if (!b) { home(); return undefined; }
    sess.toast = ''; nav.stack = [];
    setBill(b); sfx('print');
    Animated.timing(feed, { toValue: 1, duration: 3000, easing: Easing.linear, useNativeDriver: true }).start();
    Animated.timing(track, { toValue: 1, duration: 3000, easing: Easing.linear, useNativeDriver: false }).start();
    const t = setTimeout(() => { setView('done', { id: b.id }); autoPrint(b); }, 3000);
    return () => clearTimeout(t);
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 }}>
      <View style={{ width: 200, height: 210, overflow: 'hidden', paddingTop: 40 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 56, backgroundColor: C.navy, borderRadius: 6, zIndex: 2 }}>
          <View style={{ position: 'absolute', bottom: 8, left: 20, right: 20, height: 6, borderRadius: 6, backgroundColor: 'rgba(0,0,0,.65)' }} />
        </View>
        <Animated.View style={{ alignSelf: 'center', width: 150, height: 160, backgroundColor: C.card, padding: 22, paddingHorizontal: 14, transform: [{ translateY: feed.interpolate({ inputRange: [0, 1], outputRange: [-160, 0] }) }] }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <View key={i} style={{ height: 8, borderRadius: 4, backgroundColor: i === 5 ? C.or : '#d5dce7', marginBottom: 11, width: i === 5 ? '100%' : i % 2 === 0 ? '70%' : '100%' }} />
          ))}
        </Animated.View>
      </View>
      <T b style={{ fontSize: 18 }}>Generating bill {bill ? bill.no : ''}</T>
      <View style={{ width: 220, height: 8, borderRadius: 6, backgroundColor: C.line, overflow: 'hidden' }}>
        <Animated.View style={{ height: '100%', backgroundColor: C.or, width: track.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
      </View>
    </View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
function Tick() {
  const pop = useRef(new Animated.Value(0)).current;
  const dash = useRef(new Animated.Value(80)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    Animated.timing(dash, { toValue: 0, duration: 600, delay: 350, useNativeDriver: false }).start();
  }, []);
  return (
    <View style={{ width: 110, height: 110 }}>
      <Animated.View style={{ position: 'absolute', transform: [{ scale: pop }] }}>
        <Svg width={110} height={110} viewBox="0 0 100 100"><Circle cx="50" cy="50" r="46" fill={C.ok} /></Svg>
      </Animated.View>
      <View style={{ position: 'absolute' }}>
        <Svg width={110} height={110} viewBox="0 0 100 100">
          <AnimatedPath d="M29 52l14 14 29-31" stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="80" strokeDashoffset={dash} />
        </Svg>
      </View>
    </View>
  );
}

export function Done({ params }) {
  const b = getDB().bills.find((x) => x.id === params.id);
  useEffect(() => { sfx('success'); }, []);
  if (!b) { home(); return null; }
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ alignItems: 'center', padding: 24, paddingTop: 48, gap: 14 }}>
        <Tick />
        <T b style={{ fontSize: 18 }}>Bill generated successfully</T>
        <T big>{money(b.total)}</T>
        <T mut>{b.no} · {METHOD[b.method]}</T>
        <View style={{ width: '100%', maxWidth: 360, gap: 10 }}>
          <BillButtons bill={b} />
          <Btn t="Make another bill" icon="plus" v="or" onPress={newBillAfterDone} />
          <Btn t="Back to dashboard" icon="home" v="line" onPress={home} />
        </View>
        <ReceiptImg bill={b} />
      </ScrollView>
      <Confetti />
    </View>
  );
}
