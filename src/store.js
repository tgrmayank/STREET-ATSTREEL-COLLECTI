import { useEffect, useReducer } from 'react';
import { Platform } from 'react-native';
import { loadRaw, saveRaw } from './storage';
import { flags } from './flags';
import { sfx } from './sound';
import { r2, uid, ymd, money } from './util';

export const METHOD = { cash: 'Cash', online: 'Online', credit: 'Credit (Udhaar)' };

export const DEF = () => ({
  settings: {
    name: 'A1 Street Collection',
    address: 'Near Nigam Road, Opp. Divyans Bakery, Selaqui',
    phone: '7060806972 / 7983003912',
    upi: '', password: 'admin@12300', scan: false, logo: '',
    footer: 'Thank you! Visit again.', sound: true, paper: 384,
    printMode: 'ble', autoPrint: true, linkCode: '', linkOn: false,
  },
  products: [], customers: [], bills: [], payments: [], seq: 1,
});

let DB = DEF();
export const getDB = () => DB;
export const S = () => DB.settings;

const newDraft = () => ({ cust: false, name: '', phone: '', method: '' });
export const sess = {
  cart: [], draft: newDraft(), sellQ: '', sellCat: 'All', pq: '', pcat: 'All',
  toast: '', modal: null, saveFailed: false,
};
export const bk = { tab: 'overview', period: 'month', month: ymd(Date.now()).slice(0, 7), year: String(new Date().getFullYear()), day: ymd(Date.now()), cq: '', bar: null };
export const nav = { view: 'login', params: {}, stack: [], authed: false };

/* ---------- subscriptions ---------- */
const subs = new Set();
export function notify() {
  flags.sound = DB.settings.sound !== false;
  subs.forEach((f) => f());
}
export function useStore() {
  const [, f] = useReducer((x) => x + 1, 0);
  useEffect(() => { subs.add(f); return () => { subs.delete(f); }; }, []);
  return DB;
}

/* ---------- persistence ---------- */
let saveChain = Promise.resolve();
export function save() {
  const snap = JSON.stringify(DB);
  saveChain = saveChain.then(() => saveRaw(snap)).catch(() => { toast('Could not save. Device storage may be full.'); });
  return saveChain;
}
export async function loadDB() {
  const d = await loadRaw();
  if (d) { const def = DEF(); DB = { ...def, ...d, settings: { ...def.settings, ...d.settings } }; }
  notify();
}
export function replaceDB(d) {
  const def = DEF();
  DB = { ...def, ...d, settings: { ...def.settings, ...d.settings } };
  notify();
  return save();
}
export function mutate(fn) { const r = fn(DB); notify(); save(); return r; }

/* ---------- toast + modal ---------- */
let toastT;
export function toast(m) {
  if (/^(no |wrong|only|out of|could|that |add your|udhaar needs|mobile number|enter |use at|current password|barcode can|this |another|print failed)/i.test(m)) sfx('error');
  sess.toast = m; notify();
  clearTimeout(toastT);
  toastT = setTimeout(() => { sess.toast = ''; notify(); }, 2600);
}
export function openModal(el) { sess.modal = el; notify(); }
export function closeModal() { if (sess.modal) { sess.modal = null; notify(); } }

/* ---------- router ---------- */
export function go(v, p = {}, replace) {
  if (!replace && nav.authed && nav.view !== v) {
    nav.stack.push([nav.view, nav.params]);
    if (Platform.OS === 'web') try { history.pushState({ a: 1 }, ''); } catch (e) {}
  }
  nav.view = v; nav.params = p; notify();
}
export function setView(v, p = {}) { nav.view = v; nav.params = p; notify(); }
export function home() { nav.stack = []; nav.view = 'dash'; nav.params = {}; notify(); }
export function back() {
  if (nav.stack.length) { const [v, p] = nav.stack.pop(); nav.view = v; nav.params = p; notify(); }
  else if (nav.authed) home();
  else { nav.view = 'login'; nav.params = {}; notify(); }
}
export function tabTo(v) {
  if (v === 'dash') return home();
  if (v === 'sell') return startBill();
  if (v !== nav.view) { nav.stack = [['dash', {}]]; nav.view = v; nav.params = {}; notify(); }
}

/* ---------- selectors ---------- */
export const sum = (a, f) => r2(a.reduce((s, x) => s + f(x), 0));
export const liveBills = () => DB.bills.filter((b) => !b.void);
export const billCost = (b) => sum(b.items, (i) => i.cost * i.qty);
export const profit = (b) => r2(b.total - billCost(b));
export const balance = (c) =>
  r2(sum(liveBills().filter((b) => b.method === 'credit' && b.custId === c.id), (b) => b.total) -
    sum(DB.payments.filter((p) => p.custId === c.id), (p) => p.amount));
export const totalDue = () => sum(DB.customers, (c) => Math.max(0, balance(c)));
export const prod = (id) => DB.products.find((p) => p.id === id);
export const cats = () => [...new Set(DB.products.map((p) => p.category).filter(Boolean))].sort();
export const byCode = (code) => DB.products.find((p) => p.barcode.toLowerCase() === String(code).trim().toLowerCase());

/* ---------- cart ---------- */
export const cartTotal = () => sum(sess.cart, (c) => (prod(c.id) ? prod(c.id).price : 0) * c.qty);
export const cartCount = () => sess.cart.reduce((s, c) => s + c.qty, 0);
export const inCart = (id) => { const c = sess.cart.find((x) => x.id === id); return c ? c.qty : 0; };
export const cleanCart = () => { sess.cart = sess.cart.filter((c) => prod(c.id)); };

export function startBill() {
  if (nav.view === 'done') nav.stack = [];
  if (!sess.cart.length) sess.draft = newDraft();
  go('sell');
}
export function newBillAfterDone() {
  nav.stack = [['dash', {}]]; sess.draft = newDraft(); nav.view = 'sell'; nav.params = {}; notify();
}
export function addToCart(id) {
  const p = prod(id);
  if (!p) return false;
  if (inCart(id) >= p.stock) { toast(p.stock > 0 ? `Only ${p.stock} in stock: ${p.name}` : `Out of stock: ${p.name}`); return false; }
  const c = sess.cart.find((x) => x.id === id);
  if (c) c.qty++; else sess.cart.push({ id, qty: 1 });
  sfx('add'); notify();
  return true;
}
export function decFromCart(id) {
  const c = sess.cart.find((x) => x.id === id);
  if (!c) return;
  sfx('remove');
  if (--c.qty < 1) sess.cart = sess.cart.filter((x) => x !== c);
  notify();
}
export function scanAdd(code) {
  const p = byCode(code);
  if (!p) { toast('No product with barcode ' + code); return { ok: false, msg: 'Not found: ' + code }; }
  if (!addToCart(p.id)) return { ok: false, msg: 'Out of stock: ' + p.name };
  sfx('scan'); sess.draft.last = p.id;
  if (!['sell', 'cart', 'dash', 'pick'].includes(nav.view)) go('sell'); else notify();
  toast('Added: ' + p.name);
  return { ok: true, msg: `Added: ${p.name} (${money(p.price)})` };
}

export function commitBill() {
  if (!sess.cart.length) return null;
  const d = sess.draft;
  let cust = null;
  if (d.cust && (d.name.trim() || d.phone)) {
    cust = d.phone ? DB.customers.find((c) => c.phone === d.phone) : DB.customers.find((c) => !c.phone && c.name === d.name.trim());
    if (!cust) { cust = { id: uid(), name: d.name.trim() || 'Customer', phone: d.phone }; DB.customers.push(cust); }
    else if (d.name.trim()) cust.name = d.name.trim();
  }
  const items = sess.cart.map((c) => {
    const p = prod(c.id);
    p.stock = Math.max(0, p.stock - c.qty);
    return { pid: p.id, name: p.name, price: p.price, cost: p.cost, qty: c.qty, category: p.category };
  });
  const bill = {
    id: uid(), no: 'A1-' + String(DB.seq++).padStart(4, '0'), at: Date.now(), items,
    total: sum(items, (i) => i.price * i.qty), method: d.method,
    custId: cust ? cust.id : '', cname: cust ? cust.name : '', cphone: cust ? cust.phone : '',
  };
  DB.bills.push(bill);
  sess.cart = []; sess.draft = newDraft();
  notify(); save();
  return bill;
}

export const upiLink = (amt, note) =>
  `upi://pay?pa=${encodeURIComponent(S().upi).replace('%40', '@')}&pn=${encodeURIComponent(S().name)}&am=${amt.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
