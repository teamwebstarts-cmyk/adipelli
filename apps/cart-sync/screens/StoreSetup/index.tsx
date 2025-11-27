import React, { useState } from 'react';
import {
 View,
 Text,
 TextInput,
 TouchableOpacity,
 ScrollView,
 StyleSheet,
 Platform,
 ActivityIndicator
} from 'react-native';
// import { Camera, MapPin, Upload, CheckCircle, Clock, ChevronRight, Store, FileText } from 'lucide-react';
import { Camera, MapPin, Upload, CheckCircle, Clock, ChevronRight, Store, FileText } from 'lucide-react-native';
const StoreSetupWizard = () => {
 const [currentStep, setCurrentStep] = useState(1);
 const [formData, setFormData] = useState({
   storeName: '',
   category: '',
   description: '',
   address: '',
   zipCode: '',
   latitude: '',
   longitude: '',
   storePhotos: [],
   gstDocument: null,
   licenseDocument: null
 });
 const [uploadProgress, setUploadProgress] = useState(0);
 const [isSubmitted, setIsSubmitted] = useState(false);


 const categories = ['Restaurant', 'Grocery', 'Fashion', 'Electronics', 'Pharmacy', 'Other'];


 const updateField = (field, value) => {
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


 const handleFileUpload = (type) => {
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
             <CheckCircle size={16} color="#fff" />
           ) : (
             <Text style={styles.progressNumber}>{step}</Text>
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
         <Store size={32} color="#7C3AED" />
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
       <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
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
       />
     </View>
   </View>
 );


 const Step2 = () => (
   <View style={styles.stepContainer}>
     <View style={styles.iconHeader}>
       <View style={styles.iconCircle}>
         <MapPin size={32} color="#7C3AED" />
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


     <View style={styles.mapContainer}>
       <MapPin size={24} color="#7C3AED" style={styles.mapIcon} />
       <View style={styles.mapPlaceholder}>
         <Text style={styles.mapText}>Tap to set location on map</Text>
       </View>
     </View>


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
         <Upload size={32} color="#7C3AED" />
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
             <Camera size={24} color="#7C3AED" />
             <Text style={styles.photoName}>Photo {index + 1}</Text>
           </View>
         ))}
         <TouchableOpacity
           style={styles.uploadButton}
           onPress={() => handleFileUpload('photo')}
         >
           <Upload size={24} color="#7C3AED" />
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
         <FileText size={24} color={formData.gstDocument ? "#10B981" : "#7C3AED"} />
         <View style={styles.documentInfo}>
           <Text style={styles.documentText}>
             {formData.gstDocument ? formData.gstDocument.name : 'Upload GST Certificate'}
           </Text>
           <Text style={styles.documentSubtext}>PDF, JPG or PNG (Max 5MB)</Text>
         </View>
         {formData.gstDocument && <CheckCircle size={20} color="#10B981" />}
       </TouchableOpacity>
     </View>


     <View style={styles.inputGroup}>
       <Text style={styles.label}>Business License *</Text>
       <TouchableOpacity
         style={styles.documentUpload}
         onPress={() => handleFileUpload('license')}
       >
         <FileText size={24} color={formData.licenseDocument ? "#10B981" : "#7C3AED"} />
         <View style={styles.documentInfo}>
           <Text style={styles.documentText}>
             {formData.licenseDocument ? formData.licenseDocument.name : 'Upload Business License'}
           </Text>
           <Text style={styles.documentSubtext}>PDF, JPG or PNG (Max 5MB)</Text>
         </View>
         {formData.licenseDocument && <CheckCircle size={20} color="#10B981" />}
       </TouchableOpacity>
     </View>
   </View>
 );


 const Step4 = () => (
   <View style={styles.stepContainer}>
     <View style={styles.iconHeader}>
       <View style={styles.iconCircle}>
         <CheckCircle size={32} color="#7C3AED" />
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
       <Clock size={64} color="#7C3AED" />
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
     <View style={styles.container}>
       <ApprovalPending />
     </View>
   );
 }


 return (
   <View style={styles.container}>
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
         <ChevronRight size={20} color="#fff" />
       </TouchableOpacity>
     </View>
   </View>
 );
};


const styles = StyleSheet.create({
 container: {
   flex: 1,
   backgroundColor: '#F9FAFB',
 },
 header: {
   backgroundColor: '#fff',
   paddingTop: Platform.OS === 'ios' ? 60 : 40,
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
 categoryScroll: {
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
   position: 'relative',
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
   position: 'absolute',
   top: '50%',
   left: '50%',
   marginTop: -32,
   marginLeft: -12,
   zIndex: 1,
 },
 mapText: {
   marginTop: 40,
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
   fontWeight: '700',
   color: '#111827',
   marginBottom: 16,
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
   marginTop: 8,
 },
 disclaimerText: {
   fontSize: 12,
   color: '#92400E',
   lineHeight: 18,
 },
 buttonContainer: {
   flexDirection: 'row',
   padding: 20,
   backgroundColor: '#fff',
   borderTopWidth: 1,
   borderTopColor: '#E5E7EB',
   gap: 12,
 },
 backButton: {
   flex: 1,
   backgroundColor: '#fff',
   borderWidth: 1,
   borderColor: '#D1D5DB',
   borderRadius: 12,
   padding: 16,
   alignItems: 'center',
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
   padding: 16,
   flexDirection: 'row',
   alignItems: 'center',
   justifyContent: 'center',
 },
 nextButtonFull: {
   flex: 1,
 },
 nextButtonText: {
   fontSize: 16,
   fontWeight: '600',
   color: '#fff',
   marginRight: 8,
 },
 approvalContainer: {
   flex: 1,
   alignItems: 'center',
   justifyContent: 'center',
   padding: 20,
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
   fontSize: 16,
   color: '#6B7280',
   textAlign: 'center',
   marginBottom: 32,
   lineHeight: 24,
 },
 approvalInfo: {
   width: '100%',
   backgroundColor: '#fff',
   borderRadius: 12,
   padding: 20,
   marginBottom: 24,
 },
 approvalInfoItem: {
   marginBottom: 16,
 },
 approvalInfoLabel: {
   fontSize: 12,
   color: '#6B7280',
   marginBottom: 8,
 },
 statusBadge: {
   backgroundColor: '#FEF3C7',
   paddingVertical: 6,
   paddingHorizontal: 12,
   borderRadius: 16,
   alignSelf: 'flex-start',
 },
 statusText: {
   fontSize: 14,
   fontWeight: '600',
   color: '#92400E',
 },
 approvalInfoValue: {
   fontSize: 16,
   fontWeight: '600',
   color: '#111827',
 },
 approvalNote: {
   fontSize: 14,
   color: '#6B7280',
   textAlign: 'center',
   lineHeight: 20,
 },
});


export default StoreSetupWizard;