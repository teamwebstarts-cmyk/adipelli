import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ImageBackground,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ScanStackParamList } from '@/navigation/types';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import {
  SCAN_ASSETS,
  SCAN_DEMO_SUCCESS_UPC,
  SCAN_LAYOUT,
} from '../scanScreenAssets';
import {
  ScanEnterUpcButton,
  ScanFrameCorners,
  ScanHomeIndicator,
  ScanManualEntrySheet,
  ScanPermissionIcon,
  ScanPermissionSheet,
  ScanScreenHeader,
} from '../scanFigmaUi';

type NavProp = NativeStackNavigationProp<ScanStackParamList, 'ScanMain'>;
type ScanUiPhase = 'permission' | 'scanning' | 'manual';

export default function ScanMainScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, screenWidth, screenHeight } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<ScanUiPhase>('permission');
  const [upcInput, setUpcInput] = useState('');
  const scanHandledRef = useRef(false);

  useEffect(() => {
    if (cameraPermission?.granted) {
      setPhase((current) => (current === 'permission' ? 'scanning' : current));
    }
  }, [cameraPermission?.granted]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      scanHandledRef.current = false;
    });
    return unsubscribe;
  }, [navigation]);

  const handleBack = useCallback(() => {
    if (phase === 'manual') {
      setPhase('scanning');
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
    const result = await requestCameraPermission();
    if (result.granted) {
      setPhase('scanning');
    }
  }, [requestCameraPermission]);

  const openManualEntry = useCallback(() => {
    setUpcInput('');
    setPhase('manual');
  }, []);

  const closeManualEntry = useCallback(() => {
    setPhase('scanning');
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

  const showCamera = cameraPermission?.granted && phase !== 'permission';
  const showPermissionSheet = phase === 'permission';
  const showManualSheet = phase === 'manual';
  const showScanChrome = phase === 'scanning' || phase === 'manual';
  const showManualCta = phase === 'scanning';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: '#0a0a0a',
        },
        camera: {
          flex: 1,
        },
        preview: {
          width: screenWidth,
          height: screenHeight,
        },
        dimOverlay: {
          ...StyleSheet.absoluteFillObject,
          backgroundColor: `rgba(0,0,0,${SCAN_LAYOUT.overlayOpacity})`,
          zIndex: 10,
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

      {showCamera ? (
        <CameraView
          style={styles.camera}
          facing="back"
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

      {showManualSheet ? <View style={styles.dimOverlay} pointerEvents="none" /> : null}

      {showScanChrome ? <ScanFrameCorners u={u} /> : null}

      <ScanScreenHeader u={u} onBack={handleBack} topInset={insets.top} />

      {showManualCta ? <ScanEnterUpcButton u={u} onPress={openManualEntry} /> : null}

      {showPermissionSheet ? (
        <>
          <ScanPermissionIcon u={u} />
          <Pressable style={styles.sheetBackdrop} onPress={() => undefined}>
            <ScanPermissionSheet
              u={u}
              bottomInset={insets.bottom}
              onGrant={handleGrantPermission}
            />
          </Pressable>
        </>
      ) : null}

      {showManualSheet ? (
        <Pressable style={styles.sheetBackdrop} onPress={closeManualEntry}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <ScanManualEntrySheet
              u={u}
              bottomInset={insets.bottom}
              value={upcInput}
              onChangeText={setUpcInput}
              onCancel={closeManualEntry}
              onSearch={submitManualSearch}
            />
          </Pressable>
        </Pressable>
      ) : null}

      <ScanHomeIndicator u={u} bottomInset={insets.bottom} />
    </View>
  );
}
