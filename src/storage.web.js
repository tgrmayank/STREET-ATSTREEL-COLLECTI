/* Web: IndexedDB (big, works offline), localStorage as a fallback. */
let idb = null;
function open() {
  return new Promise((res) => {
    try {
      const q = indexedDB.open('a1billing', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('kv');
      q.onsuccess = () => res(q.result);
      q.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}
export async function loadRaw() {
  idb = await open();
  let d = null;
  if (idb) {
    d = await new Promise((res) => {
      const q = idb.transaction('kv').objectStore('kv').get('db');
      q.onsuccess = () => res(q.result);
      q.onerror = () => res(null);
    });
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = null; } }
  } else {
    try { d = JSON.parse(localStorage.getItem('a1db')); } catch (e) {}
  }
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  return d || null;
}
export function saveRaw(json) {
  return new Promise((res, rej) => {
    try {
      if (idb) {
        const t = idb.transaction('kv', 'readwrite');
        t.objectStore('kv').put(JSON.parse(json), 'db');
        t.oncomplete = () => res();
        t.onerror = t.onabort = () => rej(new Error('save failed'));
      } else { localStorage.setItem('a1db', json); res(); }
    } catch (e) { rej(e); }
  });
}
