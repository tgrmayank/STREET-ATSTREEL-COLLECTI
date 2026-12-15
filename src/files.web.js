import { b64ToBytes } from './util';

export function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
}
const toFile = (b64, name) => new File([b64ToBytes(b64)], name, { type: 'image/png' });

export async function saveText(name, text, mime) { downloadBlob(new Blob([text], { type: mime }), name); return 'saved'; }
export async function saveImage(b64, name) { downloadBlob(toFile(b64, name), name); return 'saved'; }
export async function shareImage(b64, name, title, text) {
  const f = toFile(b64, name);
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f], title }); return 'shared'; }
    catch (e) { if (e.name === 'AbortError') return 'cancel'; downloadBlob(f, name); return 'saved'; }
  }
  if (navigator.share) { try { await navigator.share({ text }); } catch (e) {} return 'shared'; }
  downloadBlob(f, name);
  return 'saved';
}
export function pickJsonText() {
  return new Promise((res) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => { const f = i.files && i.files[0]; res(f ? await f.text() : null); };
    i.oncancel = () => res(null);
    i.click();
  });
}
