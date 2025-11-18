import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StoreSetupFormData } from '../../types';

const StoreSetupScreen: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<StoreSetupFormData>({
    storeName: '',
    category: '',
    description: '',
    address: '',
    zipCode: '',
    latitude: '',
    longitude: '',
    storePhotos: [],
    gstDocument: null,
    licenseDocument: null,
  });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const router = useRouter();

  const categories = ['Restaurant', 'Grocery', 'Fashion', 'Electronics', 'Pharmacy', 'Other'];

  const updateField = (field: keyof StoreSetupFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const simulateUpload = () => {
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, 200);
  };

  const handleFileUpload = (type: 'photo' | 'gst' | 'license') => {
    simulateUpload();
    if (type === 'photo') {
      updateField('storePhotos', [...formData.storePhotos, { id: Date.now(), name: `photo_${Date.now()}.jpg` }]);
    } else if (type === 'gst') {
      updateField('gstDocument', { name: 'GST_Certificate.pdf', uploaded: true });
    } else if (type === 'license') {
      updateField('licenseDocument', { name: 'Business_License.pdf', uploaded: true });
    }
  };

  const nextStep = () => {
    if (currentStep < 4) setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const handleSubmit = () => {
    setIsSubmitted(true);
    // Navigate to verification screen after a short delay
    setTimeout(() => {
      router.replace('/store-verification');
    }, 2000);
  };

  const ProgressBar = () => (
    <View style={styles.progressContainer}>
      {[1, 2, 3, 4].map((step) => (
        <View key={step} style={styles.progressStep}>
          <View style={[
            styles.progressCircle,
            currentStep >= step && styles.progressCircleActive
          ]}>
            {currentStep > step ? (
              <Ionicons name="checkmark" size={16} color="#fff" />
            ) : (
              <Text style={[styles.progressNumber, currentStep >= step && { color: '#fff' }]}>{step}</Text>
            )}
          </View>
          {step < 4 && (
            <View style={[
              styles.progressLine,
              currentStep > step && styles.progressLineActive
            ]} />
          )}
        </View>
      ))}
    </View>
  );

  const Step1 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.iconHeader}>
        <View style={styles.iconCircle}>
          <Ionicons name="storefront" size={32} color="#7C3AED" />
        </View>
        <Text style={styles.stepTitle}>Store Information</Text>
        <Text style={styles.stepSubtitle}>Tell us about your store</Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Store Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your store name"
          value={formData.storeName}
          onChangeText={(text) => updateField('storeName', text)}
          placeholderTextColor="#9CA3AF"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Category *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.categoryRow}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryChip,
                  formData.category === cat && styles.categoryChipActive
                ]}
                onPress={() => updateField('category', cat)}
              >
                <Text style={[
                  styles.categoryText,
                  formData.category === cat && styles.categoryTextActive
                ]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Description *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe your store and what you offer"
          value={formData.description}
          onChangeText={(text) => updateField('description', text)}
          multiline
          numberOfLines={4}
          placeholderTextColor="#9CA3AF"
          textAlignVertical="top"
        />
      </View>
    </View>
  );

  const Step2 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.iconHeader}>
        <View style={styles.iconCircle}>
          <Ionicons name="location" size={32} color="#7C3AED" />
        </View>
        <Text style={styles.stepTitle}>Location Details</Text>
        <Text style={styles.stepSubtitle}>Where is your store located?</Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Store Address *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Enter full address"
          value={formData.address}
          onChangeText={(text) => updateField('address', text)}
          multiline
          numberOfLines={3}
          placeholderTextColor="#9CA3AF"
          textAlignVertical="top"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Zip Code *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter zip code"
          value={formData.zipCode}
          onChangeText={(text) => updateField('zipCode', text)}
          keyboardType="numeric"
          placeholderTextColor="#9CA3AF"
        />
      </View>

      <TouchableOpacity style={styles.mapContainer}>
        <View style={styles.mapPlaceholder}>
          <Ionicons name="location" size={24} color="#7C3AED" style={styles.mapIcon} />
          <Text style={styles.mapText}>Tap to set location on map</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.coordinatesRow}>
        <View style={styles.coordinateInput}>
          <Text style={styles.label}>Latitude</Text>
          <TextInput
            style={styles.input}
            placeholder="0.000000"
            value={formData.latitude}
            onChangeText={(text) => updateField('latitude', text)}
            keyboardType="decimal-pad"
            placeholderTextColor="#9CA3AF"
          />
        </View>
        <View style={styles.coordinateInput}>
          <Text style={styles.label}>Longitude</Text>
          <TextInput
            style={styles.input}
            placeholder="0.000000"
            value={formData.longitude}
            onChangeText={(text) => updateField('longitude', text)}
            keyboardType="decimal-pad"
            placeholderTextColor="#9CA3AF"
          />
        </View>
      </View>
    </View>
  );

  const Step3 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.iconHeader}>
        <View style={styles.iconCircle}>
          <Ionicons name="cloud-upload" size={32} color="#7C3AED" />
        </View>
        <Text style={styles.stepTitle}>Upload Documents</Text>
        <Text style={styles.stepSubtitle}>Add photos and verification documents</Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Store Photos *</Text>
        <Text style={styles.helperText}>Upload at least 3 photos of your store</Text>
        
        <View style={styles.photoGrid}>
          {formData.storePhotos.map((photo, index) => (
            <View key={photo.id} style={styles.photoItem}>
              <Ionicons name="camera" size={24} color="#7C3AED" />
              <Text style={styles.photoName}>Photo {index + 1}</Text>
            </View>
          ))}
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={() => handleFileUpload('photo')}
          >
            <Ionicons name="add" size={24} color="#7C3AED" />
            <Text style={styles.uploadButtonText}>Add Photo</Text>
          </TouchableOpacity>
        </View>
      </View>

      {uploadProgress > 0 && uploadProgress < 100 && (
        <View style={styles.progressBarContainer}>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${uploadProgress}%` }]} />
          </View>
          <Text style={styles.progressText}>{uploadProgress}%</Text>
        </View>
      )}

      <View style={styles.inputGroup}>
        <Text style={styles.label}>GST Certificate *</Text>
        <TouchableOpacity
          style={styles.documentUpload}
          onPress={() => handleFileUpload('gst')}
        >
          <Ionicons name="document-text" size={24} color={formData.gstDocument ? "#10B981" : "#7C3AED"} />
          <View style={styles.documentInfo}>
            <Text style={styles.documentText}>
              {formData.gstDocument ? formData.gstDocument.name : 'Upload GST Certificate'}
            </Text>
            <Text style={styles.documentSubtext}>PDF, JPG or PNG (Max 5MB)</Text>
          </View>
          {formData.gstDocument && <Ionicons name="checkmark-circle" size={20} color="#10B981" />}
        </TouchableOpacity>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Business License *</Text>
        <TouchableOpacity
          style={styles.documentUpload}
          onPress={() => handleFileUpload('license')}
        >
          <Ionicons name="document-text" size={24} color={formData.licenseDocument ? "#10B981" : "#7C3AED"} />
          <View style={styles.documentInfo}>
            <Text style={styles.documentText}>
              {formData.licenseDocument ? formData.licenseDocument.name : 'Upload Business License'}
            </Text>
            <Text style={styles.documentSubtext}>PDF, JPG or PNG (Max 5MB)</Text>
          </View>
          {formData.licenseDocument && <Ionicons name="checkmark-circle" size={20} color="#10B981" />}
        </TouchableOpacity>
      </View>
    </View>
  );

  const Step4 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.iconHeader}>
        <View style={styles.iconCircle}>
          <Ionicons name="checkmark-circle" size={32} color="#7C3AED" />
        </View>
        <Text style={styles.stepTitle}>Review & Submit</Text>
        <Text style={styles.stepSubtitle}>Please review your information</Text>
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewSectionTitle}>Store Information</Text>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Store Name</Text>
          <Text style={styles.reviewValue}>{formData.storeName || 'Not provided'}</Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Category</Text>
          <Text style={styles.reviewValue}>{formData.category || 'Not selected'}</Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Description</Text>
          <Text style={styles.reviewValue}>{formData.description || 'Not provided'}</Text>
        </View>
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewSectionTitle}>Location</Text>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Address</Text>
          <Text style={styles.reviewValue}>{formData.address || 'Not provided'}</Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Zip Code</Text>
          <Text style={styles.reviewValue}>{formData.zipCode || 'Not provided'}</Text>
        </View>
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewSectionTitle}>Documents</Text>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Store Photos</Text>
          <Text style={styles.reviewValue}>{formData.storePhotos.length} photos uploaded</Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>GST Certificate</Text>
          <Text style={styles.reviewValue}>{formData.gstDocument ? '✓ Uploaded' : 'Not uploaded'}</Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Business License</Text>
          <Text style={styles.reviewValue}>{formData.licenseDocument ? '✓ Uploaded' : 'Not uploaded'}</Text>
        </View>
      </View>

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          By submitting, you agree to our Terms of Service and confirm that all information provided is accurate.
        </Text>
      </View>
    </View>
  );

  const ApprovalPending = () => (
    <View style={styles.approvalContainer}>
      <View style={styles.approvalIcon}>
        <Ionicons name="time" size={64} color="#7C3AED" />
      </View>
      <Text style={styles.approvalTitle}>Verification Pending</Text>
      <Text style={styles.approvalSubtitle}>
        Your store setup has been submitted successfully. Our team will review your information and documents.
      </Text>
      <View style={styles.approvalInfo}>
        <View style={styles.approvalInfoItem}>
          <Text style={styles.approvalInfoLabel}>Status</Text>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>Under Review</Text>
          </View>
        </View>
        <View style={styles.approvalInfoItem}>
          <Text style={styles.approvalInfoLabel}>Expected Time</Text>
          <Text style={styles.approvalInfoValue}>24-48 hours</Text>
        </View>
      </View>
      <Text style={styles.approvalNote}>
        You'll receive an email notification once your store is approved. You can check the status anytime in your dashboard.
      </Text>
    </View>
  );

  if (isSubmitted) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <ApprovalPending />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Store Setup</Text>
        <Text style={styles.headerSubtitle}>Step {currentStep} of 4</Text>
      </View>

      <ProgressBar />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {currentStep === 1 && <Step1 />}
        {currentStep === 2 && <Step2 />}
        {currentStep === 3 && <Step3 />}
        {currentStep === 4 && <Step4 />}
      </ScrollView>

      <View style={styles.buttonContainer}>
        {currentStep > 1 && (
          <TouchableOpacity style={styles.backButton} onPress={prevStep}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.nextButton, currentStep === 1 && styles.nextButtonFull]}
          onPress={currentStep === 4 ? handleSubmit : nextStep}
        >
          <Text style={styles.nextButtonText}>
            {currentStep === 4 ? 'Submit for Review' : 'Continue'}
          </Text>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'ios' ? 20 : 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  progressStep: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCircleActive: {
    backgroundColor: '#7C3AED',
  },
  progressNumber: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '600',
  },
  progressLine: {
    width: 40,
    height: 2,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 4,
  },
  progressLineActive: {
    backgroundColor: '#7C3AED',
  },
  scrollView: {
    flex: 1,
  },
  stepContainer: {
    padding: 20,
  },
  iconHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#111827',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  categoryRow: {
    flexDirection: 'row',
  },
  categoryChip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginRight: 12,
  },
  categoryChipActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  categoryText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  categoryTextActive: {
    color: '#fff',
  },
  mapContainer: {
    marginTop: 16,
    marginBottom: 24,
  },
  mapPlaceholder: {
    height: 200,
    backgroundColor: '#EDE9FE',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#7C3AED',
    borderStyle: 'dashed',
  },
  mapIcon: {
    marginBottom: 8,
  },
  mapText: {
    fontSize: 14,
    color: '#7C3AED',
    fontWeight: '500',
  },
  coordinatesRow: {
    flexDirection: 'row',
    gap: 12,
  },
  coordinateInput: {
    flex: 1,
  },
  helperText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoItem: {
    width: 100,
    height: 100,
    backgroundColor: '#EDE9FE',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoName: {
    marginTop: 8,
    fontSize: 12,
    color: '#7C3AED',
  },
  uploadButton: {
    width: 100,
    height: 100,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#7C3AED',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadButtonText: {
    marginTop: 8,
    fontSize: 12,
    color: '#7C3AED',
    fontWeight: '500',
  },
  progressBarContainer: {
    marginBottom: 24,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#7C3AED',
  },
  progressText: {
    textAlign: 'right',
    marginTop: 4,
    fontSize: 12,
    color: '#6B7280',
  },
  documentUpload: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    padding: 16,
  },
  documentInfo: {
    flex: 1,
    marginLeft: 12,
  },
  documentText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  documentSubtext: {
    fontSize: 12,
    color: '#6B7280',
  },
  reviewSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  reviewSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  reviewItem: {
    marginBottom: 12,
  },
  reviewLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  reviewValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  disclaimer: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  disclaimerText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 18,
  },
  approvalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  approvalIcon: {
    marginBottom: 24,
  },
  approvalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  approvalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  approvalInfo: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  approvalInfoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  approvalInfoLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  approvalInfoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  approvalNote: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 18,
  },
  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  backButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  nextButton: {
    flex: 2,
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  nextButtonFull: {
    flex: 1,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default StoreSetupScreen;

