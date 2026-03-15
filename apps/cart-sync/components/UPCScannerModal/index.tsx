import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  Dimensions,
  StyleSheet,
  StatusBar,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#166534',
  },
  overlay: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    backgroundColor: '#166534',
    paddingTop: Platform.OS === 'android' ? 10 : 0,
    paddingBottom: isSmallScreen ? 16 : 20,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  headerPattern: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    top: 0,
    left: 0,
  },
  headerCircle: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    zIndex: 2,
  },
  backButton: {
    width: isSmallScreen ? 44 : 50,
    height: isSmallScreen ? 44 : 50,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 12,
  },
  headerTitle: {
    fontSize: isSmallScreen ? 22 : 26,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
    letterSpacing: -0.6,
  },
  headerSubtitle: {
    fontSize: isSmallScreen ? 12 : 13,
    color: 'rgba(255, 255, 255, 0.92)',
    fontWeight: '500',
  },
  placeholder: {
    width: isSmallScreen ? 44 : 50,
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
    borderColor: '#166534',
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
    backgroundColor: '#166534',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modalOverlayWrapper: {
    flex: 1,
    width: '100%',
  },
  modalOverlayBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalOverlayContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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
    backgroundColor: '#166534',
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
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <View style={styles.overlay}>
          {/* Header - Consistent with Settings/Inventory/Dashboard */}
          <View style={styles.header}>
            {/* Decorative Pattern Circles */}
            <View style={styles.headerPattern}>
              <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
              <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
              <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
            </View>
            <View style={styles.headerContent}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <ChevronLeft size={isSmallScreen ? 20 : 24} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
              <View style={styles.headerCenter}>
                <Text style={styles.headerTitle}>Scan Barcode</Text>
                <Text style={styles.headerSubtitle}>Scan UPC to search inventory</Text>
              </View>
              <View style={styles.placeholder} />
            </View>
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
      </SafeAreaView>

      <Modal visible={showManual} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.modalOverlayWrapper}>
          <View style={styles.modalOverlayBg} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlayContent}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
          >
            <TouchableOpacity
              style={styles.modalOverlayContent}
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
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </Modal>
  );
}
