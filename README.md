# Setup (Node 18+, internet sirf setup/build ke liye)
npm install

## Android APK (free Expo account)
npm i -g eas-cli && eas login && npm run apk

## PC / PWA
npm run web
dist/ folder ko HTTPS hosting par daalo (test: npx serve dist), Chrome me Install dabao.

## Vercel
Is folder ki saari files (zip nahi) GitHub repo ke root me daalo, Vercel me import/redeploy karo. vercel.json build khud chalata hai.
