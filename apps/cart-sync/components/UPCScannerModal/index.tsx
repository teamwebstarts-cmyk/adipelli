import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { X } from 'lucide-react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: isSmallScreen ? 18 : 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
    minHeight: 300,
  },
  camera: {
    flex: 1,
    minHeight: 300,
  },
  scanFrame: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 250,
    height: 120,
    marginLeft: -125,
    marginTop: -60,
  },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: '#7C3AED',
  },
  cornerTopLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  cornerTopRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  cornerBottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  cornerBottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  instruction: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  instructionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  bottomBar: {
    padding: 16,
    paddingBottom: 34,
    backgroundColor: '#000000',
  },
  manualButton: {
    backgroundColor: '#374151',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  manualButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  permissionWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  permissionText: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 16,
  },
  permissionButton: {
    backgroundColor: '#7C3AED',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  manualModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '90%',
    maxWidth: 340,
    alignSelf: 'center',
  },
  manualTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  manualSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  manualInput: {
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    color: '#111827',
    textAlign: 'center',
    marginBottom: 20,
  },
  manualRow: {
    flexDirection: 'row',
    gap: 12,
  },
  manualCancel: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  manualCancelText: { fontSize: 16, fontWeight: '600', color: '#374151' },
  manualSubmit: {
    flex: 1,
    backgroundColor: '#7C3AED',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  manualSubmitText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
});

type Props = {
  visible: boolean;
  onClose: () => void;
  onScanned: (upc: string) => void;
};

export function UPCScannerModal({ visible, onClose, onScanned }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [showManual, setShowManual] = useState(false);
  const [manualCode, setManualCode] = useState('');

  const handleBarcodeScanned = ({ data }: { type: string; data: string }) => {
    const trimmed = (data || '').trim();
    if (trimmed) {
      onScanned(trimmed);
      onClose();
    }
  };

  const handleManualSubmit = () => {
    const code = manualCode.trim();
    if (code) {
      onScanned(code);
      setManualCode('');
      setShowManual(false);
      onClose();
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Scan UPC / Barcode</Text>
          <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.8}>
            <X size={22} color="#FFFFFF" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {permission === null ? (
          <View style={styles.permissionWrap}>
            <Text style={styles.permissionText}>Requesting camera access...</Text>
          </View>
        ) : !permission.granted ? (
          <View style={styles.permissionWrap}>
            <Text style={styles.permissionText}>Camera access is needed to scan barcodes</Text>
            <TouchableOpacity style={styles.permissionButton} onPress={() => requestPermission()}>
              <Text style={styles.permissionButtonText}>Grant Permission</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.cameraContainer}>
              <CameraView
                style={styles.camera}
                onBarcodeScanned={handleBarcodeScanned}
                barcodeScannerSettings={{
                  barcodeTypes: [
                    'upc_a',
                    'upc_e',
                    'ean13',
                    'ean8',
                    'codabar',
                    'code128',
                    'code39',
                    'code93',
                    'itf14',
                  ],
                }}
              />
              <View style={styles.scanFrame}>
                <View style={[styles.corner, styles.cornerTopLeft]} />
                <View style={[styles.corner, styles.cornerTopRight]} />
                <View style={[styles.corner, styles.cornerBottomLeft]} />
                <View style={[styles.corner, styles.cornerBottomRight]} />
              </View>
              <View style={styles.instruction}>
                <Text style={styles.instructionText}>Align barcode within the frame</Text>
              </View>
            </View>
            <View style={styles.bottomBar}>
              <TouchableOpacity style={styles.manualButton} onPress={() => setShowManual(true)}>
                <Text style={styles.manualButtonText}>Enter UPC manually</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      <Modal visible={showManual} transparent animationType="fade">
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 }}
          activeOpacity={1}
          onPress={() => setShowManual(false)}
        >
          <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()} style={styles.manualModal}>
            <Text style={styles.manualTitle}>Enter UPC / Barcode</Text>
            <Text style={styles.manualSubtitle}>Type the number to search</Text>
            <TextInput
              style={styles.manualInput}
              value={manualCode}
              onChangeText={setManualCode}
              placeholder="e.g. 036000291452"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              autoFocus
            />
            <View style={styles.manualRow}>
              <TouchableOpacity style={styles.manualCancel} onPress={() => setShowManual(false)}>
                <Text style={styles.manualCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.manualSubmit} onPress={handleManualSubmit}>
                <Text style={styles.manualSubmitText}>Search</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </Modal>
  );
}
