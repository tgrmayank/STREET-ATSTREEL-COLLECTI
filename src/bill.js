import React, { useEffect, useRef, useState } from 'react';
import { View, Image, Linking, Platform } from 'react-native';
import { S, METHOD, toast, getDB } from './store';
import { renderBill } from './receipt';
import { printImages } from './printing';
import * as files from './files';
import { Btn, Row, C } from './ui';
import { money, dt } from './util';
import { BLE } from './printing';

export const billText = (b) =>
  `*${S().name}*\n${S().address}\nPh: ${S().phone}\n\nBill: ${b.no}\n${dt(b.at)}\n${b.cname ? 'Customer: ' + b.cname + '\n' : ''}\n` +
  `${b.items.map((i) => `${i.name} x ${i.qty} = ${money(i.price * i.qty)}`).join('\n')}\n\n*Total: ${money(b.total)}*\nPayment: ${METHOD[b.method]}\n\n${S().footer}`;

export function openUrl(u) {
  if (Platform.OS === 'web') window.open(u, '_blank'); else Linking.openURL(u).catch(() => toast('Could not open the link'));
}

export async function autoPrint(b) {
  if (S().autoPrint && S().printMode === 'ble' && BLE.name('bill')) {
    try { await printImages('bill', [await renderBill(b, +S().paper)]); } catch (e) { toast('Print failed: ' + e.message); }
  }
}

/* receipt preview image, rendered once and shown at its natural ratio */
export function ReceiptImg({ bill }) {
  const [im, setIm] = useState(null);
  useEffect(() => {
    let live = true;
    renderBill(bill, 384).then((r) => live && setIm(r)).catch(() => toast('Could not draw the bill preview'));
    return () => { live = false; };
  }, [bill.id, bill.void]);
  if (!im) return <View style={{ height: 120 }} />;
  return (
    <Image source={{ uri: im.uri }} resizeMode="contain"
      style={{ width: '100%', maxWidth: 320, aspectRatio: im.w / im.h, alignSelf: 'center', borderWidth: 1, borderColor: C.line, backgroundColor: '#fff' }} />
  );
}

/* Share / WhatsApp / Print / Save buttons */
export function BillButtons({ bill: b }) {
  const cache = useRef(null);
  const get = () => (cache.current || (cache.current = renderBill(b, 576)));
  useEffect(() => { cache.current = null; get().catch(() => {}); }, [b.id, b.void]);
  const share = async () => {
    try {
      const im = await get();
      const r = await files.shareImage(im.base64, b.no + '.png', 'Bill ' + b.no, billText(b));
      if (r === 'saved') toast('Bill image saved. Attach it in any app.');
    } catch (e) { toast('Sharing failed: ' + e.message); }
  };
  const save = async () => {
    try {
      const im = await get();
      const r = await files.saveImage(im.base64, b.no + '.png');
      toast(r === 'gallery' ? 'Bill image saved to gallery' : r === 'saved' ? 'Bill image saved' : 'Bill image ready');
    } catch (e) { toast('Could not save: ' + e.message); }
  };
  const wa = () => openUrl(`https://wa.me/${b.cphone ? '91' + b.cphone : ''}?text=${encodeURIComponent(billText(b))}`);
  const print = async () => {
    try { await printImages('bill', [await renderBill(b, +S().paper)]); } catch (e) { toast('Print failed: ' + e.message); }
  };
  return (
    <View style={{ gap: 10 }}>
      <Btn t="Share bill" icon="share-2" onPress={share} />
      <Row>
        <Btn t="WhatsApp text" icon="message-circle" v="line" onPress={wa} style={{ flex: 1 }} />
        <Btn t="Print" icon="printer" v="line" onPress={print} style={{ flex: 1 }} />
      </Row>
      <Btn t="Save image" icon="download" v="line" onPress={save} />
    </View>
  );
}
