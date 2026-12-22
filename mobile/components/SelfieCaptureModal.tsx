import React, { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Camera, CheckCircle2, RefreshCw, X } from 'lucide-react-native';
import { Image } from 'expo-image';
import { Colors, Radius } from '@/theme/tokens';
import { AnimatedButton } from './AnimatedButton';

interface SelfieCaptureModalProps {
  visible: boolean;
  onClose: () => void;
  onCaptured: (uri: string) => void;
}

export function SelfieCaptureModal({ visible, onClose, onCaptured }: SelfieCaptureModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  const handleTakePhoto = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (photo?.uri) setPreviewUri(photo.uri);
    } finally {
      setCapturing(false);
    }
  };

  const handleConfirm = () => {
    if (previewUri) {
      onCaptured(previewUri);
      setPreviewUri(null);
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title}>Face Verification Capture</Text>
          <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close camera">
            <X size={20} color={Colors.text} />
          </Pressable>
        </View>

        <Text style={styles.note}>
          Align your face inside the oval frame. Server-side face matching will be used when enabled on your academy backend.
        </Text>

        {!permission?.granted ? (
          <View style={styles.permBox}>
            <Camera size={42} color={Colors.cyan} />
            <Text style={styles.permTitle}>Camera Permission Needed</Text>
            <Text style={styles.permSub}>Allow front camera access to capture a verification selfie.</Text>
            <AnimatedButton title="Grant Camera Access" onPress={() => requestPermission()} variant="cyan" />
          </View>
        ) : previewUri ? (
          <View style={styles.captureArea}>
            <View style={[styles.oval, { borderColor: Colors.completed }]}>
              <Image source={{ uri: previewUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
            </View>
            <View style={styles.actions}>
              <AnimatedButton
                title="Retake"
                variant="outline"
                icon={<RefreshCw size={16} color={Colors.text} />}
                onPress={() => setPreviewUri(null)}
                style={{ flex: 1 }}
              />
              <AnimatedButton
                title="Use Photo"
                variant="cyan"
                icon={<CheckCircle2 size={16} color={Colors.textDark} />}
                onPress={handleConfirm}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : (
          <View style={styles.captureArea}>
            <View style={styles.oval}>
              <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />
            </View>
            <AnimatedButton
              title={capturing ? 'Capturing...' : 'Capture Selfie'}
              variant="cyan"
              loading={capturing}
              icon={<Camera size={16} color={Colors.textDark} />}
              onPress={handleTakePhoto}
              style={{ width: '100%' }}
            />
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: { color: Colors.text, fontSize: 19, fontWeight: '800' },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 24,
  },
  permBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 20,
  },
  permTitle: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  permSub: { color: Colors.textMuted, fontSize: 13, textAlign: 'center', marginBottom: 8 },
  captureArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  oval: {
    width: 256,
    height: 320,
    borderRadius: 160,
    overflow: 'hidden',
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: Colors.cyan,
    backgroundColor: '#000',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
});
