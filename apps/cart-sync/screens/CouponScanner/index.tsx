import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Alert,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { ChevronLeft, Camera as CameraIcon, CheckCircle, XCircle } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from './styles';
import { CameraView, useCameraPermissions } from 'expo-camera';

interface CouponData {
  _id: string;
  code: string;
  name: string;
  description?: string;
  type: 'percentage' | 'fixed' | 'free_shipping';
  value: number;
  minPurchaseAmount?: number;
  maxDiscountAmount?: number;
  status: string;
}

const CouponScannerScreen = () => {
  const navigation = useNavigation();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [couponData, setCouponData] = useState<CouponData | null>(null);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [orderAmount, setOrderAmount] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [redeeming, setRedeeming] = useState(false);

  const requestCameraPermission = async () => {
    if (!permission?.granted) {
      await requestPermission();
    }
  };

  const handleBarCodeScanned = async ({ type, data }: { type: string; data: string }) => {
    setScanned(true);
    
    try {
      const { couponService } = await import('../../services/coupon');
      const coupon = await couponService.getByCode(data);
      
      setCouponData(coupon as CouponData);
      setShowRedeemModal(true);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Invalid coupon code');
      setScanned(false);
    }
  };

  const calculateDiscount = () => {
    if (!couponData || !orderAmount) return 0;
    
    const amount = parseFloat(orderAmount);
    if (isNaN(amount)) return 0;
    
    if (couponData.type === 'percentage') {
      let discount = (amount * couponData.value) / 100;
      if (couponData.maxDiscountAmount && discount > couponData.maxDiscountAmount) {
        discount = couponData.maxDiscountAmount;
      }
      return discount;
    } else if (couponData.type === 'fixed') {
      return Math.min(couponData.value, amount);
    }
    return 0;
  };

  const handleRedeem = async () => {
    if (!couponData) return;
    
    const amount = parseFloat(orderAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid order amount');
      return;
    }
    
    if (couponData.minPurchaseAmount && amount < couponData.minPurchaseAmount) {
      Alert.alert(
        'Minimum Purchase Required',
        `Minimum purchase amount is ₹${couponData.minPurchaseAmount}`
      );
      return;
    }
    
    if (!customerId.trim()) {
      Alert.alert('Error', 'Please enter customer ID');
      return;
    }
    
    try {
      setRedeeming(true);
      
      const { couponService } = await import('../../services/coupon');
      await couponService.redeem(couponData._id, {
        customerId,
        orderAmount: amount,
      });
      
      Alert.alert(
        'Success',
        `Coupon redeemed successfully!\nDiscount: ₹${calculateDiscount().toFixed(2)}`,
        [
          {
            text: 'OK',
            onPress: () => {
              setShowRedeemModal(false);
              setCouponData(null);
              setOrderAmount('');
              setCustomerId('');
              setScanned(false);
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to redeem coupon');
    } finally {
      setRedeeming(false);
    }
  };

  const handleManualEntry = () => {
    Alert.prompt(
      'Enter Coupon Code',
      'Enter the coupon code manually',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'OK',
          onPress: (code: string | undefined) => {
            if (code) {
              handleBarCodeScanned({ type: 'manual', data: code });
            }
          },
        },
      ],
      'plain-text'
    );
  };

  if (permission === null) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>No access to camera</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestCameraPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Scan Coupon</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ['qr'],
          }}
        />

        {/* Scan Frame */}
        <View style={styles.scanFrame}>
          <View style={[styles.corner, styles.cornerTopLeft]} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />
        </View>

        <View style={styles.instructionContainer}>
          <Text style={styles.instructionText}>
            Align QR code within the frame
          </Text>
        </View>
      </View>

      {/* Manual Entry Button */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.manualButton}
          onPress={handleManualEntry}
          disabled={scanned}
        >
          <Text style={styles.manualButtonText}>Enter Code Manually</Text>
        </TouchableOpacity>
      </View>

      {/* Redeem Modal */}
      <Modal
        visible={showRedeemModal}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setShowRedeemModal(false);
          setScanned(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.redeemModal}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <CheckCircle size={48} color="#10B981" />
                <Text style={styles.modalTitle}>Coupon Found!</Text>
              </View>

              {couponData && (
                <>
                  <View style={styles.couponInfo}>
                    <Text style={styles.couponName}>{couponData.name}</Text>
                    {couponData.description && (
                      <Text style={styles.couponDescription}>
                        {couponData.description}
                      </Text>
                    )}
                    <View style={styles.couponDiscount}>
                      <Text style={styles.couponDiscountText}>
                        {couponData.type === 'percentage'
                          ? `${couponData.value}% OFF`
                          : `₹${couponData.value} OFF`}
                      </Text>
                    </View>
                    {couponData.minPurchaseAmount && (
                      <Text style={styles.couponCondition}>
                        Min. purchase: ₹{couponData.minPurchaseAmount}
                      </Text>
                    )}
                  </View>

                  <View style={styles.inputSection}>
                    <Text style={styles.inputLabel}>Customer ID *</Text>
                    <TextInput
                      style={styles.input}
                      value={customerId}
                      onChangeText={setCustomerId}
                      placeholder="Enter customer ID"
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>

                  <View style={styles.inputSection}>
                    <Text style={styles.inputLabel}>Order Amount (₹) *</Text>
                    <TextInput
                      style={styles.input}
                      value={orderAmount}
                      onChangeText={setOrderAmount}
                      placeholder="0.00"
                      keyboardType="decimal-pad"
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>

                  {orderAmount && parseFloat(orderAmount) > 0 && (
                    <View style={styles.discountPreview}>
                      <Text style={styles.discountPreviewLabel}>
                        Discount to be applied:
                      </Text>
                      <Text style={styles.discountPreviewValue}>
                        ₹{calculateDiscount().toFixed(2)}
                      </Text>
                    </View>
                  )}

                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => {
                        setShowRedeemModal(false);
                        setScanned(false);
                        setCouponData(null);
                        setOrderAmount('');
                        setCustomerId('');
                      }}
                      disabled={redeeming}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.redeemButton, redeeming && styles.redeemButtonDisabled]}
                      onPress={handleRedeem}
                      disabled={redeeming}
                    >
                      <Text style={styles.redeemButtonText}>
                        {redeeming ? 'Redeeming...' : 'Redeem'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default CouponScannerScreen;
