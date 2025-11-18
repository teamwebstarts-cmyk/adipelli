import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../../types/product';

interface Props {
  onNavigate: (screen: string) => void;
  onSave: (product: Omit<Product, 'id'>) => void;
  selectedProduct?: Product;
}

const ProductFormScreen: React.FC<Props> = ({ onNavigate, onSave, selectedProduct }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    brand: '',
    price: '',
    stock: '',
    sku: '',
    barcode: '',
    image: '📦',
    variants: '',
  });

  useEffect(() => {
    if (selectedProduct) {
      setFormData({
        name: selectedProduct.name,
        description: selectedProduct.description,
        category: selectedProduct.category,
        brand: selectedProduct.brand,
        price: selectedProduct.price,
        stock: selectedProduct.stock,
        sku: selectedProduct.sku,
        barcode: selectedProduct.barcode,
        image: selectedProduct.image,
        variants: selectedProduct.variants || '',
      });
    } else {
      // Reset form for new product
      setFormData({
        name: '',
        description: '',
        category: '',
        brand: '',
        price: '',
        stock: '',
        sku: '',
        barcode: '',
        image: '📦',
        variants: '',
      });
    }
  }, [selectedProduct]);

  const handleSave = () => {
    if (!formData.name || !formData.price || !formData.stock || !formData.sku) {
      Alert.alert('Required Fields', 'Please fill in all required fields (Name, Price, Stock, SKU)');
      return;
    }

    const stockNum = parseInt(formData.stock);
    const status: Product['status'] = stockNum > 20 ? 'In Stock' : stockNum > 0 ? 'Low Stock' : 'Out of Stock';

    onSave({
      ...formData,
      status,
    });

    Alert.alert(
      'Success',
      `Product ${selectedProduct ? 'updated' : 'created'} successfully!`,
      [{ text: 'OK', onPress: () => onNavigate('list') }]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => onNavigate('list')}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {selectedProduct ? 'Edit Product' : 'Add New Product'}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView 
          style={styles.scrollView} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Image Upload Section */}
          <TouchableOpacity style={styles.imageUploadSection} activeOpacity={0.7}>
            <View style={styles.imageUploadIcon}>
              <Ionicons name="camera" size={32} color="#7C3AED" />
            </View>
            <Text style={styles.imageUploadTitle}>Upload Product Image</Text>
            <Text style={styles.imageUploadSubtitle}>JPG, PNG or WEBP (Max 5MB)</Text>
            <Text style={styles.imageUploadHint}>Tap to select image from gallery</Text>
          </TouchableOpacity>

          {/* Basic Information */}
          <View style={styles.formCard}>
            <View style={styles.formSectionHeader}>
              <Ionicons name="cube" size={20} color="#7C3AED" />
              <Text style={styles.formSectionTitle}>Basic Information</Text>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Product Name *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter product name"
                placeholderTextColor="#9CA3AF"
                value={formData.name}
                onChangeText={(text) => setFormData({...formData, name: text})}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Description *</Text>
              <TextInput
                style={[styles.formInput, styles.textArea]}
                placeholder="Enter detailed product description"
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={formData.description}
                onChangeText={(text) => setFormData({...formData, description: text})}
              />
            </View>

            <View style={styles.formRow}>
              <View style={styles.formHalf}>
                <Text style={styles.inputLabel}>Category *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g., Electronics"
                  placeholderTextColor="#9CA3AF"
                  value={formData.category}
                  onChangeText={(text) => setFormData({...formData, category: text})}
                />
              </View>

              <View style={styles.formHalf}>
                <Text style={styles.inputLabel}>Brand *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Enter brand name"
                  placeholderTextColor="#9CA3AF"
                  value={formData.brand}
                  onChangeText={(text) => setFormData({...formData, brand: text})}
                />
              </View>
            </View>
          </View>

          {/* Pricing Information */}
          <View style={styles.formCard}>
            <View style={styles.formSectionHeader}>
              <Ionicons name="pricetag" size={20} color="#7C3AED" />
              <Text style={styles.formSectionTitle}>Pricing Information</Text>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Selling Price *</Text>
              <View style={styles.inputWithIcon}>
                <Text style={styles.inputIcon}>$</Text>
                <TextInput
                  style={[styles.formInput, styles.inputWithPadding]}
                  placeholder="0.00"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="decimal-pad"
                  value={formData.price}
                  onChangeText={(text) => setFormData({...formData, price: text})}
                />
              </View>
            </View>
          </View>

          {/* Inventory Management */}
          <View style={styles.formCard}>
            <View style={styles.formSectionHeader}>
              <Ionicons name="layers" size={20} color="#7C3AED" />
              <Text style={styles.formSectionTitle}>Inventory Management</Text>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Current Stock *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="0"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                value={formData.stock}
                onChangeText={(text) => setFormData({...formData, stock: text})}
              />
            </View>
          </View>

          {/* Product Identification */}
          <View style={styles.formCard}>
            <View style={styles.formSectionHeader}>
              <Ionicons name="barcode" size={20} color="#7C3AED" />
              <Text style={styles.formSectionTitle}>Product Identification</Text>
            </View>

            <View style={styles.formRow}>
              <View style={styles.formHalf}>
                <Text style={styles.inputLabel}>SKU *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g., WH-001"
                  placeholderTextColor="#9CA3AF"
                  value={formData.sku}
                  onChangeText={(text) => setFormData({...formData, sku: text})}
                />
              </View>

              <View style={styles.formHalf}>
                <Text style={styles.inputLabel}>Barcode/EAN</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Enter barcode"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  value={formData.barcode}
                  onChangeText={(text) => setFormData({...formData, barcode: text})}
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Variants</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g., Small, Medium, Large OR Black, White, Blue"
                placeholderTextColor="#9CA3AF"
                value={formData.variants}
                onChangeText={(text) => setFormData({...formData, variants: text})}
              />
              <Text style={styles.inputHint}>Separate variants with commas</Text>
            </View>
          </View>

          {/* Form Actions */}
          <View style={styles.formActions}>
            <TouchableOpacity 
              style={styles.cancelButton}
              activeOpacity={0.7}
              onPress={() => onNavigate('list')}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.saveButton}
              activeOpacity={0.8}
              onPress={handleSave}
            >
              <Ionicons name="checkmark" size={20} color="#FFFFFF" />
              <Text style={styles.saveButtonText}>
                {selectedProduct ? 'Update Product' : 'Save Product'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#7C3AED',
  },
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#7C3AED',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  imageUploadSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  imageUploadIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F3E8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  imageUploadTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  imageUploadSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  imageUploadHint: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  formSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  formSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  formGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  textArea: {
    minHeight: 100,
    paddingTop: 14,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  formHalf: {
    flex: 1,
  },
  inputWithIcon: {
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: 14,
    top: 14,
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    zIndex: 1,
  },
  inputWithPadding: {
    paddingLeft: 36,
  },
  inputHint: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  formActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  saveButton: {
    flex: 2,
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default ProductFormScreen;

