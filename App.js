import React, { useEffect, useState } from 'react';
import { View, BackHandler, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useStore, loadDB, nav, sess, home, back, setView, closeModal, scanAdd } from './src/store';
import { preloadSounds } from './src/sound';
import { ReceiptHost } from './src/receipt';
import { PeerBridge } from './src/link';
import { parseLink, endRemote } from './src/linkApi';
import { pwa } from './src/pwa';
import { C, Toast } from './src/ui';
import { Intro, Login, Loading, Dash, Sell, Pick, Cart, Checkout, Upi, Gen, Done } from './src/screens1';
import { Products, ProductForm, Book, Cust } from './src/screens2';
import { Scanner, Settings } from './src/screens3';

const VIEWS = {
  login: () => <Login />, loading: () => <Loading />, dash: () => <Dash />, sell: (p) => <Sell params={p} />, pick: () => <Pick />,
  cart: () => <Cart />, checkout: () => <Checkout />, upi: () => <Upi />, gen: () => <Gen />, done: (p) => <Done params={p} />,
  products: () => <Products />, pform: (p) => <ProductForm params={p} />, book: () => <Book />, cust: (p) => <Cust params={p} />,
  settings: () => <Settings />, scanner: (p) => <Scanner params={p} />,
};

function Root() {
  useStore();
  const [ready, setReady] = useState(false);
  const [intro, setIntro] = useState(false);

  useEffect(() => {
    (async () => {
      await loadDB();
      preloadSounds();
      let code = '';
      if (Platform.OS === 'web' && typeof location !== 'undefined' && location.hash.startsWith('#scan=')) code = parseLink(location.hash);
      if (code) setView('scanner', { code }); else setIntro(true);
      setReady(true);
    })();
  }, []);

  /* Android back button */
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (sess.modal) { closeModal(); return true; }
      const v = nav.view;
      if (v === 'gen' || v === 'loading') return true;
      if (v === 'done') { home(); return true; }
      if (v === 'scanner') { endRemote(); if (nav.authed) home(); else setView('login'); return true; }
      if (!nav.authed) { if (v === 'login') return false; setView('login'); return true; }
      if (v === 'dash' && !nav.stack.length) return false;
      back();
      return true;
    });
    return () => h.remove();
  }, []);

  /* Web: browser back, USB/Bluetooth keyboard scanners, install prompt */
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const pop = () => {
      if (sess.modal) return closeModal();
      if (['gen', 'done'].includes(nav.view)) return home();
      if (nav.authed) back();
      return undefined;
    };
    let kb = '', kbAt = 0;
    const key = (e) => {
      if (!nav.authed || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
      const n = Date.now();
      if (n - kbAt > 100) kb = '';
      kbAt = n;
      if (e.key === 'Enter') {
        if (kb.length >= 3 && ['sell', 'cart', 'pick', 'dash'].includes(nav.view)) { e.preventDefault(); scanAdd(kb); }
        kb = '';
      } else if (e.key.length === 1) kb += e.key;
    };
    const bip = (e) => { e.preventDefault(); pwa.evt = e; };
    window.addEventListener('popstate', pop);
    document.addEventListener('keydown', key);
    window.addEventListener('beforeinstallprompt', bip);
    return () => {
      window.removeEventListener('popstate', pop);
      document.removeEventListener('keydown', key);
      window.removeEventListener('beforeinstallprompt', bip);
    };
  }, []);

  let content = <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (ready) {
    if (intro) content = <Intro onDone={() => setIntro(false)} />;
    else {
      const render = VIEWS[nav.view] || VIEWS.login;
      content = <React.Fragment key={nav.view + (nav.params.id || nav.params.code || '')}>{render(nav.params)}</React.Fragment>;
    }
  }
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      {content}
      <ReceiptHost />
      <PeerBridge />
      {sess.modal}
      <Toast />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}
