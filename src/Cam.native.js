import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Btn } from './ui';

const TYPES = ['qr', 'code128', 'code39', 'code93', 'ean13', 'ean8', 'upc_a', 'upc_e', 'itf14', 'codabar', 'pdf417', 'datamatrix'];

export default function Cam({ onCode, onFail }) {
  const [perm, ask] = useCameraPermissions();
  useEffect(() => { if (perm && !perm.granted && perm.canAskAgain) ask(); }, [perm && perm.granted]);
  if (!perm) return <View style={{ height: 80 }} />;
  if (!perm.granted) {
    return (
      <View style={{ padding: 14, backgroundColor: '#000', borderRadius: 6, gap: 10 }}>
        <Text style={{ color: '#fff' }}>Camera permission is needed to scan barcodes.</Text>
        <Btn t="Allow camera" icon="camera" onPress={() => (perm.canAskAgain ? ask() : onFail && onFail(new Error('Enable camera in Settings')))} />
      </View>
    );
  }
  return (
    <View style={{ height: 300, borderRadius: 6, overflow: 'hidden', backgroundColor: '#000' }}>
      <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: TYPES }}
        onBarcodeScanned={(r) => r && r.data && onCode(String(r.data))} onMountError={(e) => onFail && onFail(e)} />
    </View>
  );
}
