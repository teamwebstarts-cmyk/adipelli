import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Keyboard,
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
  const [phase, setPhase] = useState<ScanUiPhase>('scanning');
  const [upcInput, setUpcInput] = useState('');
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('back');
  const scanHandledRef = useRef(false);
  const hasRequestedRef = useRef(false);

  const { resolveUpcLookup, lookingUp, resetLookupGuard } = useScanUpcLookup();

  const permissionState = resolveCameraPermissionState(cameraPermission);
  // ponytail: if OS already granted, never flash the in-app permission sheet
  const uiPhase: ScanUiPhase =
    permissionState === 'granted' && phase === 'permission' ? 'scanning' : phase;
  const showPermissionSheet = uiPhase === 'permission' && permissionState !== 'granted';
  const showLiveCamera = permissionState === 'granted' && uiPhase !== 'permission';
  const showScannerChrome = uiPhase === 'scanning' || uiPhase === 'manual';
  const sheetVariant: 'ask' | 'blocked' =
    permissionState === 'denied_blocked' ? 'blocked' : 'ask';

  // Skip the in-app sheet when the OS already granted camera access.
  useEffect(() => {
    if (permissionState === 'granted') {
      setPhase((current) => (current === 'manual' ? 'manual' : 'scanning'));
      return;
    }
    setPhase((current) => (current === 'manual' ? 'manual' : 'permission'));
  }, [permissionState]);

  useEffect(() => {
    const unsubscribeFocus = navigation.addListener('focus', () => {
      setUpcInput('');
      scanHandledRef.current = false;
      setCameraFacing('back');
      resetLookupGuard();
    });
    const unsubscribeBlur = navigation.addListener('blur', () => {
      scanHandledRef.current = false;
    });
    return () => {
      unsubscribeFocus();
      unsubscribeBlur();
    };
  }, [navigation, resetLookupGuard]);

  const handleBack = useCallback(() => {
    if (uiPhase === 'manual') {
      setPhase('scanning');
      return;
    }
    if (uiPhase === 'scanning') {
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
  }, [navigation, uiPhase]);

  const handleGrantPermission = useCallback(async () => {
    hasRequestedRef.current = true;
    try {
      const result = await requestCameraPermission();
      if (result?.granted) {
        setPhase('scanning');
        return;
      }
    } catch {
      // `cameraPermission` will reflect denial on re-render.
    }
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
    Keyboard.dismiss();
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
            uiPhase === 'scanning' && !lookingUp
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
          phase={uiPhase === 'manual' ? 'manual' : 'scanning'}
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
