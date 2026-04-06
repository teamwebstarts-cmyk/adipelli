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
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ScanLine,
  Camera,
  Images,
  X,
  Medal,
  Sparkles,
  CheckCircle2,
  FileImage,
  Loader2,
  AlertCircle,
} from 'lucide-react-native';
import type { TaskLevel } from '@adipeli/shared-types/src/task';
import { purchaseRewardsService } from '../../services';

type Step = 'pick' | 'preview' | 'processing' | 'done';

type PickedAsset = {
  uri: string;
  base64: string;
  mimeType: string;
};

export type ReceiptScanModalProps = {
  visible: boolean;
  rewardsTier: TaskLevel;
  onClose: () => void;
  onCompleted: () => void;
};

const TIER_LABEL: Record<TaskLevel, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
};

const TIER_CHIP: Record<TaskLevel, { bg: string; text: string }> = {
  bronze: { bg: 'rgba(254, 243, 199, 0.95)', text: '#92400E' },
  silver: { bg: 'rgba(241, 245, 249, 0.95)', text: '#334155' },
  gold: { bg: 'rgba(254, 249, 195, 0.95)', text: '#854D0E' },
};

const HEADER_GRADIENT: [string, string, string] = ['#022C22', '#064E3B', '#166534'];

function friendlyError(e: unknown): string {
  const err = e as { response?: { data?: { message?: string } }; message?: string };
  return err?.response?.data?.message || err?.message || 'Could not process this receipt.';
}

export function ReceiptScanModal({ visible, rewardsTier, onClose, onCompleted }: ReceiptScanModalProps) {
  const [step, setStep] = useState<Step>('pick');
  const [asset, setAsset] = useState<PickedAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cashbackCredited, setCashbackCredited] = useState<number | null>(null);

  useEffect(() => {
    if (visible) {
      setStep('pick');
      setAsset(null);
      setError(null);
      setCashbackCredited(null);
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
    if (!asset) {
      setError('Missing image.');
      return;
    }
    setError(null);
    setStep('processing');
    try {
      const out = await purchaseRewardsService.fromReceiptRewards({
        imageBase64: asset.base64,
        mimeType: asset.mimeType,
        rewardsTier,
      });
      setCashbackCredited(out.summary.cashbackCredited);
      setStep('done');
      onCompleted();
    } catch (e: unknown) {
      setStep('preview');
      setError(friendlyError(e));
    }
  }, [asset, rewardsTier, onCompleted]);

  const finishDone = useCallback(() => {
    handleClose();
  }, [handleClose]);

  if (!visible) {
    return null;
  }

  const tierChip = TIER_CHIP[rewardsTier];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      {...(Platform.OS === 'ios' ? { presentationStyle: 'pageSheet' as const } : {})}
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <LinearGradient colors={HEADER_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerGradient}>
          <View style={styles.headerGlow} />
          <View style={styles.headerGlow2} />
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconBadge}>
                <ScanLine color="#FFFFFF" size={20} strokeWidth={2.2} />
              </View>
              <View style={styles.headerTitleCol}>
                <Text style={styles.headerTitle}>Scan receipt</Text>
                <Text style={styles.headerSubtitle}>Credits apply to your {TIER_LABEL[rewardsTier]} balance</Text>
                <View style={[styles.tierChip, { backgroundColor: tierChip.bg }]}>
                  <Medal size={12} color={tierChip.text} strokeWidth={2.4} />
                  <Text style={[styles.tierChipText, { color: tierChip.text }]}>{TIER_LABEL[rewardsTier]}</Text>
                </View>
              </View>
            </View>
            <Pressable
              onPress={handleClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <X color="#FFFFFF" size={20} strokeWidth={2.2} />
            </Pressable>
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
              <View style={styles.errorIconWrap}>
                <AlertCircle size={20} color="#B45309" strokeWidth={2.2} />
              </View>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {step === 'pick' && (
            <>
              <LinearGradient colors={['#ECFDF5', '#D1FAE5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.introCard}>
                <View style={styles.introIconRing}>
                  <LinearGradient colors={['#166534', '#15803D']} style={styles.introIconInner}>
                    <Sparkles size={22} color="#FFFFFF" strokeWidth={2.2} />
                  </LinearGradient>
                </View>
                <View style={styles.introCopy}>
                  <Text style={styles.introKicker}>Tips for a clean scan</Text>
                  <Text style={styles.introLead}>
                    Use good light, keep the full receipt in frame, and avoid heavy blur. We read line items and add cash back
                    to your {TIER_LABEL[rewardsTier]} tier — nothing changes store inventory.
                  </Text>
                </View>
              </LinearGradient>

              <Text style={styles.sectionHeading}>Add a photo</Text>

              <TouchableOpacity style={styles.optionCardPrimary} onPress={pickFromLibrary} activeOpacity={0.9}>
                <LinearGradient colors={['#166534', '#15803D', '#22C55E']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.optionCardPrimaryInner}>
                  <View style={styles.optionIconLight}>
                    <Images color="#166534" size={24} strokeWidth={2} />
                  </View>
                  <View style={styles.optionTextCol}>
                    <Text style={styles.optionTitleLight}>Choose from library</Text>
                    <Text style={styles.optionSubLight}>Pick an existing receipt photo</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.9)" />
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={styles.optionCardOutline} onPress={pickFromCamera} activeOpacity={0.9}>
                <View style={styles.optionIconGreen}>
                  <Camera color="#166534" size={24} strokeWidth={2} />
                </View>
                <View style={styles.optionTextCol}>
                  <Text style={styles.optionTitleDark}>Take photo</Text>
                  <Text style={styles.optionSubDark}>Use your camera now</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </>
          )}

          {step === 'preview' && asset && (
            <>
              <View style={styles.previewHeader}>
                <FileImage size={18} color="#166534" strokeWidth={2.2} />
                <Text style={styles.previewHeaderText}>Review your photo</Text>
              </View>
              <View style={styles.previewFrame}>
                <Image source={{ uri: asset.uri }} style={styles.preview} resizeMode="contain" />
              </View>
              <View style={styles.previewActions}>
                <TouchableOpacity
                  style={styles.ghostBtn}
                  onPress={() => {
                    setAsset(null);
                    setStep('pick');
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.ghostLabel}>Choose again</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.extractBtn} onPress={processReceipt} activeOpacity={0.9}>
                  <LinearGradient colors={['#166534', '#15803D']} style={styles.extractGradient}>
                    <Text style={styles.extractLabel}>Extract & credit</Text>
                    <Ionicons name="document-text-outline" size={18} color="#fff" />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </>
          )}

          {step === 'processing' && (
            <View style={styles.processingCard}>
              <LinearGradient colors={['#DCFCE7', '#ECFDF5']} style={styles.processingIconRing}>
                <ActivityIndicator size="large" color="#166534" />
              </LinearGradient>
              <Text style={styles.processingTitle}>Reading your receipt</Text>
              <Text style={styles.processingText}>We are extracting totals and line items. This can take up to a minute.</Text>
              <View style={styles.processingHintRow}>
                <Loader2 size={14} color="#64748B" strokeWidth={2.2} />
                <Text style={styles.processingHint}>Stay on this screen</Text>
              </View>
            </View>
          )}

          {step === 'done' && cashbackCredited != null && (
            <>
              <LinearGradient colors={['#F0FDF4', '#FFFFFF']} style={styles.successShell}>
                <View style={styles.successIconRing}>
                  <LinearGradient colors={['#16A34A', '#15803D']} style={styles.successIconInner}>
                    <CheckCircle2 size={36} color="#FFFFFF" strokeWidth={2.4} />
                  </LinearGradient>
                </View>
                <Text style={styles.successTitle}>
                  {cashbackCredited > 0 ? 'Cash back added' : 'Receipt saved'}
                </Text>
                {cashbackCredited > 0 ? (
                  <View style={styles.amountPill}>
                    <Text style={styles.amountPillLabel}>Credited</Text>
                    <Text style={styles.amountPillValue}>${cashbackCredited.toFixed(2)}</Text>
                  </View>
                ) : null}
                <Text style={styles.successBody}>
                  {rewardsTier === 'bronze' ? (
                    cashbackCredited > 0 ? (
                      <>
                        We added this to your Bronze balance (0.8% of your qualifying daily total — once per UTC day when you
                        hit 10 receipts or $200 spend that day).
                      </>
                    ) : (
                      <>
                        Bronze cash back runs once per UTC day when you reach <Text style={styles.successEm}>10 receipts</Text> or{' '}
                        <Text style={styles.successEm}>$200</Text> total spend that day (0.8% of that day’s total). Your receipt is
                        in Digital receipts.
                      </>
                    )
                  ) : rewardsTier === 'silver' ? (
                    cashbackCredited > 0 ? (
                      <>
                        We added this to your Silver balance (1% of your qualifying daily total — once per UTC day when you hit
                        15 receipts or $300 spend).
                      </>
                    ) : (
                      <>
                        Silver cash back runs once per UTC day when you reach <Text style={styles.successEm}>15 receipts</Text> or{' '}
                        <Text style={styles.successEm}>$300</Text> spend (1% of that day’s total). Your receipt is in Digital
                        receipts.
                      </>
                    )
                  ) : cashbackCredited > 0 ? (
                    <>
                      We added this to your Gold balance (1.2% of your qualifying daily total — once per UTC day when you hit 20
                      receipts or $400 spend).
                    </>
                  ) : (
                    <>
                      Gold cash back runs once per UTC day when you reach <Text style={styles.successEm}>20 receipts</Text> or{' '}
                      <Text style={styles.successEm}>$400</Text> spend (1.2% of that day’s total). Your receipt is in Digital
                      receipts.
                    </>
                  )}
                </Text>
              </LinearGradient>

              <TouchableOpacity style={styles.doneBtnWrap} onPress={finishDone} activeOpacity={0.9}>
                <LinearGradient colors={['#166534', '#15803D', '#22C55E']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.doneBtn}>
                  <Text style={styles.doneBtnText}>Done</Text>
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
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  headerGradient: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 18,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    overflow: 'hidden',
    shadowColor: '#022C22',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  headerGlow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -55,
    right: -40,
  },
  headerGlow2: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    bottom: -25,
    left: -15,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.35)',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 1,
    minWidth: 0,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  headerIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  headerTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.35,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.88)',
    marginTop: 3,
    lineHeight: 16,
    flexShrink: 1,
  },
  tierChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 11,
    marginTop: 8,
  },
  tierChipText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    flexShrink: 0,
  },
  closeBtnPressed: {
    opacity: 0.85,
  },
  body: { flex: 1 },
  bodyContent: { padding: 14, paddingBottom: 36 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#FFFBEB',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
    overflow: 'hidden',
  },
  errorIconWrap: {
    marginTop: 1,
    flexShrink: 0,
  },
  errorText: {
    flex: 1,
    minWidth: 0,
    color: '#92400E',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  introCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(22, 101, 52, 0.12)',
    overflow: 'hidden',
    minWidth: 0,
  },
  introIconRing: {
    flexShrink: 0,
    shadowColor: '#064E3B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  introIconInner: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introCopy: {
    flex: 1,
    minWidth: 0,
  },
  introKicker: {
    fontSize: 11,
    fontWeight: '800',
    color: '#166534',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  introLead: {
    fontSize: 14,
    fontWeight: '600',
    color: '#14532D',
    lineHeight: 21,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginLeft: 2,
  },
  optionCardPrimary: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 10,
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  optionCardPrimaryInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 12,
    minWidth: 0,
  },
  optionIconLight: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionTextCol: {
    flex: 1,
    minWidth: 0,
  },
  optionTitleLight: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  optionSubLight: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.88)',
    marginTop: 2,
  },
  optionCardOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 12,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    marginBottom: 8,
    minWidth: 0,
  },
  optionIconGreen: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionTitleDark: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  optionSubDark: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  previewHeaderText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  previewFrame: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginBottom: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  preview: {
    width: '100%',
    height: 300,
    backgroundColor: '#F1F5F9',
  },
  previewActions: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    minWidth: 0,
  },
  ghostBtn: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostLabel: { fontSize: 15, fontWeight: '700', color: '#475569' },
  extractBtn: {
    flex: 1.35,
    minWidth: 0,
    borderRadius: 14,
    overflow: 'hidden',
  },
  extractGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  extractLabel: { color: '#fff', fontSize: 15, fontWeight: '800' },
  processingCard: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 8,
  },
  processingIconRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  processingTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  processingText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 14,
    maxWidth: 320,
  },
  processingHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  processingHint: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  successShell: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    overflow: 'hidden',
  },
  successIconRing: {
    alignItems: 'center',
    marginBottom: 14,
  },
  successIconInner: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: -0.4,
  },
  amountPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#86EFAC',
    marginBottom: 14,
  },
  amountPillLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#166534',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  amountPillValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#15803D',
    letterSpacing: -0.5,
  },
  successBody: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
    textAlign: 'center',
    fontWeight: '500',
  },
  successEm: {
    fontWeight: '800',
    color: '#0F172A',
  },
  doneBtnWrap: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  doneBtn: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
