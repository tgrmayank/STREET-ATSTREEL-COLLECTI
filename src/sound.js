import { Vibration, Platform } from 'react-native';
import { Audio } from 'expo-av';
import { flags } from './flags';

const SRC = {
  tap: require('../assets/sounds/tap.wav'),
  add: require('../assets/sounds/add.wav'),
  remove: require('../assets/sounds/remove.wav'),
  scan: require('../assets/sounds/scan.wav'),
  success: require('../assets/sounds/success.wav'),
  error: require('../assets/sounds/error.wav'),
  print: require('../assets/sounds/print.wav'),
  start: require('../assets/sounds/start.wav'),
};
const cache = {};
let modeSet = false;

async function get(name) {
  if (!modeSet) {
    modeSet = true;
    try { await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, shouldDuckAndroid: true }); } catch (e) {}
  }
  if (!cache[name]) cache[name] = Audio.Sound.createAsync(SRC[name], { shouldPlay: false }).then((r) => r.sound);
  return cache[name];
}

export function sfx(name) {
  if (!flags.sound) return;
  get(name).then(async (s) => { await s.setPositionAsync(0); await s.playAsync(); }).catch(() => { delete cache[name]; });
  if (name === 'add' || name === 'scan' || name === 'error') {
    try { Vibration.vibrate(name === 'error' ? [0, 60, 50, 60] : 40); } catch (e) {}
  }
}
export function preloadSounds() { Object.keys(SRC).forEach((n) => get(n).catch(() => {})); }
