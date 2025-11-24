import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../../../types/product';
import { styles } from './styles';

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

export default ProductFormScreen;

