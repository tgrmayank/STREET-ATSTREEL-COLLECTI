import { Linking, Platform } from 'react-native';
import * as ble from './ble';
import { S, toast } from './store';
import { decodePng, escpos } from './escpos';
import { printHtml } from './sysprint';
import { bytesToB64 } from './util';

export const BLE = ble;
let printing = Promise.resolve();

function toBitmaps(imgs) {
  const cache = new Map();
  return imgs.map((im) => {
    if (!cache.has(im)) cache.set(im, decodePng(im, im.W || 384));
    return cache.get(im);
  });
}
function pageHtml(imgs) {
  return `<html><head><meta name="viewport" content="width=device-width"><style>@page{margin:2mm}body{margin:0}img{display:block;width:100%;max-width:72mm;margin:0 auto 4mm;page-break-inside:avoid}</style></head><body>${imgs.map((i) => `<img src="${i.uri}">`).join('')}</body></html>`;
}

/* kind: 'bill' | 'label'; imgs: [{uri,base64,w,h}] (label images may repeat) */
export async function printImages(kind, imgs) {
  const mode = S().printMode;
  if (mode === 'rawbt') {
    const bytes = escpos(toBitmaps(imgs));
    const url = 'rawbt:base64,' + bytesToB64(bytes);
    if (Platform.OS === 'web') window.location.href = url; else await Linking.openURL(url);
    return;
  }
  if (mode === 'ble' && ble.any()) {
    toast('Printing...');
    printing = printing
      .then(() => ble.write(kind, escpos(toBitmaps(imgs))))
      .then(() => toast('Sent to printer'))
      .catch((e) => toast('Print failed: ' + e.message));
    return printing;
  }
  if (mode === 'ble') toast('No Bluetooth printer connected, opening the print window');
  await printHtml(pageHtml(imgs));
}

export async function printA4Labels(img, n) {
  const tag = `<img src="${img.uri}" style="width:100%;display:block">`;
  await printHtml(`<html><head><style>@page{margin:8mm}body{margin:0}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}</style></head><body><div class="g">${tag.repeat(n)}</div></body></html>`);
}
