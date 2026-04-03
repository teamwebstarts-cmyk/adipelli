import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScanLine, Camera, Images, X } from 'lucide-react-native';
import { purchaseService } from '../../services';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';

type Step = 'pick' | 'preview' | 'processing' | 'done';

type PickedAsset = {
  uri: string;
  base64: string;
  mimeType: string;
};

export type ReceiptScanModalProps = {
  visible: boolean;
  storeId: string | undefined;
  onClose: () => void;
  onCompleted: () => void;
};

export function ReceiptScanModal({ visible, storeId, onClose, onCompleted }: ReceiptScanModalProps) {
  const [step, setStep] = useState<Step>('pick');
  const [asset, setAsset] = useState<PickedAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resultSummary, setResultSummary] = useState<{
    linesParsed: number;
    matchedCatalog: number;
    inventoryAdded: number;
    inventoryUpdated: number;
    manualOnly: number;
  } | null>(null);

  useEffect(() => {
    if (visible) {
      setStep('pick');
      setAsset(null);
      setError(null);
      setResultSummary(null);
    }
  }, [visible]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const pickFromLibrary = useCallback(async () => {
    setError(null);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setError('Photo library access is needed to scan a receipt.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) {
      return;
    }
    const a = res.assets[0];
    if (!a.base64) {
      return;
    }
    setAsset({
      uri: a.uri,
      base64: a.base64,
      mimeType: a.mimeType ?? 'image/jpeg',
    });
    setStep('preview');
  }, []);

  const pickFromCamera = useCallback(async () => {
    setError(null);
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      setError('Camera access is needed to photograph a receipt.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      base64: true,
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) {
      return;
    }
    const a = res.assets[0];
    if (!a.base64) {
      return;
    }
    setAsset({
      uri: a.uri,
      base64: a.base64,
      mimeType: a.mimeType ?? 'image/jpeg',
    });
    setStep('preview');
  }, []);

  const processReceipt = useCallback(async () => {
    if (!storeId || !asset) {
      setError('Missing store or image.');
      return;
    }
    setError(null);
    setStep('processing');
    try {
      const out = await purchaseService.fromReceipt({
        storeId,
        imageBase64: asset.base64,
        mimeType: asset.mimeType,
      });
      setResultSummary(out.summary);
      setStep('done');
      onCompleted();
    } catch (e: any) {
      setStep('preview');
      setError(getUserFriendlyErrorMessage(e) || 'Could not process this receipt.');
    }
  }, [storeId, asset, onCompleted]);

  const finishDone = useCallback(() => {
    handleClose();
  }, [handleClose]);

  if (!visible) {
    return null;
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <LinearGradient colors={['#15803d', '#166534']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={styles.heroRow}>
            <View style={styles.heroTitleBlock}>
              <View style={styles.heroIconWrap}>
                <ScanLine color="#fff" size={22} strokeWidth={2.2} />
              </View>
              <View>
                <Text style={styles.heroTitle}>Receipt scan</Text>
                <Text style={styles.heroSubtitle}>OCR — add purchase and stock</Text>
              </View>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X color="#fff" size={22} strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#B45309" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {step === 'pick' && (
            <>
              <Text style={styles.lead}>
                Take a clear photo of a purchase receipt. We'll read line items, update inventory when products match your catalog, and save everything to purchase history.
              </Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={pickFromLibrary} activeOpacity={0.9}>
                <LinearGradient colors={['#15803d', '#166534']} style={styles.primaryGradient}>
                  <Images color="#fff" size={20} strokeWidth={2} />
                  <Text style={styles.primaryLabel}>Choose from library</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} onPress={pickFromCamera} activeOpacity={0.9}>
                <Camera color="#166534" size={20} strokeWidth={2} />
                <Text style={styles.secondaryLabel}>Take photo</Text>
              </TouchableOpacity>
            </>
          )}

          {step === 'preview' && asset && (
            <>
              <Text style={styles.sectionLabel}>Preview</Text>
              <Image source={{ uri: asset.uri }} style={styles.preview} resizeMode="contain" />
              <View style={styles.previewActions}>
                <TouchableOpacity style={styles.ghostBtn} onPress={() => { setAsset(null); setStep('pick'); }} activeOpacity={0.85}>
                  <Text style={styles.ghostLabel}>Retake</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.primaryBtnFlat} onPress={processReceipt} activeOpacity={0.9}>
                  <Text style={styles.primaryLabelFlat}>Extract items</Text>
                  <Ionicons name="document-text-outline" size={18} color="#fff" />
                </TouchableOpacity>
              </View>
            </>
          )}

          {step === 'processing' && (
            <View style={styles.processingBlock}>
              <ActivityIndicator size="large" color="#166534" />
              <Text style={styles.processingText}>Reading receipt and updating inventory…</Text>
              <Text style={styles.processingHint}>This can take up to a minute.</Text>
            </View>
          )}

          {step === 'done' && resultSummary && (
            <>
              <View style={styles.successCard}>
                <View style={styles.successIconWrap}>
                  <Ionicons name="checkmark-circle" size={40} color="#16a34a" />
                </View>
                <Text style={styles.successTitle}>Purchase saved</Text>
                <Text style={styles.successBody}>
                  {resultSummary.linesParsed} line{resultSummary.linesParsed === 1 ? '' : 's'} from the receipt.{' '}
                  {resultSummary.matchedCatalog} matched your catalog
                  {resultSummary.manualOnly > 0
                    ? `; ${resultSummary.manualOnly} saved as name/price only (not in catalog).`
                    : '.'}
                </Text>
                <View style={styles.statGrid}>
                  <View style={styles.statCell}>
                    <Text style={styles.statVal}>{resultSummary.inventoryAdded}</Text>
                    <Text style={styles.statLbl}>New in inventory</Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={styles.statVal}>{resultSummary.inventoryUpdated}</Text>
                    <Text style={styles.statLbl}>Stock increased</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity style={styles.primaryBtn} onPress={finishDone} activeOpacity={0.9}>
                <LinearGradient colors={['#15803d', '#166534']} style={styles.primaryGradient}>
                  <Text style={styles.primaryLabel}>Done</Text>
                </LinearGradient>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F9FAFB' },
  hero: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 12 : 8,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroTitleBlock: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#fff', letterSpacing: -0.3 },
  heroSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  body: { flex: 1 },
  bodyContent: { padding: 20, paddingBottom: 40 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  errorText: { flex: 1, color: '#92400E', fontSize: 14, lineHeight: 20 },
  lead: {
    fontSize: 15,
    lineHeight: 22,
    color: '#4B5563',
    marginBottom: 20,
  },
  primaryBtn: { borderRadius: 14, overflow: 'hidden', marginBottom: 12 },
  primaryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  primaryLabel: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#166534',
  },
  secondaryLabel: { color: '#166534', fontSize: 16, fontWeight: '700' },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#6B7280', marginBottom: 10, letterSpacing: 0.5 },
  preview: {
    width: '100%',
    height: 320,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    marginBottom: 16,
  },
  previewActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ghostBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  ghostLabel: { fontSize: 15, fontWeight: '600', color: '#374151' },
  primaryBtnFlat: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#166534',
  },
  primaryLabelFlat: { color: '#fff', fontSize: 15, fontWeight: '700' },
  processingBlock: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  processingText: { fontSize: 16, fontWeight: '600', color: '#374151', textAlign: 'center' },
  processingHint: { fontSize: 14, color: '#9CA3AF', textAlign: 'center' },
  successCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  successIconWrap: { alignItems: 'center', marginBottom: 12 },
  successTitle: { fontSize: 20, fontWeight: '800', color: '#111827', textAlign: 'center', marginBottom: 8 },
  successBody: { fontSize: 15, lineHeight: 22, color: '#6B7280', textAlign: 'center', marginBottom: 20 },
  statGrid: { flexDirection: 'row', gap: 12 },
  statCell: {
    flex: 1,
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  statVal: { fontSize: 22, fontWeight: '800', color: '#166534' },
  statLbl: { fontSize: 12, color: '#6B7280', marginTop: 4, textAlign: 'center' },
});
