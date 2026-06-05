import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ImageBackground,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FyngoProductScanner } from '@/components/scan';
import type { ScanStackParamList } from '@/navigation/types';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import { SCAN_ASSETS, SCAN_DEMO_SUCCESS_UPC } from '../scanScreenAssets';
import { ScanPermissionSheet, ScanScreenHeader } from '../scanFigmaUi';

type NavProp = NativeStackNavigationProp<ScanStackParamList, 'ScanMain'>;
type ScanUiPhase = 'permission' | 'scanning' | 'manual';

function resetScanFlowState(
  setPhase: (phase: ScanUiPhase) => void,
  setHasConfirmedPermission: (value: boolean) => void,
  setUpcInput: (value: string) => void,
  scanHandledRef: React.MutableRefObject<boolean>,
) {
  setPhase('permission');
  setHasConfirmedPermission(false);
  setUpcInput('');
  scanHandledRef.current = false;
}

export default function ScanMainScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, screenWidth, screenHeight } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<ScanUiPhase>('permission');
  const [hasConfirmedPermission, setHasConfirmedPermission] = useState(false);
  const [upcInput, setUpcInput] = useState('');
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('back');
  const scanHandledRef = useRef(false);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      resetScanFlowState(
        setPhase,
        setHasConfirmedPermission,
        setUpcInput,
        scanHandledRef,
      );
      setCameraFacing('back');
    });
    return unsubscribe;
  }, [navigation]);

  const handleBack = useCallback(() => {
    if (phase === 'manual') {
      setPhase('scanning');
      return;
    }
    if (phase === 'scanning') {
      resetScanFlowState(
        setPhase,
        setHasConfirmedPermission,
        setUpcInput,
        scanHandledRef,
      );
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    const parent = navigation.getParent();
    if (parent?.canGoBack()) {
      parent.goBack();
    } else {
      parent?.navigate('HomeTab');
    }
  }, [navigation, phase]);

  const handleGrantPermission = useCallback(async () => {
    setHasConfirmedPermission(true);
    const result = await requestCameraPermission();
    if (result.granted) {
      setPhase('scanning');
      return;
    }
    setHasConfirmedPermission(false);
    setPhase('permission');
  }, [requestCameraPermission]);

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

  const resolveUpcLookup = useCallback(
    (upc: string) => {
      const isSuccess =
        upc === SCAN_DEMO_SUCCESS_UPC || (upc.length >= 8 && /^\d+$/.test(upc));
      if (isSuccess) {
        navigation.navigate('ScanSuccess', { upc });
      } else {
        navigation.navigate('ScanError', { upc });
      }
    },
    [navigation],
  );

  const submitManualSearch = useCallback(() => {
    const upc = upcInput.trim();
    if (!upc) {
      return;
    }
    resolveUpcLookup(upc);
  }, [resolveUpcLookup, upcInput]);

  const showLiveCamera =
    hasConfirmedPermission && cameraPermission?.granted && phase !== 'permission';
  const showPermissionSheet = phase === 'permission';
  const showScannerChrome = phase === 'scanning' || phase === 'manual';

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
            phase === 'scanning'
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
          onManualUpcChange={setUpcInput}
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
            onGrant={handleGrantPermission}
          />
        </View>
      ) : null}

    </View>
  );
}
