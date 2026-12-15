# A1 Street Billing — React Native (Expo) + PWA

Ek hi code se teen cheezein: **Android app (APK)**, **PC/Android PWA (offline)**, aur browser version.
HTML wale app ke saare features isme hain: login, billing counter, barcode scan, cart, cash/online(UPI QR)/udhaar,
bill generate + share + WhatsApp + print + save image, products + photo + barcode label, account book (charts, CSV),
customers + udhaar receive, backup/restore, Bluetooth printer, phone-scanner link, sounds, animations.

Default password: `admin@12300` (Settings me badal lo).

## 1) Pehli baar setup
```bash
npm install
npx expo install --fix      # packages ke versions Expo se match kar deta hai
```

## 2) PC + Android PWA (100% offline)
```bash
npm run build:web           # dist/ folder banta hai (service worker + manifest ke saath)
npm run serve               # test: http://localhost:8080
```
`dist/` ko kisi bhi **https** hosting par daal do (Vercel / Netlify / Cloudflare Pages). `vercel.json` ready hai.
Pehli baar online khol ke ek baar load karo, phir Chrome/Edge me **Install** karo (Settings me bhi Install button aata hai).
Uske baad bina internet ke chalega — data IndexedDB me device par rehta hai.

## 3) Android APK
```bash
npm i -g eas-cli
eas login
npm run apk                 # cloud build, APK link milta hai
```
Ya local build: `npx expo prebuild -p android` phir `cd android && ./gradlew assembleRelease`.
Bluetooth printer ke liye native module hai, isliye **Expo Go me nahi chalega** — APK / dev build use karo.
Dev ke liye: `npx expo run:android` (phone USB debugging ke saath).

## Printer
- **Bluetooth (BLE)**: Android app me Settings → Printers → Connect → list se printer chuno. PC par Chrome/Edge me direct chooser aata hai.
- **RawBT**: classic Bluetooth printer ke liye RawBT app install karo, mode "RawBT app" chuno.
- **Print window**: normal printer / PDF.
- Bill 58mm (384px) ya 80mm (576px) — Settings me chuno.

## Notes
- USB/Bluetooth *keyboard-type* barcode scanner sirf web/PC version me auto kaam karta hai (Android me camera scan use karo).
- Phone scanner link ko internet chahiye (PeerJS). Baaki sab kuch offline hai.
- Backup: Settings → Save backup. Android me share sheet se Drive/Files me save hota hai.
- Data sirf device par hai. App data / browser data clear karne se delete ho jata hai — backup lete raho.

## Structure
- `App.js` — navigation, back button, keyboard scanner
- `src/store.js` — data, cart, billing logic, router
- `src/screens1.js` — login/intro, billing counter, cart, checkout, UPI, bill done
- `src/screens2.js` — products, product form, account book, customers
- `src/screens3.js` — settings, phone scanner, privacy, printer picker
- `src/receipt.js`, `escpos.js`, `printing.js`, `ble.*.js` — bill image + thermal printing
- `src/link*.js`, `peerCore.js` — phone scanner link (web direct, Android via hidden WebView)
- `scripts/postbuild.js`, `public/sw.js`, `public/manifest.json` — PWA offline
