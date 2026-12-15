/* Bluetooth printers on PC / Android Chrome-Edge through Web Bluetooth. */
import { BLE_SERVICES } from './bleServices';

const printers = { bill: null, label: null };
export const needsPicker = false;
export const name = (kind) => (printers[kind] ? printers[kind].name : '');
export const any = () => !!(printers.bill || printers.label);

async function attach(p) {
  const server = await p.device.gatt.connect();
  for (const s of await server.getPrimaryServices()) {
    for (const c of await s.getCharacteristics()) {
      if (c.properties.write || c.properties.writeWithoutResponse) { p.ch = c; return; }
    }
  }
  throw new Error('This device does not accept print data');
}

export async function connect(kind) {
  if (typeof navigator === 'undefined' || !navigator.bluetooth) throw new Error('Bluetooth needs Chrome or Edge, with the app opened over https');
  const device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: BLE_SERVICES });
  const p = { device, ch: null, name: device.name || 'printer' };
  await attach(p);
  printers[kind] = p;
  device.addEventListener('gattserverdisconnected', () => { p.ch = null; });
  return p.name;
}
export async function disconnect(kind) {
  const p = printers[kind];
  try { p && p.device.gatt.disconnect(); } catch (e) {}
  printers[kind] = null;
}
export async function write(kind, bytes) {
  const p = printers[kind] || printers[kind === 'bill' ? 'label' : 'bill'];
  if (!p) throw new Error('No printer connected');
  if (!p.ch || !p.device.gatt.connected) await attach(p);
  for (let i = 0; i < bytes.length; i += 180) {
    const part = bytes.slice(i, i + 180);
    if (p.ch.properties.write) await p.ch.writeValueWithResponse(part);
    else { await p.ch.writeValueWithoutResponse(part); await new Promise((r) => setTimeout(r, 20)); }
  }
}
