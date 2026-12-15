/* Android / iOS: one JSON file in the app's private folder (no size limit like AsyncStorage). */
import * as FS from 'expo-file-system';
const FILE = FS.documentDirectory + 'a1db.json';
const TMP = FS.documentDirectory + 'a1db.tmp';
export async function loadRaw() {
  try {
    for (const f of [FILE, TMP]) {
      const info = await FS.getInfoAsync(f);
      if (info.exists) {
        try { return JSON.parse(await FS.readAsStringAsync(f)); } catch (e) {}
      }
    }
  } catch (e) {}
  return null;
}
export async function saveRaw(json) {
  await FS.writeAsStringAsync(TMP, json);
  await FS.deleteAsync(FILE, { idempotent: true });
  await FS.moveAsync({ from: TMP, to: FILE });
}
