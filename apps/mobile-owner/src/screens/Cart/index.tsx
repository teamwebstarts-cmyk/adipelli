import React, { useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';

interface CatalogItem {
  id: number;
  name: string;
  category: string;
  price: number;
  sku: string;
}

const CartScreen: React.FC = () => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');

  const catalogItems: CatalogItem[] = [
    { id: 1, name: 'Wireless Headphones', category: 'Electronics', price: 149.99, sku: 'WH-001' },
    { id: 2, name: 'Smart Watch Pro', category: 'Electronics', price: 299.99, sku: 'SW-002' },
    { id: 3, name: 'Laptop Stand', category: 'Accessories', price: 45.99, sku: 'LS-003' },
    { id: 4, name: 'USB-C Cable', category: 'Accessories', price: 19.99, sku: 'UC-004' },
    { id: 5, name: 'Bluetooth Speaker', category: 'Electronics', price: 89.99, sku: 'BS-005' },
    { id: 6, name: 'Phone Case', category: 'Accessories', price: 29.99, sku: 'PC-006' },
  ];

  const filteredItems = catalogItems.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>Self Cart</Text>
              <Text style={styles.headerSubtitle}>Browse and add to cart</Text>
            </View>
            <View style={styles.headerButton}>
              <Ionicons name="cube" size={24} color="#FFFFFF" />
            </View>
          </View>
        </View>

        {/* Search and Filter Bar */}
        <View style={styles.searchSection}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products or SKU..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          
          <View style={styles.viewToggle}>
            <TouchableOpacity 
              style={[styles.viewButton, viewMode === 'grid' && styles.viewButtonActive]}
              onPress={() => setViewMode('grid')}
            >
              <Ionicons name="grid" size={20} color={viewMode === 'grid' ? '#7C3AED' : '#6B7280'} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.viewButton, viewMode === 'list' && styles.viewButtonActive]}
              onPress={() => setViewMode('list')}
            >
              <Ionicons name="list" size={20} color={viewMode === 'list' ? '#7C3AED' : '#6B7280'} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView 
          style={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContentContainer}
        >
          {/* Catalog Section */}
          <View style={styles.section}>
            <Text style={styles.catalogTitle}>Available Products</Text>
            
            {/* Grid View */}
            {viewMode === 'grid' && (
              <View style={styles.catalogGrid}>
                {filteredItems.map(item => (
                  <View key={item.id} style={styles.productCardGrid}>
                    <View style={styles.productImagePlaceholder}>
                      <Ionicons name="cube" size={32} color="#7C3AED" />
                    </View>
                    <View style={styles.productInfo}>
                      <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                      <Text style={styles.productCategory}>{item.category}</Text>
                      <View style={styles.productFooter}>
                        <Text style={styles.productPrice}>${item.price}</Text>
                        <TouchableOpacity 
                          style={styles.addToCartBtn}
                          onPress={() => {}}
                        >
                          <Ionicons name="add" size={18} color="#FFF" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* List View */}
            {viewMode === 'list' && (
              <View style={styles.catalogList}>
                {filteredItems.map(item => (
                  <View key={item.id} style={styles.productCardList}>
                    <View style={styles.productImagePlaceholderList}>
                      <Ionicons name="cube" size={28} color="#7C3AED" />
                    </View>
                    <View style={styles.productInfoList}>
                      <Text style={styles.productNameList}>{item.name}</Text>
                      <Text style={styles.productCategoryList}>{item.category} • {item.sku}</Text>
                      <Text style={styles.productPriceList}>${item.price}</Text>
                    </View>
                    <TouchableOpacity 
                      style={styles.addToCartBtnList}
                      onPress={() => {}}
                    >
                      <Ionicons name="add" size={20} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default CartScreen;

