import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from "react-native";
// import { Camera, MapPin, Upload, CheckCircle, Clock, ChevronRight, Store, FileText } from 'lucide-react';
import {
  Camera,
  MapPin,
  Upload,
  CheckCircle,
  Clock,
  ChevronRight,
  Store,
  FileText,
  ChevronLeft,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import {styles} from "./styles"
import { storeService } from "../../services";

interface StorePhoto {
  id: number;
  name: string;
}

interface Document {
  name: string;
  uploaded: boolean;
}

interface FormData {
  storeName: string;
  category: string;
  description: string;
  address: string;
  zipCode: string;
  latitude: string;
  longitude: string;
  storePhotos: StorePhoto[];
  gstDocument: Document | null;
  licenseDocument: Document | null;
}

const StoreSetupWizard = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<FormData>({
    storeName: "",
    category: "",
    description: "",
    address: "",
    zipCode: "",
    latitude: "",
    longitude: "",
    storePhotos: [],
    gstDocument: null,
    licenseDocument: null,
  });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigation = useNavigation() 
  const categories = [
    "Restaurant",
    "Grocery",
    "Fashion",
    "Electronics",
    "Pharmacy",
    "Other",
  ];

  const updateField = useCallback((field: keyof FormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const simulateUpload = () => {
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, 200);
  };

  const handleFileUpload = (type: "photo" | "gst" | "license") => {
    simulateUpload();
    if (type === "photo") {
      updateField("storePhotos", [
        ...formData.storePhotos,
        { id: Date.now(), name: `photo_${Date.now()}.jpg` },
      ]);
    } else if (type === "gst") {
      updateField("gstDocument", {
        name: "GST_Certificate.pdf",
        uploaded: true,
      });
    } else if (type === "license") {
      updateField("licenseDocument", {
        name: "Business_License.pdf",
        uploaded: true,
      });
    }
  };

  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
      setError(null); // Clear error when moving to next step
    }
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const handleSubmit = async () => {
    // Validate required fields
    if (!formData.storeName) {
      setError("Store name is required");
      return;
    }
    if (!formData.category) {
      setError("Category is required");
      return;
    }
    if (!formData.description) {
      setError("Description is required");
      return;
    }
    if (!formData.address) {
      setError("Address is required");
      return;
    }
    if (!formData.zipCode) {
      setError("Zip code is required");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Map form data to API format
      const location: any = {
        address: formData.address,
        zip: formData.zipCode,
      };

      // Add geo coordinates if available
      if (formData.latitude && formData.longitude) {
        const lat = parseFloat(formData.latitude);
        const lng = parseFloat(formData.longitude);
        if (!isNaN(lat) && !isNaN(lng)) {
          location.geo = {
            type: "Point",
            coordinates: [lng, lat], // MongoDB uses [longitude, latitude]
          };
        }
      }

      // Prepare metadata with license document info
      // Note: Backend expects Map<string, string>, but plain object will be converted
      const metadata: Record<string, string> = {};
      if (formData.licenseDocument) {
        metadata.licenseDocument = formData.licenseDocument.name;
      }

      // Prepare photos array - send empty array if no photos (model expects ObjectId[])
      // TODO: Replace with actual photo ObjectIds when file upload is implemented
      const photos: string[] = []; // Empty array for now since we don't have actual photo IDs yet

      // Generate a valid MongoDB ObjectId for testing
      // ObjectId is 24 hex characters (12 bytes)
      // TODO: Replace with actual ownerId from auth when authentication is added
      const generateObjectId = (): string => {
        const timestamp = Math.floor(new Date().getTime() / 1000).toString(16);
        const machineId = '123456'; // 6 hex chars
        const processId = '1234'; // 4 hex chars
        const counter = Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'); // 6 hex chars
        return (timestamp + machineId + processId + counter).padEnd(24, '0').substring(0, 24);
      };
      
      const tempOwnerId = generateObjectId();

      // Prepare store data matching the model schema
      const storeData = {
        ownerId: tempOwnerId, // Valid ObjectId format for testing
        name: formData.storeName,
        category: formData.category || undefined,
        description: formData.description || undefined,
        location: Object.keys(location).length > 0 ? location : undefined,
        photos: photos.length > 0 ? photos : undefined, // Send undefined if empty (backend will default to [])
        gstDocument: undefined, // TODO: Replace with actual document ObjectId when file upload is implemented
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
      };

      // Call the API
      const createdStore = await storeService.add(storeData);
      
      console.log("Store created successfully:", createdStore);
      setIsSubmitted(true);
    } catch (err: any) {
      console.error("Error creating store:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to create store. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const ProgressBar = () => (
    <View style={styles.progressContainer}>
      {[1, 2, 3, 4].map((step) => (
        <View key={step} style={styles.progressStep}>
          <View
            style={[
              styles.progressCircle,
              currentStep >= step && styles.progressCircleActive,
            ]}
          >
            {currentStep > step ? (
              <CheckCircle size={16} color="#fff" />
            ) : (
              <Text style={styles.progressNumber}>{step}</Text>
            )}
          </View>
          {step < 4 && (
            <View
              style={[
                styles.progressLine,
                currentStep > step && styles.progressLineActive,
              ]}
            />
          )}
        </View>
      ))}
    </View>
  );

  const Step1 = useMemo(() => (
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
          onChangeText={(text) => updateField("storeName", text)}
          placeholderTextColor="#9CA3AF"
          autoCapitalize="words"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Category *</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
        >
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                formData.category === cat && styles.categoryChipActive,
              ]}
              onPress={() => updateField("category", cat)}
            >
              <Text
                style={[
                  styles.categoryText,
                  formData.category === cat && styles.categoryTextActive,
                ]}
              >
                {cat}
              </Text>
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
          onChangeText={(text) => updateField("description", text)}
          multiline
          numberOfLines={4}
          placeholderTextColor="#9CA3AF"
          autoCapitalize="sentences"
        />
      </View>
    </View>
  ), [formData.storeName, formData.category, formData.description, updateField]);

  const Step2 = useMemo(() => (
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
          onChangeText={(text) => updateField("address", text)}
          multiline
          numberOfLines={3}
          placeholderTextColor="#9CA3AF"
          autoCapitalize="words"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Zip Code *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter zip code"
          value={formData.zipCode}
          onChangeText={(text) => updateField("zipCode", text)}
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
            onChangeText={(text) => updateField("latitude", text)}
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
            onChangeText={(text) => updateField("longitude", text)}
            keyboardType="decimal-pad"
            placeholderTextColor="#9CA3AF"
          />
        </View>
      </View>
    </View>
  ), [formData.address, formData.zipCode, formData.latitude, formData.longitude, updateField]);

  const Step3 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.iconHeader}>
        <View style={styles.iconCircle}>
          <Upload size={32} color="#7C3AED" />
        </View>
        <Text style={styles.stepTitle}>Upload Documents</Text>
        <Text style={styles.stepSubtitle}>
          Add photos and verification documents
        </Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Store Photos *</Text>
        <Text style={styles.helperText}>
          Upload at least 3 photos of your store
        </Text>

        <View style={styles.photoGrid}>
          {formData.storePhotos.map((photo, index) => (
            <View key={photo.id} style={styles.photoItem}>
              <Camera size={24} color="#7C3AED" />
              <Text style={styles.photoName}>Photo {index + 1}</Text>
            </View>
          ))}
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={() => handleFileUpload("photo")}
          >
            <Upload size={24} color="#7C3AED" />
            <Text style={styles.uploadButtonText}>Add Photo</Text>
          </TouchableOpacity>
        </View>
      </View>

      {uploadProgress > 0 && uploadProgress < 100 && (
        <View style={styles.progressBarContainer}>
          <View style={styles.progressBarBg}>
            <View
              style={[styles.progressBarFill, { width: `${uploadProgress}%` }]}
            />
          </View>
          <Text style={styles.progressText}>{uploadProgress}%</Text>
        </View>
      )}

      <View style={styles.inputGroup}>
        <Text style={styles.label}>GST Certificate *</Text>
        <TouchableOpacity
          style={styles.documentUpload}
          onPress={() => handleFileUpload("gst")}
        >
          <FileText
            size={24}
            color={formData.gstDocument ? "#10B981" : "#7C3AED"}
          />
          <View style={styles.documentInfo}>
            <Text style={styles.documentText}>
              {formData.gstDocument
                ? formData.gstDocument.name
                : "Upload GST Certificate"}
            </Text>
            <Text style={styles.documentSubtext}>
              PDF, JPG or PNG (Max 5MB)
            </Text>
          </View>
          {formData.gstDocument && <CheckCircle size={20} color="#10B981" />}
        </TouchableOpacity>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Business License *</Text>
        <TouchableOpacity
          style={styles.documentUpload}
          onPress={() => handleFileUpload("license")}
        >
          <FileText
            size={24}
            color={formData.licenseDocument ? "#10B981" : "#7C3AED"}
          />
          <View style={styles.documentInfo}>
            <Text style={styles.documentText}>
              {formData.licenseDocument
                ? formData.licenseDocument.name
                : "Upload Business License"}
            </Text>
            <Text style={styles.documentSubtext}>
              PDF, JPG or PNG (Max 5MB)
            </Text>
          </View>
          {formData.licenseDocument && (
            <CheckCircle size={20} color="#10B981" />
          )}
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
          <Text style={styles.reviewValue}>
            {formData.storeName || "Not provided"}
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Category</Text>
          <Text style={styles.reviewValue}>
            {formData.category || "Not selected"}
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Description</Text>
          <Text style={styles.reviewValue}>
            {formData.description || "Not provided"}
          </Text>
        </View>
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewSectionTitle}>Location</Text>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Address</Text>
          <Text style={styles.reviewValue}>
            {formData.address || "Not provided"}
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Zip Code</Text>
          <Text style={styles.reviewValue}>
            {formData.zipCode || "Not provided"}
          </Text>
        </View>
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewSectionTitle}>Documents</Text>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Store Photos</Text>
          <Text style={styles.reviewValue}>
            {formData.storePhotos.length} photos uploaded
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>GST Certificate</Text>
          <Text style={styles.reviewValue}>
            {formData.gstDocument ? "✓ Uploaded" : "Not uploaded"}
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Business License</Text>
          <Text style={styles.reviewValue}>
            {formData.licenseDocument ? "✓ Uploaded" : "Not uploaded"}
          </Text>
        </View>
      </View>

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          By submitting, you agree to our Terms of Service and confirm that all
          information provided is accurate.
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
        Your store setup has been submitted successfully. Our team will review
        your information and documents.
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
        You'll receive an email notification once your store is approved. You
        can check the status anytime in your dashboard.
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
      {/* Header */}
      <View style={styles.globalHeader}>
        <TouchableOpacity
          style={styles.globalButton}
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.globalHeaderTitle}>Manage Store</Text>
        <View style={styles.globalPlaceholder} />
      </View>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Store Setup</Text>
        <Text style={styles.headerSubtitle}>Step {currentStep} of 4</Text>
      </View>

      <ProgressBar />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {currentStep === 1 && Step1}
        {currentStep === 2 && Step2}
        {currentStep === 3 && <Step3 />}
        {currentStep === 4 && <Step4 />}
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.buttonContainer}>
        {currentStep > 1 && (
          <TouchableOpacity style={styles.backButton} onPress={prevStep}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            styles.nextButton,
            currentStep === 1 && styles.nextButtonFull,
            isLoading && styles.nextButtonDisabled,
          ]}
          onPress={currentStep === 4 ? handleSubmit : nextStep}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Text style={styles.nextButtonText}>
                {currentStep === 4 ? "Submit for Review" : "Continue"}
              </Text>
              <ChevronRight size={20} color="#fff" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};


export default StoreSetupWizard;
