import * as ImagePicker from 'expo-image-picker';
import * as IM from 'expo-image-manipulator';

/* source: 'camera' | 'library'. Returns a data URI (resized) or null if cancelled. */
export async function pickImage(source, max = 420, png = false) {
  const opts = { mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 1, allowsEditing: false };
  let r;
  if (source === 'camera') {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) throw new Error('Camera permission is needed');
    r = await ImagePicker.launchCameraAsync(opts);
  } else {
    r = await ImagePicker.launchImageLibraryAsync(opts);
  }
  if (r.canceled || !r.assets || !r.assets.length) return null;
  const a = r.assets[0];
  const actions = [];
  if (Math.max(a.width, a.height) > max) actions.push({ resize: a.width >= a.height ? { width: max } : { height: max } });
  const o = await IM.manipulateAsync(a.uri, actions, { compress: 0.8, format: png ? IM.SaveFormat.PNG : IM.SaveFormat.JPEG, base64: true });
  return 'data:image/' + (png ? 'png' : 'jpeg') + ';base64,' + o.base64;
}
