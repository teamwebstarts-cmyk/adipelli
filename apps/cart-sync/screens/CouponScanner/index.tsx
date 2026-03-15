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
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { ChevronLeft, Camera as CameraIcon, CheckCircle, XCircle } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from './styles';
import { CameraView, useCameraPermissions } from 'expo-camera';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;

const maskPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return 'xxxx';
  const last4 = digits.slice(-4);
  return 'x'.repeat(digits.length - 4) + last4;
};

const maskEmail = (email: string) => {
  const at = email.indexOf('@');
  if (at === -1) return 'xxxxxx@...';
  const local = email.slice(0, at);
  const domain = email.slice(at);
  const visible = local.length <= 4 ? '' : local.slice(-4);
  const masked = 'x'.repeat(Math.max(0, local.length - 4)) + visible;
  return (masked || 'xxxx') + domain;
};

interface RedemptionData {
  _id: string;
  uniqueCode: string;
  status: 'scratched' | 'redeemed';
  userId: {
    _id: string;
    name: string;
    email?: string;
    phone?: string;
  };
  couponId: {
    _id: string;
    name: string;
    description?: string;
    type: 'percentage' | 'fixed' | 'free_shipping';
    value: number;
    minPurchaseAmount?: number;
    maxDiscountAmount?: number;
    products?: Array<{
      _id: string;
      name: string;
    }>;
  };
}

const CouponScannerScreen = () => {
  const navigation = useNavigation();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [redemptionData, setRedemptionData] = useState<RedemptionData | null>(null);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [orderAmount, setOrderAmount] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [showManualEntryModal, setShowManualEntryModal] = useState(false);
  const [manualCode, setManualCode] = useState('');

  const requestCameraPermission = async () => {
    if (!permission?.granted) {
      await requestPermission();
    }
  };

  const handleBarCodeScanned = async ({ type, data }: { type: string; data: string }) => {
    setScanned(true);
    
    try {
      const { couponService } = await import('../../services/coupon');
      const redemption = await couponService.getByUniqueCode(data);
      
      setRedemptionData(redemption as RedemptionData);
      setShowRedeemModal(true);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Invalid coupon code');
      setScanned(false);
    }
  };

  const calculateDiscount = () => {
    if (!redemptionData || !orderAmount) return 0;
    
    const amount = parseFloat(orderAmount);
    if (isNaN(amount)) return 0;
    
    const coupon = redemptionData.couponId;
    if (coupon.type === 'percentage') {
      let discount = (amount * coupon.value) / 100;
      if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
        discount = coupon.maxDiscountAmount;
      }
      return discount;
    } else if (coupon.type === 'fixed') {
      return Math.min(coupon.value, amount);
    }
    return 0;
  };

  const handleRedeem = async () => {
    if (!redemptionData) return;
    
    const amount = parseFloat(orderAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid order amount');
      return;
    }
    
    const coupon = redemptionData.couponId;
    if (coupon.minPurchaseAmount && amount < coupon.minPurchaseAmount) {
      Alert.alert(
        'Minimum Purchase Required',
        `Minimum purchase amount is $${coupon.minPurchaseAmount}`
      );
      return;
    }
    
    try {
      setRedeeming(true);
      
      const { couponService } = await import('../../services/coupon');
      await couponService.redeem(redemptionData.uniqueCode, {
        orderAmount: amount,
      });
      
      Alert.alert(
        'Success',
        `Coupon redeemed successfully!\nDiscount: $${calculateDiscount().toFixed(2)}`,
        [
          {
            text: 'OK',
            onPress: () => {
              setShowRedeemModal(false);
              setRedemptionData(null);
              setOrderAmount('');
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
    setManualCode('');
    setShowManualEntryModal(true);
  };

  const handleManualSubmit = () => {
    if (manualCode.trim()) {
      setShowManualEntryModal(false);
      handleBarCodeScanned({ type: 'manual', data: manualCode.trim().toUpperCase() });
      setManualCode('');
    } else {
      Alert.alert('Error', 'Please enter a coupon code');
    }
  };

  if (permission === null) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerPattern}>
            <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
            <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
          </View>
          <View style={styles.headerContent}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
              <ChevronLeft size={isSmallScreen ? 20 : 24} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>Scan Coupon</Text>
              <Text style={styles.headerSubtitle}>Redeem customer coupons</Text>
            </View>
            <View style={styles.placeholder} />
          </View>
        </View>
        <View style={styles.permissionLoadingWrap}>
          <Text style={styles.permissionLoadingText}>Requesting camera access...</Text>
        </View>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerPattern}>
            <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
            <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
          </View>
          <View style={styles.headerContent}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
              <ChevronLeft size={isSmallScreen ? 20 : 24} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>Scan Coupon</Text>
              <Text style={styles.headerSubtitle}>Redeem customer coupons</Text>
            </View>
            <View style={styles.placeholder} />
          </View>
        </View>
        <View style={styles.permissionWrap}>
          <View style={styles.permissionCard}>
            <View style={styles.permissionIconWrap}>
              <CameraIcon size={48} color="#166534" strokeWidth={1.5} />
            </View>
            <Text style={styles.permissionTitle}>Camera access required</Text>
            <Text style={styles.permissionSubtext}>
              We need camera permission to scan coupon barcodes. Please allow access to continue.
            </Text>
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={requestCameraPermission}
              activeOpacity={0.8}
            >
              <CameraIcon size={20} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.permissionButtonText}>Allow Camera Access</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      {/* Header - Consistent with Settings/Inventory/Dashboard */}
      <View style={styles.header}>
        {/* Decorative Pattern Circles */}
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
            <Text style={styles.headerTitle}>Scan Coupon</Text>
            <Text style={styles.headerSubtitle}>Redeem customer coupons</Text>
          </View>
          <View style={styles.placeholder} />
        </View>
      </View>

      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ['code128'],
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
            Align barcode within the frame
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
        statusBarTranslucent
      >
        <View style={styles.modalOverlayWrapper}>
          <View style={styles.modalOverlayBg} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
          >
          <View style={styles.redeemModal}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 24 }}
            >
              <View style={styles.modalHeader}>
                <CheckCircle size={48} color="#10B981" />
                <Text style={styles.modalTitle}>Coupon Found!</Text>
              </View>

              {redemptionData && (
                <>
                  {/* Customer Info */}
                  <View style={styles.customerInfo}>
                    <Text style={styles.sectionTitle}>Customer Details</Text>
                    <Text style={styles.customerName}>{redemptionData.userId.name}</Text>
                    {redemptionData.userId.email && (
                      <Text style={styles.customerEmail}>{maskEmail(redemptionData.userId.email)}</Text>
                    )}
                    {!redemptionData.userId.email && redemptionData.userId.phone && (
                      <Text style={styles.customerEmail}>{maskPhone(redemptionData.userId.phone)}</Text>
                    )}
                  </View>

                  {/* Coupon Info */}
                  <View style={styles.couponInfo}>
                    <Text style={styles.sectionTitle}>Coupon Details</Text>
                    <Text style={styles.couponName}>{redemptionData.couponId.name}</Text>
                    {redemptionData.couponId.description && (
                      <Text style={styles.couponDescription}>
                        {redemptionData.couponId.description}
                      </Text>
                    )}
                    <View style={styles.couponDiscount}>
                      <Text style={styles.couponDiscountText}>
                        {redemptionData.couponId.type === 'percentage'
                          ? `${redemptionData.couponId.value}% OFF`
                          : redemptionData.couponId.type === 'fixed'
                          ? `$${redemptionData.couponId.value} OFF`
                          : 'FREE SHIPPING'}
                      </Text>
                    </View>
                    {redemptionData.couponId.minPurchaseAmount && (
                      <Text style={styles.couponCondition}>
                        Min. purchase: ${redemptionData.couponId.minPurchaseAmount}
                      </Text>
                    )}
                    {redemptionData.couponId.maxDiscountAmount && (
                      <Text style={styles.couponCondition}>
                        Max. discount: ${redemptionData.couponId.maxDiscountAmount}
                      </Text>
                    )}
                  </View>

                  {/* Applicable Products */}
                  {redemptionData.couponId.products && redemptionData.couponId.products.length > 0 && (
                    <View style={styles.productsInfo}>
                      <Text style={styles.sectionTitle}>Applicable Products</Text>
                      {redemptionData.couponId.products.map((product) => (
                        <Text key={product._id} style={styles.productItem}>
                          • {product.name}
                        </Text>
                      ))}
                    </View>
                  )}

                  <View style={styles.inputSection}>
                    <Text style={styles.inputLabel}>Order Amount ($) *</Text>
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
                        ${calculateDiscount().toFixed(2)}
                      </Text>
                    </View>
                  )}

                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => {
                        setShowRedeemModal(false);
                        setScanned(false);
                        setRedemptionData(null);
                        setOrderAmount('');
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
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Manual Entry Modal */}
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
            style={styles.modalOverlayCentered}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
          >
          <TouchableOpacity 
            style={styles.modalOverlayCentered} 
            activeOpacity={1} 
            onPress={() => {
              setShowManualEntryModal(false);
              setManualCode('');
            }}
          >
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
              <View style={styles.manualEntryModal}>
                <Text style={styles.manualEntryTitle}>Enter Coupon Code</Text>
                <Text style={styles.manualEntrySubtitle}>
                  Enter the 8-character code shown on the customer's screen
                </Text>
                <TextInput
                  style={styles.manualEntryInput}
                  value={manualCode}
                  onChangeText={setManualCode}
                  placeholder="e.g. K3U051F0"
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={8}
                  autoFocus
                />
                <View style={styles.manualEntryActions}>
                  <TouchableOpacity
                    style={styles.manualEntryCancelButton}
                    onPress={() => {
                      setShowManualEntryModal(false);
                      setManualCode('');
                    }}
                  >
                    <Text style={styles.manualEntryCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.manualEntrySubmitButton}
                    onPress={handleManualSubmit}
                  >
                    <Text style={styles.manualEntrySubmitText}>Submit</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
};

export default CouponScannerScreen;
