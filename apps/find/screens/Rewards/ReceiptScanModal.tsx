import React, { useCallback, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Pressable,
  StatusBar,
  Dimensions,
  ImageBackground,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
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
  return err?.response?.data?.message || err?.message || 'Could not read this receipt.';
}

export function ReceiptScanFlow({ rewardsTier, onClose, onScanSuccess }: ReceiptScanFlowProps) {
  const insets = useSafeAreaInsets();
  const { u, screenWidth, screenHeight } = useFigmaScale(REWARDS_SHARED_LAYOUT.frameWidth);
  const [step, setStep] = useState<Step>('pick');
  const [asset, setAsset] = useState<PickedAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cashbackCredited, setCashbackCredited] = useState<number | null>(null);

  const HelpIcon = REWARDS_ICONS.help;

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const pickFromCamera = useCallback(async () => {
    setError(null);
    try {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
        setError('Allow camera to scan receipts.');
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
        setError('Could not read image data.');
      return;
    }
    setAsset({
      uri: a.uri,
      base64: a.base64,
      mimeType: a.mimeType ?? 'image/jpeg',
    });
    setStep('preview');
    } catch (e: unknown) {
      setError(friendlyError(e));
    }
  }, []);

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
    setStep('processing');
    try {
      const out = await purchaseRewardsService.fromReceiptRewards({
        imageBase64: asset.base64,
        mimeType: asset.mimeType,
        rewardsTier,
      });
      setCashbackCredited(out.summary.cashbackCredited);
      setStep('done');
      onScanSuccess?.();
    } catch (e: unknown) {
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
          <ImageBackground
            source={REWARDS_IMAGES.receiptScanBg}
            style={{ width: screenWidth, height: screenHeight }}
            resizeMode="cover"
          />

          <View style={styles.overlayTop} />
          <View style={styles.overlaySideLeft} />
          <View style={styles.overlaySideRight} />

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
                <Rect x="0.5" y="0.5" width="34" height="34" rx="17" fill="url(#paint0_linear_855)" stroke="url(#paint1_linear_855)"/>
                <Path d="M18.8425 17.4996L22.9171 21.5742C23.2878 21.9449 23.2878 22.5455 22.9171 22.9163C22.5463 23.287 21.9457 23.287 21.5749 22.9163L17.5004 18.8417L13.4258 22.9163C13.0551 23.287 12.4545 23.287 12.0837 22.9163C11.713 22.5455 11.713 21.9449 12.0837 21.5742L16.1583 17.4996L12.0837 13.4251C11.713 13.0543 11.713 12.4537 12.0837 12.0829C12.2691 11.8976 12.5119 11.8049 12.7548 11.8049C12.9976 11.8049 13.2405 11.8976 13.4258 12.0829L17.5004 16.1575L21.5749 12.0829C21.7603 11.8976 22.0032 11.8049 22.246 11.8049C22.4888 11.8049 22.7317 11.8976 22.9171 12.0829C23.2878 12.4537 23.2878 13.0543 22.9171 13.4251L18.8425 17.4996Z" fill="black"/>
                <Defs>
                  <SvgLinearGradient id="paint0_linear_855" x1="17.5" y1="-0.000488281" x2="17.5" y2="34.9995" gradientUnits="userSpaceOnUse">
                    <Stop stopColor="white"/>
                    <Stop offset={1} stopColor="white"/>
                  </SvgLinearGradient>
                  <SvgLinearGradient id="paint1_linear_855" x1="17.5" y1="-0.000488281" x2="17.5" y2="34.9995" gradientUnits="userSpaceOnUse">
                    <Stop stopColor="white"/>
                    <Stop offset={1} stopColor="#FFAF89"/>
                  </SvgLinearGradient>
                </Defs>
              </Svg>
            </Pressable>

            <View style={styles.topRightGroup}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Toggle flash"
                style={styles.roundButton}
              >
                <Svg width={u(11)} height={u(16)} viewBox="0 0 11 16" fill="none">
                  <Path d="M1.6706 15.6236C1.58148 15.6275 1.49273 15.6099 1.4118 15.5724C1.33087 15.5349 1.26011 15.4785 1.20546 15.408C1.15081 15.3375 1.11386 15.2549 1.0977 15.1672C1.08155 15.0795 1.08666 14.9892 1.11261 14.9038L3.14926 8.3698H0.554624C0.45779 8.36978 0.362627 8.34456 0.27849 8.29663C0.194354 8.24869 0.124142 8.17968 0.074756 8.09639C0.0257825 8.01156 0 7.91534 0 7.81739C0 7.71944 0.0257825 7.62322 0.074756 7.5384L3.98066 0.284573C4.02864 0.199201 4.09824 0.12796 4.18248 0.0780075C4.26671 0.0280553 4.36261 0.00115179 4.46053 0H8.36644C8.46327 1.68889e-05 8.55843 0.0252339 8.64257 0.073172C8.72671 0.12111 8.79692 0.190119 8.8463 0.273413C8.89528 0.358238 8.92106 0.45446 8.92106 0.552407C8.92106 0.650354 8.89528 0.746575 8.8463 0.8314L6.52508 5.02188H9.48241C9.58758 5.02218 9.69053 5.05219 9.77938 5.10847C9.86823 5.16474 9.93937 5.24498 9.9846 5.33993C10.0308 5.43598 10.0485 5.54326 10.0357 5.64906C10.0228 5.75487 9.97991 5.85478 9.91206 5.93698L2.10025 15.4227C2.04778 15.4857 1.98209 15.5364 1.90783 15.5711C1.83357 15.6058 1.75257 15.6238 1.6706 15.6236ZM1.48646 7.25383H3.90254C3.98964 7.25447 4.07538 7.2755 4.15289 7.31523C4.23041 7.35495 4.29755 7.41227 4.34893 7.4826C4.40091 7.5519 4.43603 7.63235 4.45153 7.71758C4.46703 7.8028 4.46247 7.89047 4.43821 7.97363L3.03208 12.5324L8.29948 6.13785H5.5765C5.47967 6.13784 5.38451 6.11262 5.30037 6.06468C5.21623 6.01674 5.14602 5.94773 5.09663 5.86444C5.04766 5.77961 5.02188 5.68339 5.02188 5.58545C5.02188 5.4875 5.04766 5.39128 5.09663 5.30645L7.41786 1.11597H4.79532L1.48646 7.25383Z" fill="black"/>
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
                <Circle cx="46.5796" cy="46.5796" r="44.5796" fill="black" fillOpacity={0.17} stroke="#FE5200" strokeWidth={4}/>
                <Path d="M59.4131 34.1511H54.5572L53.9917 32.4548C53.7192 31.6312 53.1938 30.9145 52.4902 30.4069C51.7866 29.8993 50.9409 29.6266 50.0733 29.6277H43.0869C42.2195 29.627 41.3741 29.8999 40.6708 30.4075C39.9675 30.915 39.4422 31.6315 39.1696 32.4548L38.603 34.1511H33.7471C32.6521 34.1523 31.6024 34.5878 30.8281 35.3621C30.0539 36.1363 29.6184 37.1861 29.6172 38.281V54.9047C29.6196 55.9988 30.0556 57.0474 30.8297 57.8207C31.6038 58.594 32.6529 59.0288 33.7471 59.03H59.4176C60.5118 59.0276 61.5604 58.5916 62.3336 57.8175C63.1069 57.0434 63.5418 55.9943 63.543 54.9001V38.2765C63.5406 37.1823 63.1045 36.1337 62.3336 35.3605C61.5563 34.5872 60.5072 34.1523 59.4131 34.1511ZM61.2812 54.9001C61.2807 55.3954 61.0836 55.8703 60.7334 56.2205C60.3832 56.5707 59.9084 56.7677 59.4131 56.7683H33.7471C33.2518 56.7677 32.777 56.5707 32.4267 56.2205C32.0765 55.8703 31.8795 55.3954 31.8789 54.9001V38.2765C31.8807 37.782 32.0782 37.3083 32.4283 36.9591C32.7784 36.6098 33.2526 36.4134 33.7471 36.4128H39.4183C39.6556 36.4127 39.8868 36.3379 40.0792 36.1991C40.2716 36.0602 40.4154 35.8644 40.4904 35.6393L41.3148 33.1661C41.4386 32.7942 41.6764 32.4706 41.9945 32.2414C42.3126 32.0122 42.6948 31.8891 43.0869 31.8894H50.0733C50.4655 31.889 50.8479 32.0122 51.1661 32.2417C51.4842 32.4711 51.7219 32.795 51.8454 33.1673L52.6698 35.6393C52.7447 35.8644 52.8886 36.0602 53.081 36.1991C53.2734 36.3379 53.5046 36.4127 53.7418 36.4128H59.4131C59.9084 36.4134 60.3832 36.6105 60.7334 36.9607C61.0836 37.3109 61.2807 37.7857 61.2812 38.281V54.9001ZM46.5801 37.5437C44.9026 37.5437 43.2628 38.0411 41.868 38.9731C40.4733 39.905 39.3862 41.2297 38.7442 42.7794C38.1023 44.3292 37.9343 46.0346 38.2616 47.6798C38.5889 49.325 39.3966 50.8363 40.5828 52.0224C41.7689 53.2086 43.2802 54.0164 44.9254 54.3436C46.5707 54.6709 48.276 54.5029 49.8258 53.861C51.3756 53.219 52.7002 52.132 53.6321 50.7372C54.5641 49.3424 55.0615 47.7026 55.0615 46.0251C55.0591 43.7765 54.1648 41.6206 52.5747 40.0305C50.9847 38.4404 48.8288 37.5461 46.5801 37.5437ZM46.5801 52.2449C45.3499 52.2449 44.1474 51.8801 43.1246 51.1967C42.1018 50.5132 41.3046 49.5418 40.8338 48.4053C40.363 47.2688 40.2399 46.0182 40.4799 44.8117C40.7199 43.6052 41.3122 42.497 42.1821 41.6271C43.0519 40.7573 44.1602 40.1649 45.3667 39.9249C46.5732 39.6849 47.8238 39.8081 48.9603 40.2789C50.0968 40.7496 51.0682 41.5468 51.7516 42.5697C52.435 43.5925 52.7998 44.795 52.7998 46.0251C52.798 47.6742 52.1421 49.2551 50.9761 50.4212C49.8101 51.5872 48.2291 52.2431 46.5801 52.2449Z" fill="white"/>
                <Path d="M57.8887 40.9363C58.5132 40.9363 59.0195 40.43 59.0195 39.8054C59.0195 39.1809 58.5132 38.6746 57.8887 38.6746C57.2641 38.6746 56.7578 39.1809 56.7578 39.8054C56.7578 40.43 57.2641 40.9363 57.8887 40.9363Z" fill="white"/>
              </Svg>
            </Pressable>
          </View>

          <View style={styles.statusBar}>
            <Svg width={u(234)} height={u(40)} viewBox="0 0 234 40" fill="none">
              <Rect width="233.972" height="40" rx="20" fill="#000000" fillOpacity={0.7}/>
              <Circle cx="21.6016" cy="20.2549" r="8" fill="white" fillOpacity={0.4}/>
              <Circle cx="21.6014" cy="20.2549" r="5.24003" fill="black"/>
              <Path d="M23.0755 18.8652L21.0541 20.8866L20.1276 19.9601C19.9881 19.8206 19.7618 19.8205 19.6222 19.9601C19.4827 20.0996 19.4827 20.3259 19.6222 20.4654L20.8014 21.6446C20.8684 21.7116 20.9593 21.7493 21.054 21.7493H21.0541C21.1488 21.7493 21.2397 21.7116 21.3067 21.6446L23.5809 19.3705C23.7204 19.231 23.7204 19.0047 23.5809 18.8652C23.4413 18.7256 23.2151 18.7256 23.0755 18.8652Z" fill="white"/>
              <Path d="M44.817 22.5549C44.817 24.3049 43.417 25.6349 40.981 25.6349C38.559 25.6349 37.089 24.3049 36.963 22.3029H38.531C38.601 23.5769 39.413 24.4029 40.953 24.4029C42.227 24.4029 43.179 23.8009 43.179 22.7649C43.179 21.9249 42.633 21.5049 41.471 21.2529L40.015 20.9729C38.601 20.6929 37.313 19.9789 37.313 18.2709C37.313 16.5769 38.797 15.3029 40.883 15.3029C42.969 15.3029 44.551 16.5769 44.677 18.5789H43.109C43.025 17.3749 42.157 16.5349 40.897 16.5349C39.595 16.5349 38.881 17.3049 38.881 18.1729C38.881 19.1249 39.707 19.4609 40.645 19.6569L42.129 19.9509C43.851 20.3009 44.817 21.0569 44.817 22.5549ZM51.7012 24.1229V25.3689C51.2672 25.5649 50.8892 25.6349 50.4412 25.6349C49.0692 25.6349 48.1172 24.8929 48.1172 23.2549V19.2789H46.4792V18.0749H48.1172V15.8769H49.5312V18.0749H51.7712V19.2789H49.5312V22.9329C49.5312 23.9549 50.0212 24.3189 50.7772 24.3189C51.1132 24.3189 51.4072 24.2629 51.7012 24.1229ZM57.0235 25.6349C54.9235 25.6349 53.3835 23.9829 53.3835 21.7849C53.3835 19.5869 54.9235 17.9349 57.0235 17.9349C59.1235 17.9349 60.6635 19.5869 60.6635 21.7849C60.6635 23.9829 59.1235 25.6349 57.0235 25.6349ZM57.0235 24.3889C58.2415 24.3889 59.2075 23.4089 59.2075 21.7849C59.2075 20.1609 58.2415 19.1949 57.0235 19.1949C55.8055 19.1949 54.8535 20.1609 54.8535 21.7849C54.8535 23.4089 55.8055 24.3889 57.0235 24.3889ZM64.519 21.7009V25.4949H63.105V18.0749H64.421V19.6429C64.939 18.6209 66.059 17.9769 67.277 17.9769V19.4469C65.681 19.3629 64.519 20.0629 64.519 21.7009ZM72.4207 25.6349C70.2787 25.6349 68.8367 24.0809 68.8367 21.7429C68.8367 19.5449 70.3347 17.9349 72.3787 17.9349C74.5907 17.9349 76.0607 19.7269 75.8087 22.1349H70.2787C70.3907 23.6469 71.1467 24.5289 72.3927 24.5289C73.4427 24.5289 74.1707 23.9549 74.4087 22.9889H75.8087C75.4447 24.6409 74.1707 25.6349 72.4207 25.6349ZM72.3507 18.9989C71.2167 18.9989 70.4467 19.8109 70.2927 21.1969H74.3107C74.2407 19.8249 73.4987 18.9989 72.3507 18.9989ZM169.076 18.8652L167.054 20.8866L166.128 19.9601C165.988 19.8206 165.762 19.8205 165.622 19.9601C165.483 20.0996 165.483 20.3259 165.622 20.4654L166.801 21.6446C166.868 21.7116 166.959 21.7493 167.054 21.7493H167.054C167.149 21.7493 167.24 21.7116 167.307 21.6446L169.581 19.3705C169.72 19.231 169.72 19.0047 169.581 18.8652C169.441 18.7256 169.215 18.7256 169.076 18.8652ZM187.695 25.4949H186.155V16.8289H182.879V15.4429H190.971V16.8289H187.695V25.4949ZM195.344 25.6349C193.244 25.6349 191.704 23.9829 191.704 21.7849C191.704 19.5869 193.244 17.9349 195.344 17.9349C197.444 17.9349 198.984 19.5869 198.984 21.7849C198.984 23.9829 197.444 25.6349 195.344 25.6349ZM195.344 24.3889C196.562 24.3889 197.528 23.4089 197.528 21.7849C197.528 20.1609 196.562 19.1949 195.344 19.1949C194.126 19.1949 193.174 20.1609 193.174 21.7849C193.174 23.4089 194.126 24.3889 195.344 24.3889ZM205.475 24.1229V25.3689C205.041 25.5649 204.663 25.6349 204.215 25.6349C202.843 25.6349 201.891 24.8929 201.891 23.2549V19.2789H200.253V18.0749H201.891V15.8769H203.305V18.0749H205.545V19.2789H203.305V22.9329C203.305 23.9549 203.795 24.3189 204.551 24.3189C204.887 24.3189 205.181 24.2629 205.475 24.1229ZM212.388 25.4949V24.3469C211.926 25.1729 211.1 25.6349 210.008 25.6349C208.468 25.6349 207.46 24.7529 207.46 23.3949C207.46 21.9389 208.622 21.1829 210.834 21.1829C211.268 21.1829 211.618 21.1969 212.22 21.2669V20.7209C212.22 19.6569 211.646 19.0549 210.666 19.0549C209.63 19.0549 209 19.6709 208.958 20.7069H207.67C207.67 19.0409 208.93 17.9349 210.666 17.9349C212.5 17.9349 213.564 18.9709 213.564 20.7349V25.4949H212.388ZM208.804 23.3529C208.804 24.1229 209.378 24.6269 210.288 24.6269C211.478 24.6269 212.22 23.8849 212.22 22.7509V22.1489C211.674 22.0789 211.282 22.0649 210.918 22.0649C209.504 22.0649 208.804 22.4849 208.804 23.3529ZM217.883 25.4949H216.455V15.4429H217.883V25.4949Z" fill="white"/>
            </Svg>
                </View>
                </View>
          )}

          {step === 'preview' && asset && (
        <View style={styles.previewContainer}>
          <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
              <View style={styles.previewHeader}>
            <Text style={styles.previewHeaderTitle}>Preview Scan</Text>
            <TouchableOpacity onPress={() => setStep('pick')} style={styles.previewCloseBtn} accessibilityRole="button" accessibilityLabel="Back">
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
