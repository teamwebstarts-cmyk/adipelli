import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Pressable,
  StatusBar,
  ImageBackground,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Rect, Stop } from 'react-native-svg';
import {
  X,
  Medal,
  CheckCircle2,
  FileImage,
  Loader2,
  AlertCircle,
} from 'lucide-react-native';
import type { TaskLevel } from '@adipeli/shared-types/src/task';
import { purchaseRewardsService } from '../../services';
import { invalidateCoinCaches } from '@/hooks/useDisplayCoinBalance';
import { buildPromoEarningsToastMessage } from '@/utils/promoEarningsToast';
import { mapReceiptScanUserMessage } from '@/utils/receiptScanUserError';
import Toast from '@/components/Toast';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FIGMA_FONT } from '@/theme/fonts';
import { REWARDS_ICONS, REWARDS_IMAGES, REWARDS_SHARED_LAYOUT } from './shared/rewardsSharedAssets';

type Step = 'pick' | 'preview' | 'processing' | 'done';

type PickedAsset = {
  uri: string;
  base64: string;
  mimeType: string;
};

export type ReceiptScanFlowProps = {
  rewardsTier: TaskLevel;
  onClose: () => void;
  /** Called when the receipt is processed successfully (before the user taps Done). */
  onScanSuccess?: () => void;
};

const TIER_LABEL: Record<TaskLevel, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
};

function friendlyError(e: unknown): string {
  const err = e as { response?: { data?: { message?: string } }; message?: string };
  const raw = err?.response?.data?.message || err?.message;
  if (__DEV__ && raw) {
    console.warn('[ReceiptScan] scan failed:', raw);
  }
  return mapReceiptScanUserMessage(raw);
}

export function ReceiptScanFlow({ rewardsTier, onClose, onScanSuccess }: ReceiptScanFlowProps) {
  const insets = useSafeAreaInsets();
  const { u, screenWidth, screenHeight } = useFigmaScale(REWARDS_SHARED_LAYOUT.frameWidth);
  const cameraRef = useRef<CameraView>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [step, setStep] = useState<Step>('pick');
  const [asset, setAsset] = useState<PickedAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cashbackCredited, setCashbackCredited] = useState<number | null>(null);
  const [promoToast, setPromoToast] = useState<{
    visible: boolean;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  }>({ visible: false, message: '', type: 'success' });
  const [torchOn, setTorchOn] = useState(false);
  const [barActive, setBarActive] = useState(false);

  const HelpIcon = REWARDS_ICONS.help;
  const cameraReady = !!cameraPermission?.granted;

  useEffect(() => {
    if (step !== 'pick' || cameraPermission?.granted) return;
    if (cameraPermission?.canAskAgain !== false) {
      void requestCameraPermission();
    }
  }, [step, cameraPermission, requestCameraPermission]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const pickFromCamera = useCallback(async () => {
    setError(null);
    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) {
        setError('Allow camera to scan receipts.');
        return;
      }
    }
    try {
      const photo = await cameraRef.current?.takePictureAsync({
        base64: true,
        quality: 0.85,
      });
      if (!photo?.uri || !photo.base64) {
        setError('Could not capture image.');
        return;
      }
      setBarActive(true);
      setAsset({
        uri: photo.uri,
        base64: photo.base64,
        mimeType: 'image/jpeg',
      });
      setStep('preview');
    } catch (e: unknown) {
      setError(friendlyError(e));
    }
  }, [cameraPermission, requestCameraPermission]);

  const pickFromGallery = useCallback(async () => {
    setError(null);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        setError('Allow gallery access to scan receipts.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        base64: true,
        quality: 0.85,
      });
      if (res.canceled || !res.assets?.[0]) {
        return;
      }
      const a = res.assets[0];
      if (!a.base64) {
        setError('Could not read image data.');
        return;
      }
      setAsset({
        uri: a.uri,
        base64: a.base64,
        mimeType: a.mimeType ?? 'image/jpeg',
      });
      setBarActive(true);
      setStep('preview');
    } catch (e: unknown) {
      setError(friendlyError(e));
    }
  }, []);

  const processReceipt = useCallback(async () => {
    if (!asset) {
      setError('Missing image.');
      return;
    }
    setError(null);
    setBarActive(true);
    setStep('processing');
    try {
      const out = await purchaseRewardsService.fromReceiptRewards({
        imageBase64: asset.base64,
        mimeType: asset.mimeType,
        rewardsTier,
      });
      setCashbackCredited(out.summary.cashbackCredited);
      const toastMessage = buildPromoEarningsToastMessage(out.summary.promoEarnings);
      if (toastMessage) {
        setPromoToast({ visible: true, message: toastMessage, type: 'success' });
      }
      invalidateCoinCaches();
      setStep('done');
      onScanSuccess?.();
    } catch (e: unknown) {
      setBarActive(false);
      setStep('preview');
      setError(friendlyError(e));
    }
  }, [asset, rewardsTier, onScanSuccess]);

  const finishDone = useCallback(() => {
    handleClose();
  }, [handleClose]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: '#000000',
        },
        overlayTop: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: u(74) + insets.top,
          backgroundColor: 'rgba(0,0,0,0.48)',
          zIndex: 2,
        },
        overlaySideLeft: {
          position: 'absolute',
          top: u(74) + insets.top,
          left: 0,
          width: u(14),
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.48)',
          zIndex: 2,
        },
        overlaySideRight: {
          position: 'absolute',
          top: u(74) + insets.top,
          right: 0,
          width: u(15),
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.48)',
          zIndex: 2,
        },
        topControls: {
          position: 'absolute',
          top: insets.top + u(35),
          left: u(22),
          right: u(22),
          zIndex: 3,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        roundButton: {
          width: u(35),
          height: u(35),
          borderRadius: u(20),
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
        },
        topRightGroup: {
          flexDirection: 'row',
          gap: u(10),
        },
        bottomControls: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: insets.bottom + u(110),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: u(40),
          zIndex: 3,
        },
        galleryButton: {
          width: u(50),
          height: u(50),
          borderRadius: u(25),
          backgroundColor: 'rgba(255,255,255,0.2)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.4)',
          alignItems: 'center',
          justifyContent: 'center',
        },
        statusBar: {
          position: 'absolute',
          left: (screenWidth - u(234)) / 2,
          bottom: insets.bottom + u(46),
          width: u(234),
          height: u(40),
          zIndex: 3,
          borderRadius: u(20),
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: u(14),
          gap: u(8),
        },
        statusBarIdle: {
          backgroundColor: 'rgba(0,0,0,0.7)',
        },
        statusBarActive: {
          backgroundColor: 'rgba(34, 197, 94, 0.88)',
        },
        statusBarDot: {
          width: u(10),
          height: u(10),
          borderRadius: u(5),
          backgroundColor: '#ffffff',
        },
        statusBarText: {
          flex: 1,
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(11),
          color: '#ffffff',
        },
        permissionOverlay: {
          ...StyleSheet.absoluteFillObject,
          zIndex: 5,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(0,0,0,0.55)',
          paddingHorizontal: u(32),
        },
        permissionTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(18),
          color: '#ffffff',
          textAlign: 'center',
          marginBottom: u(8),
        },
        permissionBody: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          color: 'rgba(255,255,255,0.85)',
          textAlign: 'center',
          lineHeight: u(20),
          marginBottom: u(20),
        },
        permissionBtn: {
          backgroundColor: '#FE5200',
          borderRadius: u(13),
          paddingHorizontal: u(24),
          paddingVertical: u(14),
        },
        permissionBtnText: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(15),
          color: '#ffffff',
        },
        previewContainer: {
          flex: 1,
          backgroundColor: '#F1F5F9',
        },
        previewHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: u(16),
          paddingTop: insets.top + u(12),
          paddingBottom: u(16),
          backgroundColor: '#ffffff',
          borderBottomWidth: 1,
          borderBottomColor: '#E2E8F0',
        },
        previewHeaderTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(18),
          color: '#0F172A',
        },
        previewCloseBtn: {
          padding: u(4),
        },
        previewBody: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: u(16),
        },
        previewFrame: {
          width: '100%',
          height: '80%',
          borderRadius: u(16),
          overflow: 'hidden',
          backgroundColor: '#E2E8F0',
          borderWidth: 1,
          borderColor: '#CBD5E1',
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 2,
        },
        previewImage: {
          width: '100%',
          height: '100%',
        },
        previewActions: {
          flexDirection: 'row',
          paddingHorizontal: u(16),
          paddingBottom: insets.bottom + u(20),
          gap: u(12),
        },
        ghostBtn: {
          flex: 1,
          height: u(54),
          borderRadius: u(13),
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#CBD5E1',
          alignItems: 'center',
          justifyContent: 'center',
        },
        ghostLabel: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(15),
          color: '#475569',
        },
        submitBtnWrap: {
          flex: 1.5,
          borderRadius: u(13),
          overflow: 'hidden',
        },
        submitBtn: {
          height: u(54),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: u(8),
        },
        submitLabel: {
          fontFamily: FIGMA_FONT.semibold,
          color: '#FFFFFF',
          fontSize: u(15),
        },
        processingCard: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: u(24),
          backgroundColor: '#FFFFFF',
        },
        processingIconRing: {
          width: u(88),
          height: u(88),
          borderRadius: u(44),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFE6D5',
          marginBottom: u(20),
        },
        processingTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(20),
          color: '#0F172A',
          textAlign: 'center',
          marginBottom: u(8),
        },
        processingText: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          color: '#64748B',
          textAlign: 'center',
          lineHeight: u(21),
          marginBottom: u(20),
        },
        processingHintRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(6),
        },
        processingHint: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(12),
          color: '#64748B',
        },
        successScreen: {
          flex: 1,
          backgroundColor: '#FFFFFF',
          paddingHorizontal: u(16),
          paddingTop: insets.top + u(40),
          justifyContent: 'center',
        },
        successShell: {
          borderRadius: u(20),
          padding: u(24),
          marginBottom: u(24),
          borderWidth: 1,
          borderColor: '#FFE6D5',
          overflow: 'hidden',
          alignItems: 'center',
        },
        successIconRing: {
          alignItems: 'center',
          marginBottom: u(16),
        },
        successIconInner: {
          width: u(72),
          height: u(72),
          borderRadius: u(36),
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#FE5200',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 4,
        },
        successTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(22),
          color: '#0F172A',
          textAlign: 'center',
          marginBottom: u(12),
        },
        amountPill: {
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'baseline',
          gap: u(8),
          backgroundColor: '#FFF5F0',
          paddingHorizontal: u(16),
          paddingVertical: u(10),
          borderRadius: u(14),
          borderWidth: 1,
          borderColor: '#FFE6D5',
          marginBottom: u(16),
        },
        amountPillLabel: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(12),
          color: '#FE5200',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        },
        amountPillValue: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(24),
          color: '#FE5200',
        },
        successBody: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(14),
          lineHeight: u(22),
          color: '#475569',
          textAlign: 'center',
        },
        successEm: {
          fontFamily: FIGMA_FONT.semibold,
          color: '#0F172A',
        },
        doneBtnWrap: {
          borderRadius: u(14),
          overflow: 'hidden',
          marginBottom: insets.bottom + u(20),
        },
        doneBtn: {
          height: u(60),
          alignItems: 'center',
          justifyContent: 'center',
        },
        doneBtnText: {
          fontFamily: FIGMA_FONT.semibold,
          color: '#FFFFFF',
          fontSize: u(16),
          letterSpacing: 0.3,
        },
        errorBanner: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: u(12),
          backgroundColor: '#FFFBEB',
          borderRadius: u(14),
          padding: u(14),
          margin: u(16),
          borderWidth: 1,
          borderColor: '#FDE68A',
        },
        errorIconWrap: {
          marginTop: u(1),
        },
        errorText: {
          flex: 1,
          color: '#92400E',
          fontSize: u(14),
          lineHeight: u(20),
          fontFamily: FIGMA_FONT.semibold,
        },
      }),
    [screenWidth, screenHeight, u, insets.top, insets.bottom]
  );

  return (
    <View style={{ flex: 1 }}>
      {step === 'pick' && (
        <View style={styles.root}>
          <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
          {cameraReady ? (
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torchOn}
            />
          ) : (
            <ImageBackground
              source={REWARDS_IMAGES.receiptScanBg}
              style={{ width: screenWidth, height: screenHeight }}
              resizeMode="cover"
            />
          )}

          <View style={styles.overlayTop} />
          <View style={styles.overlaySideLeft} />
          <View style={styles.overlaySideRight} />

          {!cameraReady && (
            <View style={styles.permissionOverlay}>
              <Text style={styles.permissionTitle}>Camera access needed</Text>
              <Text style={styles.permissionBody}>
                Allow camera access to scan receipts on this screen. We only use it while you capture a receipt.
              </Text>
              <Pressable
                style={styles.permissionBtn}
                onPress={() => void requestCameraPermission()}
                accessibilityRole="button"
                accessibilityLabel="Allow camera access"
              >
                <Text style={styles.permissionBtnText}>Allow Camera</Text>
              </Pressable>
            </View>
          )}

          {error ? (
            <View style={[styles.errorBanner, { position: 'absolute', top: insets.top + u(80), left: 0, right: 0, zIndex: 4 }]}>
              <View style={styles.errorIconWrap}>
                <AlertCircle size={20} color="#B45309" strokeWidth={2.2} />
              </View>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.topControls}>
            <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Close scanner"
            >
              <Svg width={u(35)} height={u(35)} viewBox="0 0 35 35" fill="none">
                <Rect x="0.5" y="0.5" width="34" height="34" rx="17" fill="url(#paint0_linear_855)" stroke="url(#paint1_linear_855)" />
                <Path d="M18.8425 17.4996L22.9171 21.5742C23.2878 21.9449 23.2878 22.5455 22.9171 22.9163C22.5463 23.287 21.9457 23.287 21.5749 22.9163L17.5004 18.8417L13.4258 22.9163C13.0551 23.287 12.4545 23.287 12.0837 22.9163C11.713 22.5455 11.713 21.9449 12.0837 21.5742L16.1583 17.4996L12.0837 13.4251C11.713 13.0543 11.713 12.4537 12.0837 12.0829C12.2691 11.8976 12.5119 11.8049 12.7548 11.8049C12.9976 11.8049 13.2405 11.8976 13.4258 12.0829L17.5004 16.1575L21.5749 12.0829C21.7603 11.8976 22.0032 11.8049 22.246 11.8049C22.4888 11.8049 22.7317 11.8976 22.9171 12.0829C23.2878 12.4537 23.2878 13.0543 22.9171 13.4251L18.8425 17.4996Z" fill="black" />
                <Defs>
                  <SvgLinearGradient id="paint0_linear_855" x1="17.5" y1="-0.000488281" x2="17.5" y2="34.9995" gradientUnits="userSpaceOnUse">
                    <Stop stopColor="white" />
                    <Stop offset={1} stopColor="white" />
                  </SvgLinearGradient>
                  <SvgLinearGradient id="paint1_linear_855" x1="17.5" y1="-0.000488281" x2="17.5" y2="34.9995" gradientUnits="userSpaceOnUse">
                    <Stop stopColor="white" />
                    <Stop offset={1} stopColor="#FFAF89" />
                  </SvgLinearGradient>
                </Defs>
              </Svg>
            </Pressable>

            <View style={styles.topRightGroup}>
              <Pressable
                onPress={() => setTorchOn((prev) => !prev)}
                accessibilityRole="button"
                accessibilityLabel={torchOn ? 'Turn flash off' : 'Turn flash on'}
                style={[styles.roundButton, torchOn && { backgroundColor: '#FE5200' }]}
              >
                <Svg width={u(11)} height={u(16)} viewBox="0 0 11 16" fill="none">
                  <Path d="M1.6706 15.6236C1.58148 15.6275 1.49273 15.6099 1.4118 15.5724C1.33087 15.5349 1.26011 15.4785 1.20546 15.408C1.15081 15.3375 1.11386 15.2549 1.0977 15.1672C1.08155 15.0795 1.08666 14.9892 1.11261 14.9038L3.14926 8.3698H0.554624C0.45779 8.36978 0.362627 8.34456 0.27849 8.29663C0.194354 8.24869 0.124142 8.17968 0.074756 8.09639C0.0257825 8.01156 0 7.91534 0 7.81739C0 7.71944 0.0257825 7.62322 0.074756 7.5384L3.98066 0.284573C4.02864 0.199201 4.09824 0.12796 4.18248 0.0780075C4.26671 0.0280553 4.36261 0.00115179 4.46053 0H8.36644C8.46327 1.68889e-05 8.55843 0.0252339 8.64257 0.073172C8.72671 0.12111 8.79692 0.190119 8.8463 0.273413C8.89528 0.358238 8.92106 0.45446 8.92106 0.552407C8.92106 0.650354 8.89528 0.746575 8.8463 0.8314L6.52508 5.02188H9.48241C9.58758 5.02218 9.69053 5.05219 9.77938 5.10847C9.86823 5.16474 9.93937 5.24498 9.9846 5.33993C10.0308 5.43598 10.0485 5.54326 10.0357 5.64906C10.0228 5.75487 9.97991 5.85478 9.91206 5.93698L2.10025 15.4227C2.04778 15.4857 1.98209 15.5364 1.90783 15.5711C1.83357 15.6058 1.75257 15.6238 1.6706 15.6236ZM1.48646 7.25383H3.90254C3.98964 7.25447 4.07538 7.2755 4.15289 7.31523C4.23041 7.35495 4.29755 7.41227 4.34893 7.4826C4.40091 7.5519 4.43603 7.63235 4.45153 7.71758C4.46703 7.8028 4.46247 7.89047 4.43821 7.97363L3.03208 12.5324L8.29948 6.13785H5.5765C5.47967 6.13784 5.38451 6.11262 5.30037 6.06468C5.21623 6.01674 5.14602 5.94773 5.09663 5.86444C5.04766 5.77961 5.02188 5.68339 5.02188 5.58545C5.02188 5.4875 5.04766 5.39128 5.09663 5.30645L7.41786 1.11597H4.79532L1.48646 7.25383Z" fill={torchOn ? 'white' : 'black'} />
                </Svg>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Scanner help"
                style={styles.roundButton}
              >
                <HelpIcon width={u(9)} height={u(15)} />
              </Pressable>
            </View>
          </View>

          <View style={styles.bottomControls}>
            <TouchableOpacity style={styles.galleryButton} onPress={pickFromGallery} accessibilityLabel="Choose from gallery">
              <FileImage color="#FFFFFF" size={u(22)} />
            </TouchableOpacity>

            <Pressable
              onPress={pickFromCamera}
              accessibilityRole="button"
              accessibilityLabel="Capture receipt"
            >
              <Svg width={u(94)} height={u(94)} viewBox="0 0 94 94" fill="none">
                <Circle cx="46.5796" cy="46.5796" r="44.5796" fill="black" fillOpacity={0.17} stroke="#FE5200" strokeWidth={4} />
                <Path d="M59.4131 34.1511H54.5572L53.9917 32.4548C53.7192 31.6312 53.1938 30.9145 52.4902 30.4069C51.7866 29.8993 50.9409 29.6266 50.0733 29.6277H43.0869C42.2195 29.627 41.3741 29.8999 40.6708 30.4075C39.9675 30.915 39.4422 31.6315 39.1696 32.4548L38.603 34.1511H33.7471C32.6521 34.1523 31.6024 34.5878 30.8281 35.3621C30.0539 36.1363 29.6184 37.1861 29.6172 38.281V54.9047C29.6196 55.9988 30.0556 57.0474 30.8297 57.8207C31.6038 58.594 32.6529 59.0288 33.7471 59.03H59.4176C60.5118 59.0276 61.5604 58.5916 62.3336 57.8175C63.1069 57.0434 63.5418 55.9943 63.543 54.9001V38.2765C63.5406 37.1823 63.1045 36.1337 62.3336 35.3605C61.5563 34.5872 60.5072 34.1523 59.4131 34.1511ZM61.2812 54.9001C61.2807 55.3954 61.0836 55.8703 60.7334 56.2205C60.3832 56.5707 59.9084 56.7677 59.4131 56.7683H33.7471C33.2518 56.7677 32.777 56.5707 32.4267 56.2205C32.0765 55.8703 31.8795 55.3954 31.8789 54.9001V38.2765C31.8807 37.782 32.0782 37.3083 32.4283 36.9591C32.7784 36.6098 33.2526 36.4134 33.7471 36.4128H39.4183C39.6556 36.4127 39.8868 36.3379 40.0792 36.1991C40.2716 36.0602 40.4154 35.8644 40.4904 35.6393L41.3148 33.1661C41.4386 32.7942 41.6764 32.4706 41.9945 32.2414C42.3126 32.0122 42.6948 31.8891 43.0869 31.8894H50.0733C50.4655 31.889 50.8479 32.0122 51.1661 32.2417C51.4842 32.4711 51.7219 32.795 51.8454 33.1673L52.6698 35.6393C52.7447 35.8644 52.8886 36.0602 53.081 36.1991C53.2734 36.3379 53.5046 36.4127 53.7418 36.4128H59.4131C59.9084 36.4134 60.3832 36.6105 60.7334 36.9607C61.0836 37.3109 61.2807 37.7857 61.2812 38.281V54.9001ZM46.5801 37.5437C44.9026 37.5437 43.2628 38.0411 41.868 38.9731C40.4733 39.905 39.3862 41.2297 38.7442 42.7794C38.1023 44.3292 37.9343 46.0346 38.2616 47.6798C38.5889 49.325 39.3966 50.8363 40.5828 52.0224C41.7689 53.2086 43.2802 54.0164 44.9254 54.3436C46.5707 54.6709 48.276 54.5029 49.8258 53.861C51.3756 53.219 52.7002 52.132 53.6321 50.7372C54.5641 49.3424 55.0615 47.7026 55.0615 46.0251C55.0591 43.7765 54.1648 41.6206 52.5747 40.0305C50.9847 38.4404 48.8288 37.5461 46.5801 37.5437ZM46.5801 52.2449C45.3499 52.2449 44.1474 51.8801 43.1246 51.1967C42.1018 50.5132 41.3046 49.5418 40.8338 48.4053C40.363 47.2688 40.2399 46.0182 40.4799 44.8117C40.7199 43.6052 41.3122 42.497 42.1821 41.6271C43.0519 40.7573 44.1602 40.1649 45.3667 39.9249C46.5732 39.6849 47.8238 39.8081 48.9603 40.2789C50.0968 40.7496 51.0682 41.5468 51.7516 42.5697C52.435 43.5925 52.7998 44.795 52.7998 46.0251C52.798 47.6742 52.1421 49.2551 50.9761 50.4212C49.8101 51.5872 48.2291 52.2431 46.5801 52.2449Z" fill="white" />
                <Path d="M57.8887 40.9363C58.5132 40.9363 59.0195 40.43 59.0195 39.8054C59.0195 39.1809 58.5132 38.6746 57.8887 38.6746C57.2641 38.6746 56.7578 39.1809 56.7578 39.8054C56.7578 40.43 57.2641 40.9363 57.8887 40.9363Z" fill="white" />
              </Svg>
            </Pressable>
          </View>

          <View style={[styles.statusBar, barActive ? styles.statusBarActive : styles.statusBarIdle]}>
            <View style={styles.statusBarDot} />
            <Text style={styles.statusBarText} numberOfLines={1}>
              {barActive ? 'Receipt captured — ready to process' : 'Align receipt · Store · Date · Total'}
            </Text>
          </View>
        </View>
      )}

      {step === 'preview' && asset && (
        <View style={styles.previewContainer}>
          <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
          <View style={styles.previewHeader}>
            <Text style={styles.previewHeaderTitle}>Preview Scan</Text>
            <TouchableOpacity onPress={() => { setBarActive(false); setStep('pick'); }} style={styles.previewCloseBtn} accessibilityRole="button" accessibilityLabel="Back">
              <X size={22} color="#0F172A" />
            </TouchableOpacity>
          </View>
          <View style={styles.previewBody}>
            {error ? (
              <View style={[styles.errorBanner, { width: '100%', marginHorizontal: 0 }]}>
                <View style={styles.errorIconWrap}>
                  <AlertCircle size={20} color="#B45309" strokeWidth={2.2} />
                </View>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
            <View style={styles.previewFrame}>
              <Image source={{ uri: asset.uri }} style={styles.previewImage} resizeMode="contain" />
            </View>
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
              <Text style={styles.ghostLabel}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.submitBtnWrap} onPress={processReceipt} activeOpacity={0.9}>
              <LinearGradient colors={['#FE5200', '#FF6B00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.submitBtn}>
                <Text style={styles.submitLabel}>Submit Receipt</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {step === 'processing' && (
        <View style={styles.processingCard}>
          <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
          <View style={styles.processingIconRing}>
            <ActivityIndicator size="large" color="#FE5200" />
          </View>
          <Text style={styles.processingTitle}>Processing Receipt…</Text>
          <Text style={styles.processingText}>We are reading items and validating cashback. Usually under a minute.</Text>
          <View style={styles.processingHintRow}>
            <Loader2 size={16} color="#64748B" strokeWidth={2.2} />
            <Text style={styles.processingHint}>Keep this screen open</Text>
          </View>
        </View>
      )}

      {step === 'done' && cashbackCredited != null && (
        <View style={styles.successScreen}>
          <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
          <View style={styles.successShell}>
            <View style={styles.successIconRing}>
              <LinearGradient colors={['#FE5200', '#FF6B00']} style={styles.successIconInner}>
                <CheckCircle2 size={36} color="#FFFFFF" strokeWidth={2.4} />
              </LinearGradient>
            </View>
            <Text style={styles.successTitle}>
              {cashbackCredited > 0 ? 'Cash Back Added!' : 'Receipt Saved!'}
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
                  <>Added to Bronze (0.8% of today’s qualifying total, once per UTC day after 10 receipts or $200).</>
                ) : (
                  <>
                    Bronze pays once per UTC day after <Text style={styles.successEm}>10 receipts</Text> or{' '}
                    <Text style={styles.successEm}>$200</Text> (0.8% that day). Receipt is in Digital receipts.
                  </>
                )
              ) : rewardsTier === 'silver' ? (
                cashbackCredited > 0 ? (
                  <>Added to Silver (1% after 15 receipts or $300 that UTC day).</>
                ) : (
                  <>
                    Silver pays after <Text style={styles.successEm}>15 receipts</Text> or{' '}
                    <Text style={styles.successEm}>$300</Text> that UTC day (1%). Receipt in Digital receipts.
                  </>
                )
              ) : cashbackCredited > 0 ? (
                <>Added to Gold (1.2% after 20 receipts or $800 that UTC day).</>
              ) : (
                <>
                  Gold pays after <Text style={styles.successEm}>20 receipts</Text> or{' '}
                  <Text style={styles.successEm}>$800</Text> that UTC day (1.2%). Receipt in Digital receipts.
                </>
              )}
            </Text>
          </View>

          <TouchableOpacity style={styles.doneBtnWrap} onPress={finishDone} activeOpacity={0.9}>
            <LinearGradient colors={['#FE5200', '#FF6B00']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.doneBtn}>
              <Text style={styles.doneBtnText}>Done</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
      <Toast
        visible={promoToast.visible}
        message={promoToast.message}
        type={promoToast.type}
        onHide={() => setPromoToast((p) => ({ ...p, visible: false }))}
      />
    </View>
  );
}

export function ReceiptScanModal({
  visible,
  onRequestClose,
  rewardsTier,
  onScanSuccess,
}: ReceiptScanFlowProps & { visible: boolean; onRequestClose: () => void }) {
  return (
    <View style={{ flex: 1 }}>
      {visible ? (
        <ReceiptScanFlow
          rewardsTier={rewardsTier}
          onClose={onRequestClose}
          onScanSuccess={onScanSuccess}
        />
      ) : null}
    </View>
  );
}
