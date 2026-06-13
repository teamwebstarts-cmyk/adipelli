import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Linking,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import {
  CameraView,
  useCameraPermissions,
  type PermissionResponse,
  type PermissionStatus,
} from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FyngoProductScanner } from '@/components/scan';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import { SCAN_ASSETS } from '../scanScreenAssets';
import { ScanPermissionSheet, ScanScreenHeader } from '../scanFigmaUi';
import { useScanUpcLookup } from '../useScanUpcLookup';

type ScanUiPhase = 'permission' | 'scanning' | 'manual';
export type CameraPermissionState =
  | 'undetermined'
  | 'granted'
  | 'denied_can_ask'
  | 'denied_blocked';

/**
 * Map the expo-camera `PermissionResponse` (or any other permission object
 * that exposes the same shape) into one of four stable UI states. The split
 * between "denied but we can re-ask" and "denied and we cannot re-ask" is
 * what drives the `ask` vs `blocked` variant of the permission sheet.
 */
export function resolveCameraPermissionState(
  response: PermissionResponse | null | undefined,
): CameraPermissionState {
  if (!response) return 'undetermined';
  const status: PermissionStatus | undefined = (response as PermissionResponse).status;
  const canAskAgain = (response as PermissionResponse).canAskAgain;

  if (status === 'granted') return 'granted';
  if (status === 'undetermined') return 'undetermined';

  // status === 'denied' — distinguish the iOS "user has hard-disabled this" case
  return canAskAgain ? 'denied_can_ask' : 'denied_blocked';
}

export default function ScanMainScreen() {
  const navigation = useNavigation<any>();
  const { u, screenWidth, screenHeight } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<ScanUiPhase>('permission');
  const [hasConfirmedPermission, setHasConfirmedPermission] = useState(false);
  const [upcInput, setUpcInput] = useState('');
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('back');
  const scanHandledRef = useRef(false);
  // Tracks whether this mount of the screen has already prompted the OS
  // permission dialog. We re-derive from `cameraPermission` on every focus,
  // not from this ref, so a hard block becomes visible immediately.
  const hasRequestedRef = useRef(false);

  const { resolveUpcLookup, lookingUp, resetLookupGuard } = useScanUpcLookup();

  const permissionState = resolveCameraPermissionState(cameraPermission);
  const showLiveCamera =
    hasConfirmedPermission && permissionState === 'granted' && phase !== 'permission';
  const showPermissionSheet = phase === 'permission';
  const showScannerChrome = phase === 'scanning' || phase === 'manual';
  const sheetVariant: 'ask' | 'blocked' =
    permissionState === 'denied_blocked' ? 'blocked' : 'ask';

  // On every focus, re-derive the live camera permission. If the OS has
  // already granted it (returning to the tab after first accept, or returning
  // from Settings with the toggle flipped on), skip the sheet and go straight
  // to the live viewfinder. If it's been hard-blocked, show the "blocked"
  // variant which offers Open Settings + manual entry. Otherwise show the
  // normal "ask" sheet.
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      setUpcInput('');
      scanHandledRef.current = false;
      setCameraFacing('back');
      resetLookupGuard();

      const live = resolveCameraPermissionState(cameraPermission);
      if (live === 'granted') {
        setHasConfirmedPermission(true);
        setPhase('scanning');
        return;
      }
      // First time: don't auto-prompt. Show the sheet so the user can choose.
      // iOS won't show the OS dialog until the user taps "Grant permission",
      // so we keep this explicit.
      setHasConfirmedPermission(false);
      setPhase('permission');
    });
    return unsubscribe;
    // We intentionally only react to focus, not to `cameraPermission` changes
    // — the live UI updates via the `permissionState` derived value above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation, resetLookupGuard]);

  // The OS permission dialog may resolve while this screen is in the
  // background (e.g. user went to Settings and flipped the toggle on, then
  // returned). React Navigation's `focus` event won't always fire on the
  // very first frame after return, so we also poll on a permissive interval
  // while the sheet is up. This is a safety net, not the primary trigger.
  useEffect(() => {
    if (phase !== 'permission') return;
    if (permissionState !== 'granted') return;
    setHasConfirmedPermission(true);
    setPhase('scanning');
  }, [permissionState, phase]);

  const handleBack = useCallback(() => {
    if (phase === 'manual') {
      setPhase('scanning');
      return;
    }
    if (phase === 'scanning') {
      // Pop out of the Scan flow entirely instead of dropping the user back
      // into the permission sheet. The single-screen phase model would
      // otherwise reset to "permission" on every back, which is the bug the
      // user flagged. If we genuinely can't go back, drop to AppTabs.
      if (navigation.canGoBack()) {
        navigation.goBack();
        return;
      }
      const parent = navigation.getParent();
      if (parent?.canGoBack()) {
        parent.goBack();
        return;
      }
      parent?.navigate('AppTabs');
      return;
    }
    // Permission phase: also pop out, not just stay on the sheet.
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    const parent = navigation.getParent();
    if (parent?.canGoBack()) {
      parent.goBack();
    } else {
      parent?.navigate('AppTabs');
    }
  }, [navigation, phase]);

  const handleGrantPermission = useCallback(async () => {
    setHasConfirmedPermission(true);
    hasRequestedRef.current = true;
    try {
      const result = await requestCameraPermission();
      if (result?.granted) {
        setPhase('scanning');
        return;
      }
    } catch {
      // Fall through to the re-render — `cameraPermission` will reflect the
      // denial and we'll re-derive the correct sheet variant.
    }
    setHasConfirmedPermission(false);
    setPhase('permission');
  }, [requestCameraPermission]);

  const handleOpenSettings = useCallback(async () => {
    try {
      await Linking.openSettings();
    } catch (err) {
      // If the platform can't open settings, fall back to manual entry.
      setPhase('manual');
    }
  }, []);

  const openManualEntry = useCallback(() => {
    setUpcInput('');
    setPhase('manual');
  }, []);

  const closeManualEntry = useCallback(() => {
    setPhase('scanning');
  }, []);

  const flipCamera = useCallback(() => {
    setCameraFacing((prev) => (prev === 'back' ? 'front' : 'back'));
  }, []);

  const submitManualSearch = useCallback(() => {
    const upc = upcInput.replace(/\D/g, '').trim();
    if (!upc || lookingUp) return;
    resolveUpcLookup(upc);
  }, [lookingUp, resolveUpcLookup, upcInput]);

  // Strip non-digit characters from manual UPC entry. The TextInput is
  // configured with `keyboardType="number-pad"` but a Bluetooth keyboard or
  // paste action can still introduce letters / dashes.
  const handleManualUpcChange = useCallback((value: string) => {
    setUpcInput(value.replace(/\D/g, ''));
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: '#0a0a0a',
        },
        camera: {
          ...StyleSheet.absoluteFillObject,
        },
        preview: {
          width: screenWidth,
          height: screenHeight,
        },
        permissionDimOverlay: {
          ...StyleSheet.absoluteFillObject,
          backgroundColor: 'rgba(0,0,0,0.45)',
          zIndex: 8,
        },
        sheetBackdrop: {
          ...StyleSheet.absoluteFillObject,
          zIndex: 14,
        },
        lookupOverlay: {
          ...StyleSheet.absoluteFillObject,
          backgroundColor: 'rgba(0,0,0,0.35)',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 30,
        },
      }),
    [screenWidth, screenHeight],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {showLiveCamera ? (
        <CameraView
          style={styles.camera}
          facing={cameraFacing}
          barcodeScannerSettings={{
            barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'],
          }}
          onBarcodeScanned={
            phase === 'scanning' && !lookingUp
              ? ({ data }) => {
                  if (scanHandledRef.current) return;
                  const code = data.trim();
                  if (!code) return;
                  scanHandledRef.current = true;
                  resolveUpcLookup(code);
                }
              : undefined
          }
        />
      ) : (
        <ImageBackground
          source={SCAN_ASSETS.cameraPreview}
          style={styles.preview}
          resizeMode="cover"
          accessibilityLabel="Camera preview placeholder"
        />
      )}

      {showPermissionSheet ? (
        <View style={styles.permissionDimOverlay} pointerEvents="none" />
      ) : null}

      {showScannerChrome ? (
        <FyngoProductScanner
          u={u}
          screenWidth={screenWidth}
          topInset={insets.top}
          bottomInset={insets.bottom}
          phase={phase === 'manual' ? 'manual' : 'scanning'}
          onBack={handleBack}
          onEnterUpcManually={openManualEntry}
          manualUpc={upcInput}
          onManualUpcChange={handleManualUpcChange}
          onManualCancel={closeManualEntry}
          onManualSearch={submitManualSearch}
          onFlipCamera={flipCamera}
        />
      ) : null}

      {showPermissionSheet ? (
        <ScanScreenHeader u={u} onBack={handleBack} topInset={insets.top} />
      ) : null}

      {showPermissionSheet ? (
        <View style={styles.sheetBackdrop} pointerEvents="box-none">
          <ScanPermissionSheet
            u={u}
            screenWidth={screenWidth}
            bottomInset={insets.bottom}
            variant={sheetVariant}
            onGrant={handleGrantPermission}
            onOpenSettings={handleOpenSettings}
            onEnterUpcManually={openManualEntry}
          />
        </View>
      ) : null}

      {lookingUp ? (
        <View style={styles.lookupOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color="#FE5200" />
        </View>
      ) : null}
    </View>
  );
}
