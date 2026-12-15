import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, Image, ScrollView, useWindowDimensions } from 'react-native';
import { Icon } from './icons';
import { QR } from './qr';
import { CamBox } from './CamBox';
import { ReceiptImg, BillButtons, openUrl } from './bill';
import { renderLabel } from './receipt';
import { printImages, printA4Labels } from './printing';
import * as files from './files';
import { pickImage } from './imagePick';
import { setBarcodeFiller } from './linkApi';
import {
  C, T, H2, Row, Card, Btn, IconBtn, Chip, Chips, Inp, Field, Empty, Thumb, Shell, Count, Sheet, Meter, ask, useCols,
} from './ui';
import {
  S, METHOD, sess, nav, bk, go, back, home, toast, getDB, prod, byCode, cats, balance, totalDue, liveBills, billCost, profit, sum,
  mutate, openModal, closeModal, notify, upiLink,
} from './store';
import { sfx } from './sound';
import { EmptyProducts } from './screens1';
import { money, dt, ymd, r2, uid, monthShort } from './util';

/* ============ barcode label sheet ============ */
export function openBarcodeSheet(p) { openModal(<BarcodeSheet p={p} />); }
function BarcodeSheet({ p }) {
  const [img, setImg] = useState(null);
  const [n, setN] = useState(String(Math.max(1, Math.min(p.stock, 200))));
  const [err, setErr] = useState(false);
  useEffect(() => {
    renderLabel(p).then(setImg).catch(() => { setErr(true); toast('This barcode has characters that cannot be printed'); });
  }, []);
  const cnt = () => Math.max(1, Math.min(200, parseInt(n, 10) || 1));
  const doPrint = async () => { if (!img) return; try { await printImages('label', Array(cnt()).fill(img)); } catch (e) { toast('Print failed: ' + e.message); } };
  const a4 = async () => { if (!img) return; try { await printA4Labels(img, cnt()); } catch (e) { toast('Print failed: ' + e.message); } };
  const save = async () => {
    if (!img) return;
    try { const r = await files.saveImage(img.base64, p.barcode + '.png'); toast(r === 'gallery' ? 'Label saved to gallery' : 'Label image saved'); } catch (e) { toast('Could not save: ' + e.message); }
  };
  return (
    <Sheet title="Barcode labels">
      {img ? <Image source={{ uri: img.uri }} resizeMode="contain" style={{ width: '100%', maxWidth: 320, aspectRatio: img.w / img.h, alignSelf: 'center', borderWidth: 1, borderColor: C.line }} /> : <View style={{ height: 120 }} />}
      <Field label="How many labels?" value={n} onChangeText={(v) => setN(v.replace(/\D/g, ''))} keyboardType="number-pad" style={{}} />
      <Btn t="Print labels" icon="printer" v="or" disabled={!img || err} onPress={doPrint} />
      <Row style={{ marginTop: 10 }}>
        <Btn t="Print on A4" icon="file-text" v="line" onPress={a4} style={{ flex: 1 }} />
        <Btn t="Save image" icon="download" v="line" onPress={save} style={{ flex: 1 }} />
      </Row>
    </Sheet>
  );
}

/* ============ products list ============ */
export function Products() {
  const [, force] = useState(0);
  const db = getDB();
  const { cell, gap } = useCols();
  const q = sess.pq.toLowerCase();
  const list = db.products.filter((p) => (sess.pcat === 'All' || p.category === sess.pcat) && (p.name + ' ' + p.barcode + ' ' + p.category).toLowerCase().includes(q));
  return (
    <Shell title="Products" nav>
      {!db.products.length ? <EmptyProducts /> : (
        <>
          <Inp value={sess.pq} onChangeText={(v) => { sess.pq = v; force((x) => x + 1); }} placeholder="Search name, category or barcode" style={{ marginBottom: 10 }} />
          <Chips items={['All', ...cats()]} value={sess.pcat} onChange={(v) => { sess.pcat = v; force((x) => x + 1); }} />
          <Btn t="Add product" icon="plus" v="or" onPress={() => go('pform')} style={{ marginBottom: 12 }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
            {list.map((p) => (
              <View key={p.id} style={{ width: cell, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, borderRadius: 6, overflow: 'hidden' }}>
                <Pressable onPress={() => go('pform', { id: p.id })}>
                  <Thumb p={p} fill />
                  <View style={{ padding: 8, paddingHorizontal: 10 }}>
                    <T b numberOfLines={1}>{p.name}</T>
                    <T mut numberOfLines={1}>{p.category || 'No category'}</T>
                    <Row style={{ gap: 4 }}>
                      <T b style={{ flex: 1 }}>{money(p.price)}</T>
                      <T bad={p.stock <= 3} mut={p.stock > 3}>{p.stock} pcs</T>
                    </Row>
                  </View>
                </Pressable>
                <Row style={{ padding: 8, paddingTop: 0, gap: 6 }}>
                  <Btn t="Barcode" icon="barcode" v="line" sm onPress={() => openBarcodeSheet(p)} style={{ flex: 1 }} />
                  <Btn icon="pencil" t="" v="line" sm onPress={() => go('pform', { id: p.id })} />
                </Row>
              </View>
            ))}
          </View>
          {!list.length ? <T mut>No matching product.</T> : null}
        </>
      )}
    </Shell>
  );
}

/* ============ product form ============ */
function newBarcode() {
  let c;
  do c = 'A1' + String(Math.floor(Math.random() * 1e6)).padStart(6, '0'); while (byCode(c));
  return c;
}
export function ProductForm({ params }) {
  const id = params.id;
  const old = id ? prod(id) : null;
  const [f, setF] = useState(() => ({
    name: old ? old.name : '', category: old ? old.category : '', price: old ? String(old.price) : '', cost: old ? String(old.cost) : '',
    stock: old ? String(old.stock) : '', barcode: old ? old.barcode : '', img: old ? old.img : '',
  }));
  const [scan, setScan] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  useEffect(() => { setBarcodeFiller((c) => setF((x) => ({ ...x, barcode: c }))); return () => setBarcodeFiller(null); }, []);
  const photo = async (src) => {
    try { const d = await pickImage(src, 420, false); if (d) setF((x) => ({ ...x, img: d })); }
    catch (e) { toast(e.message && /permission/i.test(e.message) ? e.message : 'That image could not be opened'); }
  };
  const catList = cats().filter((c) => !f.category || c.toLowerCase().includes(f.category.toLowerCase())).filter((c) => c !== f.category);
  const submit = () => {
    const code = f.barcode.trim() || newBarcode();
    const clash = byCode(code);
    if (clash && (!old || clash.id !== old.id)) return toast('That barcode already belongs to ' + clash.name);
    if (!/^[\x20-\x7e]+$/.test(code)) return toast('Barcode can use English letters and numbers only');
    const name = f.name.trim();
    if (!name) return toast('Enter the product name');
    const price = +f.price, cost = +f.cost, stock = +f.stock;
    if (![price, cost, stock].every((x) => Number.isFinite(x) && x >= 0) || f.price === '' || f.cost === '' || f.stock === '') return toast('Enter price, cost and stock');
    const data = { id: old ? old.id : uid(), name, category: f.category.trim(), price: r2(price), cost: r2(cost), stock: Math.floor(stock), barcode: code, img: f.img };
    mutate((db) => { if (old) Object.assign(old, data); else db.products.push(data); });
    toast('Product saved');
    back();
    if (!old) openBarcodeSheet(data);
  };
  const del = () => ask(`Delete "${old.name}"? Old bills stay as they are.`, () => { mutate((db) => { db.products = db.products.filter((x) => x.id !== old.id); }); back(); });
  return (
    <Shell title={old ? 'Edit Product' : 'Add Product'}>
      <Card>
        <Row style={{ marginBottom: 12, alignItems: 'flex-start' }}>
          <Thumb p={{ img: f.img }} size={96} />
          <View style={{ flex: 1, gap: 8 }}>
            <Btn t="Take photo" icon="camera" v="line" sm onPress={() => photo('camera')} style={{ alignSelf: 'stretch' }} />
            <Btn t="Choose image" icon="image" v="line" sm onPress={() => photo('library')} style={{ alignSelf: 'stretch' }} />
          </View>
        </Row>
        <Field label="Product name" value={f.name} onChangeText={set('name')} />
        <Field label="Category (pick one or type a new one)" value={f.category} onChangeText={set('category')} />
        {catList.length ? (
          <Row style={{ flexWrap: 'wrap', marginTop: -4, marginBottom: 10, gap: 6 }}>
            {catList.slice(0, 8).map((c) => <Chip key={c} t={c} on={false} onPress={() => set('category')(c)} />)}
          </Row>
        ) : null}
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><Field label="Selling price (₹)" value={f.price} onChangeText={set('price')} keyboardType="decimal-pad" /></View>
          <View style={{ flex: 1 }}><Field label="Your cost price (₹)" value={f.cost} onChangeText={set('cost')} keyboardType="decimal-pad" /></View>
        </Row>
        <Field label="Stock available (pieces)" value={f.stock} onChangeText={(v) => set('stock')(v.replace(/\D/g, ''))} keyboardType="number-pad" />
        <Field label="Barcode (leave blank to create one)" value={f.barcode} onChangeText={set('barcode')} autoCapitalize="none" />
        {scan ? (
          <View style={{ marginBottom: 8 }}>
            <CamBox autoStart onCode={(c) => { set('barcode')(c); sfx('scan'); setScan(false); }} />
          </View>
        ) : <Btn t="Scan an existing barcode" icon="scan-barcode" v="line" onPress={() => setScan(true)} style={{ marginVertical: 8 }} />}
        <Btn t="Save product" icon="check" v="or" onPress={submit} />
      </Card>
      {old ? (
        <Row>
          <Btn t="Print barcode" icon="barcode" v="line" onPress={() => openBarcodeSheet(old)} style={{ flex: 1 }} />
          <Btn t="Delete" icon="trash-2" v="bad" onPress={del} style={{ flex: 1 }} />
        </Row>
      ) : null}
    </Shell>
  );
}

/* ============ bill sheet ============ */
export function openBillSheet(id) { openModal(<BillSheet id={id} />); }
function BillSheet({ id }) {
  const [, force] = useState(0);
  const b = getDB().bills.find((x) => x.id === id);
  if (!b) return null;
  const cancel = () => ask('Cancel this bill? Stock goes back and it is removed from sales.', () => {
    mutate((db) => { b.void = true; b.items.forEach((i) => { const p = prod(i.pid); if (p) p.stock += i.qty; }); });
    closeModal();
  });
  return (
    <Sheet title={b.no}>
      <ReceiptImg bill={b} />
      <T mut style={{ marginVertical: 10 }}>Profit on this bill: <Text style={{ fontWeight: '700' }}>{money(b.void ? 0 : profit(b))}</Text></T>
      <View style={{ gap: 10 }}>
        <BillButtons bill={b} />
        {b.void ? null : <Btn t="Cancel this bill" icon="trash-2" v="bad" onPress={cancel} />}
      </View>
    </Sheet>
  );
}

/* ============ account book ============ */
const prefix = () => ({ day: bk.day, month: bk.month, year: bk.year, all: '' }[bk.period]);
const inP = (t) => ymd(t).startsWith(prefix());
function receipts() {
  const db = getDB();
  return [
    ...liveBills().filter((b) => b.method !== 'credit').map((b) => ({ at: b.at, amount: b.total, method: b.method, who: b.cname || 'Walk-in', what: 'Bill ' + b.no, billId: b.id })),
    ...db.payments.map((p) => { const c = db.customers.find((x) => x.id === p.custId); return { at: p.at, amount: p.amount, method: p.method, who: c ? c.name : 'Customer', what: 'Udhaar received' }; }),
  ].sort((a, b) => b.at - a.at);
}

function Stepper({ value, onChange, text, width }) {
  return (
    <Row style={{ marginBottom: 12 }}>
      <IconBtn name="arrow-left" onPress={() => onChange(-1)} style={{ borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card }} />
      <View style={{ flex: 1, alignItems: 'center' }}><T b style={{ fontSize: 16 }}>{text}</T></View>
      <IconBtn name="arrow-right" onPress={() => onChange(1)} style={{ borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card }} />
    </Row>
  );
}
function shiftDay(s, n) { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
function shiftMonth(s, n) { const [y, m] = s.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return ymd(d).slice(0, 7); }
function PeriodBar({ re }) {
  const [typed, setTyped] = useState('');
  const set = (k, v) => { bk[k] = v; bk.bar = null; re(); };
  let stepper = null;
  if (bk.period === 'day') stepper = <Stepper onChange={(n) => set('day', shiftDay(bk.day, n))} text={bk.day} />;
  if (bk.period === 'month') stepper = <Stepper onChange={(n) => set('month', shiftMonth(bk.month, n))} text={monthShort(+bk.month.slice(5)) + ' ' + bk.month.slice(0, 4)} />;
  if (bk.period === 'year') stepper = <Stepper onChange={(n) => set('year', String(+bk.year + n))} text={bk.year} />;
  return (
    <>
      <Chips items={['Day', 'Month', 'Year', 'All time']} value={{ day: 'Day', month: 'Month', year: 'Year', all: 'All time' }[bk.period]}
        onChange={(l) => { bk.period = { Day: 'day', Month: 'month', Year: 'year', 'All time': 'all' }[l]; bk.bar = null; re(); }} />
      {stepper}
    </>
  );
}

function Stat({ l, v, c, w }) {
  return (
    <View style={{ width: w, backgroundColor: C.card, padding: 14 }}>
      <T mut>{l}</T>
      <T b bad={c === 'bad'} ok={c === 'ok'} style={{ fontSize: 20 }}>{v}</T>
    </View>
  );
}
function Tiles({ items }) {
  const { width } = useWindowDimensions();
  const w = width >= 700 ? '24.9%' : '49.8%';
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 1, backgroundColor: C.line, borderWidth: 1, borderColor: C.line, borderRadius: 6, overflow: 'hidden', marginBottom: 12 }}>
      {items.map(([l, v, c], i) => <Stat key={i} l={l} v={v} c={c} w={w} />)}
    </View>
  );
}
function Hero({ label, value, sub }) {
  return (
    <View style={{ backgroundColor: C.navy, borderRadius: 6, padding: 18, marginBottom: 12 }}>
      <T style={{ color: '#b9cbe4', fontSize: 13 }}>{label}</T>
      <Count value={value} style={{ color: '#fff', fontSize: 30, fontWeight: '800' }} />
      {sub ? <T style={{ color: '#b9cbe4', fontSize: 13 }}>{sub}</T> : null}
    </View>
  );
}

function SalesChart({ bills, re }) {
  let keys = [], label;
  if (bk.period === 'month') {
    const [y, m] = bk.month.split('-').map(Number);
    for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) keys.push(`${bk.month}-${String(d).padStart(2, '0')}`);
    label = (k) => String(+k.slice(8));
  } else if (bk.period === 'year') {
    for (let m = 1; m <= 12; m++) keys.push(`${bk.year}-${String(m).padStart(2, '0')}`);
    label = (k) => monthShort(+k.slice(5));
  } else if (bk.period === 'all') {
    keys = [...new Set(bills.map((b) => ymd(b.at).slice(0, 7)))].sort();
    label = (k) => monthShort(+k.slice(5)) + ' ' + k.slice(2, 4);
  } else return null;
  if (!keys.length) return null;
  const data = keys.map((k) => { const l = bills.filter((b) => ymd(b.at).startsWith(k)); return { k, s: sum(l, (b) => b.total), p: sum(l, profit), n: l.length }; });
  const max = Math.max(1, ...data.map((d) => d.s));
  const sel = data.find((d) => d.k === bk.bar);
  return (
    <Card>
      <H2 icon="chart-column">Sales trend</H2>
      <T mut>Highest: {money(Math.max(...data.map((d) => d.s)))} · tap a bar for details</T>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 150, borderBottomWidth: 1, borderColor: C.line, marginTop: 8 }}>
        {data.map((d) => (
          <Pressable key={d.k} onPress={() => { bk.bar = d.k; re(); }} style={{ flex: 1, minWidth: 0, height: '100%', justifyContent: 'flex-end' }}>
            <View style={{ width: '100%', height: d.s ? Math.max(3, (d.s / max) * 100) + '%' : 0, backgroundColor: d.k === bk.bar ? C.or : C.navy2, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
          </Pressable>
        ))}
      </View>
      <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
        <T mut style={{ fontSize: 11 }}>{label(keys[0])}</T><T mut style={{ fontSize: 11 }}>{label(keys[keys.length - 1])}</T>
      </Row>
      {sel ? <T style={{ marginTop: 8 }}><Text style={{ fontWeight: '700' }}>{label(sel.k)}</Text>: sale {money(sel.s)}, profit {money(sel.p)}, {sel.n} bill(s)</T> : null}
    </Card>
  );
}

function Ranked({ map }) {
  const a = Object.entries(map).sort((x, y) => y[1].s - x[1].s);
  const max = a[0] ? a[0][1].s || 1 : 1;
  if (!a.length) return <T mut>No sales in this period.</T>;
  return a.map(([k, v]) => (
    <View key={k} style={{ paddingVertical: 8 }}>
      <Row><T b style={{ flex: 1 }}>{k}</T><T>{money(v.s)}</T></Row>
      <T mut>{v.q} sold · profit {money(v.p)}</T>
      <Meter pct={(v.s / max) * 100} />
    </View>
  ));
}

export function BillRow({ b, onPress }) {
  return (
    <Pressable onPress={() => { sfx('tap'); onPress(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line }}>
      <Icon name={b.method === 'cash' ? 'banknote' : b.method === 'online' ? 'qr-code' : 'notebook-pen'} size={20} color={C.navy} />
      <View style={{ flex: 1 }}>
        <T b>{b.no} {b.void ? <Text style={{ color: C.bad }}>(cancelled)</Text> : null}</T>
        <T mut>{b.cname || 'Walk-in'} · {dt(b.at)}</T>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <T b>{money(b.total)}</T>
        <T mut>{METHOD[b.method].split(' ')[0]}</T>
      </View>
    </Pressable>
  );
}

function exportCsv(bills) {
  const q = (v) => { let s = String(v); if (/^[=+\-@]/.test(s) && typeof v === 'string') s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const rows = [['Bill', 'Date', 'Customer', 'Mobile', 'Payment', 'Items', 'Total', 'Cost', 'Profit'],
    ...bills.map((b) => [b.no, dt(b.at), b.cname, b.cphone, METHOD[b.method], b.items.map((i) => i.name + ' x' + i.qty).join('; '), b.total, billCost(b), profit(b)])];
  const text = '\ufeff' + rows.map((r) => r.map(q).join(',')).join('\n');
  files.saveText('a1-sales-' + (prefix() || 'all') + '.csv', text, 'text/csv')
    .then((r) => r === 'saved' && toast('CSV downloaded')).catch((e) => toast('Could not save: ' + e.message));
}

export function Book() {
  const [, force] = useState(0);
  const re = () => force((x) => x + 1);
  const db = getDB();
  const bills = liveBills().filter((b) => inP(b.at));
  const recs = receipts().filter((r) => inP(r.at));
  const TABS = [['overview', 'Business'], ['sales', 'Sales'], ['items', 'Products'], ['customers', 'Customers'], ['payments', 'Payments']];
  let body = null;
  if (bk.tab === 'overview') {
    const sales = sum(bills, (b) => b.total), cost = sum(bills, billCost);
    const m = (k) => sum(bills.filter((b) => b.method === k), (b) => b.total);
    const got = (k) => sum(recs.filter((r) => r.method === k), (r) => r.amount);
    body = (
      <>
        <PeriodBar re={re} />
        <Hero label="Profit" value={r2(sales - cost)} sub={`Sale ${money(sales)} − cost ${money(cost)}${sales ? ` · margin ${Math.round(((sales - cost) / sales) * 100)}%` : ''}`} />
        <Tiles items={[
          ['Total sale', money(sales)], ['Bills', String(bills.length)], ['Average bill', money(bills.length ? sales / bills.length : 0)],
          ['Items sold', String(bills.reduce((s, b) => s + b.items.reduce((a, i) => a + i.qty, 0), 0))],
          ['Cash sales', money(m('cash'))], ['Online sales', money(m('online'))], ['Udhaar given', money(m('credit')), 'bad'],
          ['Money received', money(sum(recs, (r) => r.amount)), 'ok'], ['Received in cash', money(got('cash'))], ['Received online', money(got('online'))],
          ['Total udhaar pending', money(totalDue()), 'bad'], ['Stock value (at cost)', money(sum(db.products, (p) => p.cost * p.stock))],
        ]} />
        <SalesChart bills={bills} re={re} />
      </>
    );
  } else if (bk.tab === 'sales') {
    const list = db.bills.filter((b) => inP(b.at)).slice().reverse();
    body = (
      <>
        <PeriodBar re={re} />
        <Card>
          <H2 icon="receipt">{bills.length} bill(s) · {money(sum(bills, (b) => b.total))}</H2>
          {list.length ? list.map((b) => <BillRow key={b.id} b={b} onPress={() => openBillSheet(b.id)} />) : <T mut>No bills in this period.</T>}
        </Card>
        <Btn t="Download as Excel (CSV)" icon="download" v="line" onPress={() => exportCsv(bills)} />
      </>
    );
  } else if (bk.tab === 'items') {
    const by = {}, cat = {};
    bills.forEach((b) => b.items.forEach((i) => {
      for (const [o, k] of [[by, i.name], [cat, i.category || 'No category']]) {
        const e = o[k] || (o[k] = { s: 0, q: 0, p: 0 });
        e.s = r2(e.s + i.price * i.qty); e.q += i.qty; e.p = r2(e.p + (i.price - i.cost) * i.qty);
      }
    }));
    body = (
      <>
        <PeriodBar re={re} />
        <Card><H2 icon="package">Product wise</H2><Ranked map={by} /></Card>
        <Card><H2 icon="layout-grid">Category wise</H2><Ranked map={cat} /></Card>
      </>
    );
  } else if (bk.tab === 'customers') {
    const cq = bk.cq.toLowerCase();
    const list = db.customers.filter((c) => (c.name + ' ' + c.phone).toLowerCase().includes(cq)).sort((a, b) => balance(b) - balance(a));
    body = (
      <>
        <Hero label="Total udhaar to collect" value={totalDue()} />
        <Inp value={bk.cq} onChangeText={(v) => { bk.cq = v; re(); }} placeholder="Search customer name or number" style={{ marginBottom: 10 }} />
        <Card>
          {list.length ? list.map((c) => (
            <Pressable key={c.id} onPress={() => { sfx('tap'); go('cust', { id: c.id }); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line }}>
              <Icon name="user" size={20} color={C.navy} />
              <View style={{ flex: 1 }}><T b>{c.name}</T><T mut>{c.phone || 'No number'}</T></View>
              <View style={{ alignItems: 'flex-end' }}><T b bad={balance(c) > 0} ok={balance(c) <= 0}>{money(balance(c))}</T><T mut>due</T></View>
            </Pressable>
          )) : <T mut>No customers yet. They appear here when you add details to a bill.</T>}
        </Card>
      </>
    );
  } else {
    const now = ymd(Date.now()), all = receipts(), of = (p) => sum(all.filter((r) => ymd(r.at).startsWith(p)), (r) => r.amount);
    body = (
      <>
        <Tiles items={[['Came in today', money(of(now)), 'ok'], ['Came in this month', money(of(now.slice(0, 7))), 'ok'], ['Came in this year', money(of(now.slice(0, 4))), 'ok'], ['All time', money(of(''))]]} />
        <PeriodBar re={re} />
        <Tiles items={[['Cash', money(sum(recs.filter((r) => r.method === 'cash'), (r) => r.amount))], ['Online', money(sum(recs.filter((r) => r.method === 'online'), (r) => r.amount))]]} />
        <Card>
          <H2 icon="wallet">Where money came from</H2>
          {recs.length ? recs.map((r, i) => (
            <Pressable key={i} disabled={!r.billId} onPress={() => openBillSheet(r.billId)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line }}>
              <Icon name={r.method === 'cash' ? 'banknote' : 'qr-code'} size={20} color={C.navy} />
              <View style={{ flex: 1 }}><T b>{r.who}</T><T mut>{r.what} · {METHOD[r.method]} · {dt(r.at)}</T></View>
              <T b ok>{money(r.amount)}</T>
            </Pressable>
          )) : <T mut>No money received in this period.</T>}
        </Card>
      </>
    );
  }
  return (
    <Shell title="Account Book" nav>
      <Chips items={TABS.map((t) => t[1])} value={TABS.find((t) => t[0] === bk.tab)[1]} onChange={(l) => { bk.tab = TABS.find((t) => t[1] === l)[0]; re(); }} />
      {body}
    </Shell>
  );
}

/* ============ customer ============ */
export function Cust({ params }) {
  const db = getDB();
  const c = db.customers.find((x) => x.id === params.id);
  useEffect(() => { if (!c) back(); }, []);
  if (!c) return null;
  const due = balance(c);
  const bills = db.bills.filter((b) => b.custId === c.id).slice().reverse();
  const pays = db.payments.filter((p) => p.custId === c.id).slice().reverse();
  const remind = () => openUrl(`https://wa.me/91${c.phone}?text=${encodeURIComponent(`Hello ${c.name}, your pending amount at ${S().name} is ${money(due)}.${S().upi ? ' UPI: ' + S().upi : ''} Thank you.`)}`);
  return (
    <Shell title={c.name}>
      <Hero label="Udhaar due" value={due} sub={`Taken on credit ${money(sum(bills.filter((b) => b.method === 'credit' && !b.void), (b) => b.total))} · Paid back ${money(sum(pays, (p) => p.amount))}`} />
      <Row style={{ marginBottom: 12 }}>
        <Btn t="Receive" icon="wallet" v="or" disabled={!(due > 0)} onPress={() => openModal(<ReceiveSheet cid={c.id} />)} style={{ flex: 1 }} />
        <Btn t="Edit" icon="pencil" v="line" onPress={() => openModal(<EditCust cid={c.id} />)} style={{ flex: 1 }} />
      </Row>
      {c.phone ? (
        <Row style={{ marginBottom: 12 }}>
          <Btn t="Call" icon="phone" v="line" onPress={() => openUrl('tel:' + c.phone)} style={{ flex: 1 }} />
          <Btn t="Remind" icon="message-circle" v="line" disabled={!(due > 0)} onPress={remind} style={{ flex: 1 }} />
        </Row>
      ) : null}
      <Card>
        <H2 icon="wallet">Payments received</H2>
        {pays.length ? pays.map((p) => (
          <Row key={p.id} style={{ paddingVertical: 8 }}>
            <View style={{ flex: 1 }}><T>{METHOD[p.method]}</T><T mut>{dt(p.at)}</T></View>
            <T b ok>{money(p.amount)}</T>
          </Row>
        )) : <T mut>None yet.</T>}
      </Card>
      <Card>
        <H2 icon="receipt">What they bought</H2>
        {bills.length ? bills.map((b) => (
          <View key={b.id}>
            <BillRow b={b} onPress={() => openBillSheet(b.id)} />
            <T mut style={{ paddingBottom: 6, paddingLeft: 30 }}>{b.items.map((i) => i.name + ' × ' + i.qty).join(', ')}</T>
          </View>
        )) : <T mut>No bills.</T>}
      </Card>
    </Shell>
  );
}

function EditCust({ cid }) {
  const db = getDB();
  const c = db.customers.find((x) => x.id === cid);
  const [n, setN] = useState(c.name);
  const [p, setP] = useState(c.phone);
  const save = () => {
    const name = n.trim(), ph = p.replace(/\D/g, '');
    if (!name) return toast('Enter a name');
    if (ph && ph.length !== 10) return toast('Mobile number must be 10 digits');
    if (ph && db.customers.some((x) => x !== c && x.phone === ph)) return toast('Another customer already has this number');
    mutate(() => { c.name = name; c.phone = ph; });
    closeModal();
  };
  return (
    <Sheet title="Edit customer">
      <Field label="Name" value={n} onChangeText={setN} />
      <Field label="Mobile number" value={p} onChangeText={(v) => setP(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={10} />
      <Btn t="Save" v="or" onPress={save} />
    </Sheet>
  );
}

function ReceiveSheet({ cid }) {
  const db = getDB();
  const c = db.customers.find((x) => x.id === cid);
  const due = balance(c);
  const [amt, setAmt] = useState(String(due));
  const [method, setMethod] = useState('cash');
  const a = r2(+amt);
  const ok = () => {
    if (!(a > 0) || a > due) return toast('Enter an amount from 1 to ' + due);
    mutate((d) => { d.payments.push({ id: uid(), at: Date.now(), custId: c.id, amount: a, method }); });
    closeModal(); sfx('success'); toast(money(a) + ' received');
  };
  return (
    <Sheet title="Receive udhaar">
      <Field label={`Amount (due ${money(due)})`} value={amt} onChangeText={setAmt} keyboardType="decimal-pad" />
      <Row style={{ marginBottom: 12, alignItems: 'stretch' }}>
        {[['cash', 'banknote', 'Cash'], ['online', 'qr-code', 'Online']].map(([k, i, l]) => (
          <Pressable key={k} onPress={() => { sfx('tap'); setMethod(k); }} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14, borderRadius: 6, borderWidth: 2, borderColor: method === k ? C.or : C.line, backgroundColor: method === k ? '#f6e6d2' : C.card }}>
            <Icon name={i} size={30} color={C.navy} /><T b>{l}</T>
          </Pressable>
        ))}
      </Row>
      {method === 'online' && a > 0 ? (S().upi ? <View style={{ marginBottom: 12 }}><QR text={upiLink(a, 'Udhaar')} size={220} /></View> : <T mut style={{ marginBottom: 12 }}>Add a UPI ID in Settings to show a QR here.</T>) : null}
      <Btn t="Payment received" icon="circle-check" v="ok" onPress={ok} silent />
    </Sheet>
  );
}
