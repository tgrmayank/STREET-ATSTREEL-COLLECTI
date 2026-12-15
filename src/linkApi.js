import { createEngine } from './link';
import { S, nav, sess, notify, toast, scanAdd, closeModal, mutate, go, home } from './store';
import { sfx } from './sound';
import { rand } from './util';

export const L = { hostState: 'Off', linked: 0, rState: '', rOpen: false, log: [], onRemoteOpen: null };
let engine = null;
let barcodeFiller = null;
export const setBarcodeFiller = (f) => { barcodeFiller = f; };
const eng = () => engine || (engine = createEngine(onEvent));

export function remoteScan(code) {
  if (!nav.authed) return { ok: false, msg: 'Unlock the main device first' };
  if (nav.view === 'pform' && barcodeFiller) { barcodeFiller(code); sfx('scan'); return { ok: true, msg: 'Barcode filled in the product form' }; }
  if (!['dash', 'sell', 'cart', 'pick', 'products', 'book', 'settings', 'cust'].includes(nav.view)) return { ok: false, msg: 'Main device is busy with a bill' };
  closeModal();
  return scanAdd(code);
}

function onEvent(e) {
  switch (e.t) {
    case 'hostState': L.hostState = e.s; notify(); break;
    case 'hostConn':
      if (e.n > L.linked) toast('Phone scanner connected');
      L.linked = e.n; notify(); break;
    case 'scan': eng().cmd({ t: 'reply', id: e.id, res: remoteScan(e.code) }); break;
    case 'rState':
      if (e.s === 'open') { L.rOpen = true; L.rState = 'Connected. Scan product barcodes now.'; L.onRemoteOpen && L.onRemoteOpen(); }
      else if (e.s === 'close') { L.rOpen = false; L.rState = 'Main device disconnected. Go back and link again.'; }
      else { L.rOpen = false; L.rState = e.type === 'peer-unavailable' ? 'Main device is not open. Unlock it and open the link QR.' : 'Could not connect. Check internet on both devices.'; }
      notify(); break;
    case 'rData':
      if (e.d) L.log.unshift({ msg: String(e.d.msg), ok: !!e.d.ok });
      notify(); break;
    default: break;
  }
}

export function startHost() {
  if (!S().linkCode) mutate((db) => { db.settings.linkCode = rand(12); });
  eng().cmd({ t: 'startHost', code: S().linkCode, name: S().name });
}
export function stopHost() { eng().cmd({ t: 'stopHost' }); L.hostState = 'Off'; L.linked = 0; notify(); }

export const parseLink = (t) => {
  const m = String(t).match(/(?:#scan=|^A1LINK:)([A-Z0-9]{12})$/i) || String(t).trim().match(/^([A-Z0-9]{12})$/i);
  return m ? m[1].toUpperCase() : '';
};
export const linkUrl = () => {
  const code = S().linkCode;
  if (typeof location !== 'undefined' && /^https?:/.test(location.protocol)) return location.href.split('#')[0] + '#scan=' + code;
  return 'A1LINK:' + code;
};
export function connectRemote(code) {
  L.rState = 'Connecting...'; L.rOpen = false; L.log = [];
  eng().cmd({ t: 'connect', code });
}
export function endRemote() { eng().cmd({ t: 'endRemote' }); L.rOpen = false; }
export function sendRemote(v) {
  if (L.rOpen) { eng().cmd({ t: 'send', code: v }); sfx('scan'); } else toast('Not connected yet');
}
