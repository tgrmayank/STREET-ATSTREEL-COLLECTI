import React, { useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

let seq = 0;
if (typeof document !== 'undefined' && !document.getElementById('a1cam-css')) {
  const st = document.createElement('style');
  st.id = 'a1cam-css';
  st.textContent = '.a1cam video{display:block;width:100%!important;max-height:45vh;object-fit:cover}.a1cam canvas{display:none}';
  document.head.appendChild(st);
}
export default function Cam({ onCode, onFail }) {
  const id = useRef('cam' + ++seq).current;
  const cb = useRef(onCode);
  cb.current = onCode;
  useEffect(() => {
    let q = null, dead = false, started = false;
    (async () => {
      try {
        q = new Html5Qrcode(id, { verbose: false });
        await q.start({ facingMode: 'environment' }, { fps: 10, qrbox: undefined }, (txt) => cb.current(txt), () => {});
        started = true;
        if (dead) { await q.stop(); q.clear(); }
      } catch (e) { if (!dead) onFail && onFail(e); }
    })();
    return () => {
      dead = true;
      if (q && started) q.stop().then(() => q.clear()).catch(() => {});
    };
  }, []);
  return React.createElement('div', { id, className: 'a1cam', style: { width: '100%', background: '#000', borderRadius: 6, overflow: 'hidden', minHeight: 4 } });
}
