import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { ChevronLeft, ScanBarcode } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { styles } from './styles';
import { searchService } from '../../services';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;

export default function UPCScannerScreen() {
  const navigation = useNavigation<any>();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [showManualEntryModal, setShowManualEntryModal] = useState(false);
  const [manualUpc, setManualUpc] = useState('');

  const requestCameraPermission = async () => {
    if (!permission?.granted) {
      await requestPermission();
    }
  };

  const handleBarcodeScanned = async ({ data }: { type: string; data: string }) => {
    if (scanned || lookingUp) return;
    setScanned(true);
    setLookingUp(true);

    try {
      const result = await searchService.getByUpc(data.trim());

      if (result?.product) {
        const productId = result.product._id || result.product.productId;
        if (productId) {
          searchService.record({
            term: result.product.name || data,
            type: 'product',
            targetId: productId,
          }).catch(() => {});
        }
        navigation.replace('product-availability', { productId });
        return;
      }

      Alert.alert(
        'Product not found',
        `No product found for UPC "${data}". Try another barcode or enter the code manually.`,
        [{ text: 'OK', onPress: () => { setScanned(false); setLookingUp(false); } }]
      );
    } catch (err: any) {
      Alert.alert(
        'Error',
        err?.message || 'Failed to look up product. Please try again.',
        [{ text: 'OK', onPress: () => { setScanned(false); setLookingUp(false); } }]
      );
    } finally {
      setLookingUp(false);
    }
  };

  const handleManualEntry = () => {
    setManualUpc('');
    setShowManualEntryModal(true);
  };

  const handleManualSubmit = () => {
    const upc = manualUpc.trim();
    if (!upc) {
      Alert.alert('Error', 'Please enter a UPC or barcode number.');
      return;
    }
    setShowManualEntryModal(false);
    handleBarcodeScanned({ type: 'manual', data: upc });
    setManualUpc('');
  };

  if (permission === null) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <View style={styles.permissionLoadingContainer}>
          <ActivityIndicator size="large" color="#166534" />
          <Text style={styles.permissionLoadingText}>Requesting camera permission...</Text>
        </View>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <View style={styles.permissionHeader}>
          <TouchableOpacity
            style={styles.permissionBackButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <ChevronLeft size={24} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.permissionHeaderTitle}>Scan product</Text>
          <View style={styles.permissionHeaderPlaceholder} />
        </View>
        <View style={styles.permissionContent}>
          <View style={styles.permissionCard}>
            <View style={styles.permissionIconWrapper}>
              <ScanBarcode size={48} color="#166534" strokeWidth={1.5} />
            </View>
            <Text style={styles.permissionTitle}>Camera access needed</Text>
            <Text style={styles.permissionSubtitle}>
              Allow camera access to scan product barcodes and find availability at nearby stores
            </Text>
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={requestCameraPermission}
              activeOpacity={0.8}
            >
              <Text style={styles.permissionButtonText}>Grant Permission</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      <View style={styles.header}>
        <View style={styles.headerPattern}>
          <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <ChevronLeft size={isSmallScreen ? 20 : 24} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Scan product</Text>
            <Text style={styles.headerSubtitle}>Scan a barcode to see product details</Text>
          </View>
          <View style={styles.placeholder} />
        </View>
      </View>

      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          onBarcodeScanned={scanned || lookingUp ? undefined : handleBarcodeScanned}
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

        {lookingUp && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#166534" />
            <Text style={styles.loadingText}>Looking up product...</Text>
          </View>
        )}

        <View style={styles.scanFrame}>
          <View style={[styles.corner, styles.cornerTopLeft]} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />
        </View>

        <View style={styles.instructionContainer}>
          <Text style={styles.instructionText}>
            Align the product barcode within the frame
          </Text>
        </View>
      </View>

      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.manualButton}
          onPress={handleManualEntry}
          disabled={scanned || lookingUp}
        >
          <Text style={styles.manualButtonText}>Enter UPC manually</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showManualEntryModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowManualEntryModal(false)}
        statusBarTranslucent
      >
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
            onPress={() => setShowManualEntryModal(false)}
          >
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()} style={styles.manualEntryModal}>
            <Text style={styles.manualEntryTitle}>Enter UPC / Barcode</Text>
            <Text style={styles.manualEntrySubtitle}>
              Type the number from the product barcode to search
            </Text>
            <TextInput
              style={styles.manualEntryInput}
              value={manualUpc}
              onChangeText={setManualUpc}
              placeholder="e.g. 036000291452"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              autoFocus
            />
            <View style={styles.manualEntryActions}>
              <TouchableOpacity style={styles.manualEntryCancelButton} onPress={() => setShowManualEntryModal(false)}>
                <Text style={styles.manualEntryCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.manualEntrySubmitButton} onPress={handleManualSubmit}>
                <Text style={styles.manualEntrySubmitText}>Search</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
        </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}
