import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Image, ScrollView, Platform, ActivityIndicator } from 'react-native';
import { Icon } from './icons';
import { QR } from './qr';
import { CamBox } from './CamBox';
import { BLE, printImages } from './printing';
import { renderBill } from './receipt';
import * as files from './files';
import { pickImage } from './imagePick';
import { logoSrc } from './assets';
import { pwa } from './pwa';
import { L, startHost, stopHost, connectRemote, endRemote, sendRemote, parseLink, linkUrl } from './linkApi';
import { C, T, H2, Row, Card, Btn, Chip, Field, Inp, Sheet, Shell, Switch, ask } from './ui';
import {
  S, DEF, METHOD, sess, nav, go, home, setView, toast, getDB, mutate, replaceDB, openModal, closeModal, notify,
} from './store';
import { sfx } from './sound';
import { ymd, rand } from './util';

/* ============ privacy ============ */
export function openPrivacy() { openModal(<Privacy />); }
function Privacy() {
  const Hd = ({ children }) => <T b style={{ fontSize: 15, marginTop: 14, marginBottom: 4 }}>{children}</T>;
  const P = ({ children }) => <T style={{ marginBottom: 8 }}>{children}</T>;
  return (
    <Sheet title="Privacy policy">
      <P>This app is used by {S().name} to make bills and keep shop accounts.</P>
      <Hd>What is stored</Hd>
      <P>Products, bills, payments, shop settings, and the customer name and mobile number if you enter them.</P>
      <Hd>Where it is stored</Hd>
      <P>On this device only (in the app storage or in this browser). The app has no database or server of its own, and works fully offline.</P>
      <Hd>When data leaves this device</Hd>
      <P>When you share a bill, send it on WhatsApp, print it, or save a backup file. If you use the phone scanner link, barcodes and product names and prices travel between your two devices. The PeerJS service helps them connect and can see their network address.</P>
      <Hd>Deleting data</Hd>
      <P>Clearing the app data (or this browser's site data) removes everything. Customers can ask the shop to correct their details.</P>
      <Hd>Contact</Hd>
      <P>{S().name}, {S().address}. Phone: {S().phone}</P>
    </Sheet>
  );
}

/* ============ phone scanner (remote) ============ */
export function Scanner({ params }) {
  const code = params.code || '';
  const [camOn, setCamOn] = useState(false);
  const [v, setV] = useState('');
  useEffect(() => {
    if (code) { L.onRemoteOpen = () => setCamOn(true); connectRemote(code); }
    return () => { L.onRemoteOpen = null; endRemote(); };
  }, [code]);
  const onBack = () => {
    endRemote();
    if (Platform.OS === 'web') try { history.replaceState({}, '', location.pathname + location.search); } catch (e) {}
    if (nav.authed) home(); else setView('login');
  };
  const got = (x) => {
    if (code) return sendRemote(x);
    const c = parseLink(x);
    if (c) go('scanner', { code: c }, true); else toast('That is not a link QR');
  };
  const submit = () => { const t = v.trim(); if (t) { got(t); if (code) setV(''); } };
  return (
    <Shell title="Phone Scanner" onBack={onBack}>
      <Card>
        <T b style={{ marginBottom: 10 }}>{code ? (L.rState || 'Connecting...') : 'Scan the link QR shown in Settings on the main device'}</T>
        {camOn || !code ? <CamBox key={String(camOn)} autoStart={camOn} onCode={got} /> : <Btn t="Start camera" icon="camera" onPress={() => setCamOn(true)} />}
        <Row style={{ marginTop: 10 }}>
          <Inp value={v} onChangeText={setV} placeholder={code ? 'Type a barcode' : 'Or type the 12 letter link code'} onSubmitEditing={submit} style={{ flex: 1 }} autoCapitalize="none" />
          <Btn t={code ? 'Send' : 'Link'} sm onPress={submit} />
        </Row>
      </Card>
      <Card>
        {L.log.length ? L.log.map((l, i) => (
          <Row key={i} style={{ paddingVertical: 8 }}>
            <Icon name={l.ok ? 'circle-check' : 'triangle-alert'} size={20} color={l.ok ? C.ok : C.bad} />
            <T style={{ flex: 1, color: l.ok ? C.ok : C.bad }}>{l.msg}</T>
          </Row>
        )) : <T mut>Results appear here.</T>}
      </Card>
    </Shell>
  );
}

/* ============ printer picker (Android) ============ */
function PrinterPicker({ kind }) {
  const [list, setList] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  useEffect(() => {
    let stop = null, dead = false;
    BLE.scan((d) => setList((l) => (l.some((x) => x.id === d.id) ? l : [...l, d])), (e) => setErr(e.message || 'Scan failed'))
      .then((s) => { if (dead) s(); else stop = s; })
      .catch((e) => setErr(e.message));
    return () => { dead = true; stop && stop(); };
  }, []);
  const pick = async (d) => {
    setBusy(d.id);
    try { const n = await BLE.connect(kind, d.id, d.name || 'Printer'); toast('Connected: ' + n); closeModal(); notify(); }
    catch (e) { toast('Could not connect: ' + (e.message || 'try again')); setBusy(''); }
  };
  const sorted = [...list].sort((a, b) => (b.name ? 1 : 0) - (a.name ? 1 : 0));
  return (
    <Sheet title="Choose printer">
      <Row style={{ marginBottom: 10 }}><ActivityIndicator color={C.or} /><T mut style={{ flex: 1 }}>Switch the printer on and keep it close. Tap it below.</T></Row>
      {err ? <T bad style={{ marginBottom: 8 }}>{err}</T> : null}
      {sorted.map((d) => (
        <Pressable key={d.id} onPress={() => pick(d)} disabled={!!busy} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}>
          <Icon name="bluetooth" size={20} color={C.navy} />
          <View style={{ flex: 1 }}><T b>{d.name || 'Unnamed device'}</T><T mut numberOfLines={1}>{d.id}</T></View>
          {busy === d.id ? <ActivityIndicator color={C.or} /> : null}
        </Pressable>
      ))}
      {!sorted.length && !err ? <T mut>Searching...</T> : null}
    </Sheet>
  );
}

/* ============ settings ============ */
function SwRow({ title, desc, on, onPress }) {
  return (
    <Row style={{ paddingVertical: 10, borderBottomWidth: 0 }}>
      <View style={{ flex: 1 }}><T b>{title}</T><T mut>{desc}</T></View>
      <Switch on={on} onPress={onPress} />
    </Row>
  );
}

export function Settings() {
  const s = S();
  const [upi, setUpi] = useState(s.upi);
  const [shop, setShop] = useState({ name: s.name, address: s.address, phone: s.phone, footer: s.footer });
  const [op, setOp] = useState('');
  const [np, setNp] = useState('');
  const [, bump] = useState(0);
  const set = (k, v) => mutate((db) => { db.settings[k] = v; });
  const connect = async (kind) => {
    if (BLE.needsPicker) { openModal(<PrinterPicker kind={kind} />); return; }
    try { const n = await BLE.connect(kind); toast('Connected: ' + n); notify(); }
    catch (e) { if (e.name !== 'NotFoundError') toast('Could not connect: ' + e.message); }
  };
  const test = async () => {
    try {
      const im = await renderBill({ no: 'TEST', at: Date.now(), method: 'cash', total: 100, items: [{ name: 'Test item', price: 100, qty: 1 }] }, +s.paper);
      await printImages('bill', [im]);
    } catch (e) { toast('Print failed: ' + e.message); }
  };
  const saveUpi = () => {
    const v = upi.trim();
    if (v && !/^[\w.\-]{2,}@[a-z][a-z0-9.\-]+$/i.test(v)) return toast('That does not look like a UPI ID');
    set('upi', v); toast('UPI ID saved');
  };
  const saveShop = () => {
    mutate((db) => { const t = db.settings; t.name = shop.name.trim() || t.name; t.address = shop.address.trim(); t.phone = shop.phone.trim(); t.footer = shop.footer.trim(); });
    toast('Shop details saved');
  };
  const logo = async () => {
    try { const d = await pickImage('library', 480, true); if (d) set('logo', d); } catch (e) { toast('That image could not be opened'); }
  };
  const changePw = () => {
    if (op !== s.password) return toast('Current password is wrong');
    if (np.length < 6) return toast('Use at least 6 characters');
    set('password', np); setOp(''); setNp(''); toast('Password changed');
  };
  const backup = async () => {
    try { await files.saveText('a1-backup-' + ymd(Date.now()) + '.json', JSON.stringify(getDB()), 'application/json'); toast('Backup ready'); }
    catch (e) { toast('Could not save backup: ' + e.message); }
  };
  const restore = async () => {
    try {
      const txt = await files.pickJsonText();
      if (txt == null) return;
      const d = JSON.parse(txt);
      if (!['products', 'customers', 'bills', 'payments'].every((k) => Array.isArray(d[k])) || !d.settings) throw new Error('bad');
      const okId = (v) => v === '' || v === undefined || /^[a-z0-9]+$/i.test(v);
      const okImg = (v) => !v || /^data:image\/[a-z+]+;base64,[a-z0-9+/=]+$/i.test(v);
      if (![...d.products, ...d.customers, ...d.bills].every((o) => okId(o.id)) ||
        !d.products.every((p) => okImg(p.img) && [p.price, p.cost, p.stock].every(Number.isFinite)) ||
        !okImg(d.settings.logo) || !d.bills.every((b) => METHOD[b.method] && /^[\w-]+$/.test(b.no))) throw new Error('bad');
      ask('Replace all data on this device with this backup?', async () => {
        sess.cart = [];
        await replaceDB(d);
        toast('Backup restored'); home();
      });
    } catch (e) { toast('This is not a valid backup file'); }
  };
  const PM = [['ble', 'Bluetooth (BLE)'], ['rawbt', 'RawBT app'], ['system', 'Print window']];
  const pmDesc = { ble: 'BLE thermal printer, direct from the app', rawbt: 'Classic Bluetooth printer through the RawBT app (Android)', system: 'Normal print window / PDF' };
  return (
    <Shell title="Settings" nav>
      <Card>
        <H2 icon="scan-barcode">Billing</H2>
        <SwRow title="Barcode scan billing" desc={s.scan ? 'On: New Bill opens the scanner' : 'Off: New Bill shows items with images'} on={s.scan} onPress={() => set('scan', !s.scan)} />
      </Card>
      <Card>
        <SwRow title="App sounds" desc="Cart, scan, payment and button sounds" on={s.sound !== false} onPress={() => { set('sound', s.sound === false); sfx('success'); }} />
      </Card>
      <Card>
        <H2 icon="qr-code">Online payment</H2>
        <Field label="Your UPI ID" value={upi} onChangeText={setUpi} placeholder="name@bank" autoCapitalize="none" />
        <Btn t="Save UPI ID" onPress={saveUpi} />
      </Card>
      <Card>
        <H2 icon="printer">Printers</H2>
        <T mut style={{ marginBottom: 4 }}>Print using</T>
        <Row style={{ flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>{PM.map(([k, l]) => <Chip key={k} t={l} on={s.printMode === k} onPress={() => set('printMode', k)} />)}</Row>
        <T mut style={{ marginBottom: 10 }}>{pmDesc[s.printMode]}</T>
        <T mut style={{ marginBottom: 4 }}>Paper width</T>
        <Row style={{ gap: 8, marginBottom: 10 }}>
          <Chip t="58 mm" on={+s.paper === 384} onPress={() => set('paper', 384)} />
          <Chip t="80 mm" on={+s.paper === 576} onPress={() => set('paper', 576)} />
        </Row>
        {[['bill', 'Billing machine'], ['label', 'Barcode machine']].map(([k, l]) => (
          <Row key={k} style={{ paddingVertical: 8 }}>
            <Icon name="bluetooth" size={20} color={C.navy} />
            <View style={{ flex: 1 }}><T b>{l}</T><T mut>{BLE.name(k) || 'Not connected'}</T></View>
            <Btn t={BLE.name(k) ? 'Change' : 'Connect'} v="line" sm onPress={() => connect(k)} />
          </Row>
        ))}
        <SwRow title="Print bill automatically" desc="When the billing machine is connected" on={s.autoPrint} onPress={() => set('autoPrint', !s.autoPrint)} />
        <Btn t="Print a test bill" v="line" onPress={test} />
      </Card>
      <Card>
        <H2 icon="smartphone">Phone scanner link</H2>
        <SwRow title="Scan with another phone" desc="Needs internet on both devices" on={s.linkOn} onPress={() => { const on = !s.linkOn; set('linkOn', on); if (on) startHost(); else stopHost(); }} />
        {s.linkOn && s.linkCode ? (
          <View style={{ alignItems: 'center', marginTop: 10 }}>
            <QR text={linkUrl()} size={200} />
            <T b style={{ marginTop: 8, letterSpacing: 2 }}>{s.linkCode}</T>
            <T b>{L.hostState}</T>
            <T mut style={{ textAlign: 'center' }}>On the other phone open this app, tap "QR login" on the first page and scan this. Anyone with this QR can add items to your bill, so keep it private.</T>
            <Btn t="New QR" icon="refresh-cw" v="line" sm onPress={() => { stopHost(); mutate((db) => { db.settings.linkCode = rand(12); }); startHost(); }} style={{ marginTop: 8 }} />
          </View>
        ) : null}
      </Card>
      <Card>
        <H2 icon="store">Shop details on bill</H2>
        <Field label="Shop name" value={shop.name} onChangeText={(v) => setShop({ ...shop, name: v })} />
        <Field label="Address" value={shop.address} onChangeText={(v) => setShop({ ...shop, address: v })} />
        <Field label="Phone numbers" value={shop.phone} onChangeText={(v) => setShop({ ...shop, phone: v })} />
        <Field label="Bill footer" value={shop.footer} onChangeText={(v) => setShop({ ...shop, footer: v })} />
        <Row style={{ marginBottom: 10 }}>
          <Image source={logoSrc()} resizeMode="contain" style={{ height: 64, width: 66 }} />
          <Btn t="Change logo" icon="image" v="line" sm onPress={logo} />
        </Row>
        <Btn t="Save shop details" onPress={saveShop} />
      </Card>
      <Card>
        <H2 icon="lock">Change password</H2>
        <Field label="Current password" value={op} onChangeText={setOp} secureTextEntry autoCapitalize="none" />
        <Field label="New password" value={np} onChangeText={setNp} secureTextEntry autoCapitalize="none" />
        <Btn t="Change password" onPress={changePw} />
      </Card>
      <Card>
        <H2 icon="database">Backup</H2>
        <T mut style={{ marginBottom: 10 }}>All data stays only on this device. Clearing app / browser data deletes it, so save a backup often.</T>
        <Row>
          <Btn t="Save backup" icon="download" onPress={backup} style={{ flex: 1 }} />
          <Btn t="Restore" icon="upload" v="line" onPress={restore} style={{ flex: 1 }} />
        </Row>
      </Card>
      {Platform.OS === 'web' && pwa.evt ? (
        <Card>
          <H2 icon="download">Install app</H2>
          <T mut style={{ marginBottom: 10 }}>Install on this PC or phone. It then opens like a normal app and works fully offline.</T>
          <Btn t="Install A1 Billing" icon="smartphone" v="or" onPress={async () => { try { pwa.evt.prompt(); await pwa.evt.userChoice; } catch (e) {} pwa.evt = null; bump((x) => x + 1); }} />
        </Card>
      ) : null}
      <Pressable onPress={openPrivacy} style={{ alignSelf: 'center', padding: 8 }}><T style={{ color: C.navy, textDecorationLine: 'underline', fontSize: 13 }}>Privacy policy</T></Pressable>
    </Shell>
  );
}
