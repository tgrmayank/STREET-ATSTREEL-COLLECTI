/* Bluetooth printers on Android through react-native-ble-plx (needs the built APK / dev build, not Expo Go). */
import { PermissionsAndroid, Platform } from 'react-native';
import { BleManager } from 'react-native-ble-plx';
import { bytesToB64 } from './util';

let mgr = null;
const manager = () => mgr || (mgr = new BleManager());
const printers = { bill: null, label: null };
export const needsPicker = true;
export const name = (kind) => (printers[kind] ? printers[kind].name : '');
export const any = () => !!(printers.bill || printers.label);

async function perms() {
  if (Platform.OS !== 'android') return true;
  if (Platform.Version >= 31) {
    const r = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    ]);
    return Object.values(r).every((v) => v === PermissionsAndroid.RESULTS.GRANTED);
  }
  const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
  return r === PermissionsAndroid.RESULTS.GRANTED;
}

/* scan: calls onDevice({id,name}) for each new device, returns stop() */
export async function scan(onDevice, onError) {
  if (!(await perms())) throw new Error('Bluetooth permission is needed to find printers');
  const m = manager();
  const seen = new Set();
  const st = await m.state();
  if (st !== 'PoweredOn') {
    try { await m.enable(); } catch (e) { throw new Error('Please turn Bluetooth on'); }
  }
  m.startDeviceScan(null, { allowDuplicates: false }, (err, d) => {
    if (err) { onError && onError(err); return; }
    if (d && !seen.has(d.id)) { seen.add(d.id); onDevice({ id: d.id, name: d.name || d.localName || '' }); }
  });
  return () => { try { m.stopDeviceScan(); } catch (e) {} };
}

async function open(id) {
  const m = manager();
  let d = await m.connectToDevice(id, { requestMTU: 185 });
  d = await d.discoverAllServicesAndCharacteristics();
  for (const s of await d.services()) {
    for (const c of await s.characteristics()) {
      if (c.isWritableWithResponse || c.isWritableWithoutResponse) {
        return { device: d, service: s.uuid, char: c.uuid, resp: !!c.isWritableWithResponse, mtu: d.mtu || 23 };
      }
    }
  }
  throw new Error('This device does not accept print data');
}

export async function connect(kind, id, label) {
  try { manager().stopDeviceScan(); } catch (e) {}
  const link = await open(id);
  printers[kind] = { id, name: label || 'printer', link };
  return label || 'printer';
}
export async function disconnect(kind) {
  const p = printers[kind];
  try { p && (await p.link.device.cancelConnection()); } catch (e) {}
  printers[kind] = null;
}
export async function write(kind, bytes) {
  const p = printers[kind] || printers[kind === 'bill' ? 'label' : 'bill'];
  if (!p) throw new Error('No printer connected');
  let ok = false;
  try { ok = await p.link.device.isConnected(); } catch (e) {}
  if (!ok) p.link = await open(p.id);
  const { device, service, char, resp, mtu } = p.link;
  const size = Math.min(180, Math.max(20, (mtu || 23) - 3));
  for (let i = 0; i < bytes.length; i += size) {
    const b64 = bytesToB64(bytes.subarray(i, i + size));
    if (resp) await device.writeCharacteristicWithResponseForService(service, char, b64);
    else { await device.writeCharacteristicWithoutResponseForService(service, char, b64); await new Promise((r) => setTimeout(r, 20)); }
  }
}
