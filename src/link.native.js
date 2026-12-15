import React, { useRef } from 'react';
import { WebView } from 'react-native-webview';
import PEER_SRC from './peerSrc';
import { CORE_SRC } from './peerCore';

let wv = null, loaded = false, onEv = () => {};
const queue = [];

const HTML = '<!doctype html><html><head><meta charset="utf-8"></head><body><script>' + PEER_SRC.replace(/<\/script/gi, '<\\/script') + '</script><script>' +
  'var core=(' + CORE_SRC + ')(window.Peer,function(e){window.ReactNativeWebView.postMessage(JSON.stringify(e))});' +
  'window.__cmd=function(s){core.cmd(JSON.parse(s))};' +
  'window.ReactNativeWebView.postMessage(JSON.stringify({t:"ready"}));' +
  '</script></body></html>';

function run(js) { if (wv && loaded) wv.injectJavaScript(js); else queue.push(js); }

export function createEngine(onEvent) {
  onEv = onEvent;
  return { cmd(c) { run('window.__cmd&&window.__cmd(' + JSON.stringify(JSON.stringify(c)) + ');true;'); } };
}

export function PeerBridge() {
  const ref = useRef(null);
  return (
    <WebView
      ref={(r) => { ref.current = r; wv = r; }}
      originWhitelist={['*']}
      source={{ html: HTML, baseUrl: 'https://a1street.app/' }}
      javaScriptEnabled
      domStorageEnabled
      onMessage={(e) => {
        try {
          const m = JSON.parse(e.nativeEvent.data);
          if (m.t === 'ready') { loaded = true; queue.splice(0).forEach((js) => wv && wv.injectJavaScript(js)); return; }
          onEv(m);
        } catch (err) {}
      }}
      style={{ position: 'absolute', left: 0, bottom: 0, width: 1, height: 1, opacity: 0.01 }}
      pointerEvents="none"
    />
  );
}
