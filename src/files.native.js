import * as FS from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import * as DocumentPicker from 'expo-document-picker';

async function writeImg(b64, name) {
  const uri = FS.cacheDirectory + name;
  await FS.writeAsStringAsync(uri, b64, { encoding: FS.EncodingType.Base64 });
  return uri;
}
export async function saveText(name, text, mime) {
  const uri = FS.cacheDirectory + name;
  await FS.writeAsStringAsync(uri, text);
  await Sharing.shareAsync(uri, { mimeType: mime, dialogTitle: name, UTI: mime });
  return 'shared';
}
export async function shareImage(b64, name) {
  const uri = await writeImg(b64, name);
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: name });
  return 'shared';
}
export async function saveImage(b64, name) {
  const uri = await writeImg(b64, name);
  try {
    const p = await MediaLibrary.requestPermissionsAsync(true);
    if (p.granted) { await MediaLibrary.saveToLibraryAsync(uri); return 'gallery'; }
  } catch (e) {}
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: name });
  return 'shared';
}
export async function pickJsonText() {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (r.canceled || !r.assets || !r.assets.length) return null;
  return FS.readAsStringAsync(r.assets[0].uri);
}
