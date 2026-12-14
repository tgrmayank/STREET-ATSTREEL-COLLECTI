# Setup (Node 18+, internet sirf setup/build ke liye)
npm install
npx expo install react react-native react-dom react-native-web @expo/metro-runtime @react-native-async-storage/async-storage expo-notifications

## Android APK (free Expo account)
npm i -g eas-cli && eas login && npm run apk

## PC / PWA
npm run web
dist/ folder ko HTTPS hosting par daalo (test: npx serve dist), Chrome me Install dabao.
