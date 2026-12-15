export const r2 = (n) => Math.round(n * 100) / 100;

export function money(n) {
  const v = Math.round((+n || 0) * 100) / 100;
  const neg = v < 0;
  let [i, d] = Math.abs(v).toFixed(2).split('.');
  d = d.replace(/0+$/, '');
  if (i.length > 3) {
    const head = i.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    i = head + ',' + i.slice(-3);
  }
  return (neg ? '-' : '') + '₹' + i + (d ? '.' + d : '');
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function rand(n) {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  const g = globalThis.crypto && globalThis.crypto.getRandomValues;
  if (g) {
    const b = globalThis.crypto.getRandomValues(new Uint8Array(n));
    for (const x of b) s += a[x % a.length];
  } else for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = (n) => String(n).padStart(2, '0');
export function dt(t) {
  const d = new Date(t);
  let h = d.getHours();
  const ap = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${p2(d.getDate())} ${MON[d.getMonth()]} ${d.getFullYear()}, ${p2(h)}:${p2(d.getMinutes())} ${ap}`;
}
export const ymd = (t) => {
  const d = new Date(t);
  return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
};
export const monthShort = (m) => MON[m - 1];

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function bytesToB64(bytes) {
  let out = '';
  const n = bytes.length;
  for (let i = 0; i < n; i += 3) {
    const a = bytes[i], b = i + 1 < n ? bytes[i + 1] : 0, c = i + 2 < n ? bytes[i + 2] : 0;
    out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + (i + 1 < n ? B64[((b & 15) << 2) | (c >> 6)] : '=') + (i + 2 < n ? B64[c & 63] : '=');
  }
  return out;
}
export function b64ToBytes(s) {
  s = s.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((s.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = B64.indexOf(s[i]), b = B64.indexOf(s[i + 1]);
    const c = i + 2 < s.length ? B64.indexOf(s[i + 2]) : -1, d = i + 3 < s.length ? B64.indexOf(s[i + 3]) : -1;
    out[o++] = (a << 2) | (b >> 4);
    if (c >= 0) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0) out[o++] = ((c & 3) << 6) | d;
  }
  return out.subarray(0, o);
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
