import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Modal,
  StyleSheet,
  StatusBar,
  Alert
} from 'react-native';
import { 
  Search, 
  SlidersHorizontal, 
  Grid3x3, 
  List, 
  Plus, 
  Edit2, 
  Trash2, 
  Camera, 
  X, 
  Check, 
  ChevronLeft,
  Package,
  ShoppingCart,
  TrendingUp,
  Filter,
  Download,
  Minus,
  PackagePlus,
  PackageMinus,
  Zap,
  Layers
} from 'lucide-react-native';

// Pre-created products from backend
const PRE_CREATED_PRODUCTS = {
  Electronics: [
    { name: 'Wireless Headphones', brand: 'SoundMax', price: '149.99', image: '🎧' },
    { name: 'Smart Watch Pro', brand: 'TechWear', price: '299.99', image: '⌚' },
    { name: 'Bluetooth Speaker', brand: 'AudioTech', price: '79.99', image: '🔊' },
    { name: 'Laptop Stand', brand: 'DeskPro', price: '49.99', image: '💻' },
    { name: 'Wireless Mouse', brand: 'ClickMaster', price: '29.99', image: '🖱️' },
  ],
  Fashion: [
    { name: 'Leather Backpack', brand: 'UrbanStyle', price: '89.99', image: '🎒' },
    { name: 'Designer Sunglasses', brand: 'LuxVision', price: '129.99', image: '🕶️' },
    { name: 'Leather Wallet', brand: 'ClassicLeather', price: '45.99', image: '👛' },
    { name: 'Canvas Tote Bag', brand: 'EcoStyle', price: '34.99', image: '👜' },
    { name: 'Baseball Cap', brand: 'StreetWear', price: '24.99', image: '🧢' },
  ],
  Sports: [
    { name: 'Running Shoes', brand: 'RunFast', price: '79.99', image: '👟' },
    { name: 'Yoga Mat', brand: 'FlexFit', price: '39.99', image: '🧘' },
    { name: 'Water Bottle', brand: 'HydroLife', price: '19.99', image: '💧' },
    { name: 'Gym Bag', brand: 'FitGear', price: '54.99', image: '🎽' },
    { name: 'Resistance Bands', brand: 'PowerFlex', price: '29.99', image: '💪' },
  ],
  Home: [
    { name: 'Desk Lamp', brand: 'BrightLight', price: '44.99', image: '💡' },
    { name: 'Coffee Maker', brand: 'BrewMaster', price: '89.99', image: '☕' },
    { name: 'Wall Clock', brand: 'TimeStyle', price: '34.99', image: '🕐' },
    { name: 'Throw Pillow', brand: 'ComfyHome', price: '24.99', image: '🛋️' },
    { name: 'Plant Pot', brand: 'GreenSpace', price: '19.99', image: '🌱' },
  ]
};

const InventoryManagement = () => {
  const [currentScreen, setCurrentScreen] = useState('list');
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [quickAddVisible, setQuickAddVisible] = useState(false);
  const [autoPopulateVisible, setAutoPopulateVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [stockAdjustment, setStockAdjustment] = useState('');
  
  const [products, setProducts] = useState([
    {
      id: '1',
      name: 'Wireless Headphones',
      description: 'Premium noise-cancelling wireless headphones with 30h battery life',
      category: 'Electronics',
      brand: 'SoundMax',
      price: '149.99',
      stock: '45',
      sku: 'WH-001',
      barcode: '1234567890123',
      image: '🎧',
      status: 'In Stock',
      variants: 'Black, White, Blue'
    },
    {
      id: '2',
      name: 'Smart Watch Pro',
      description: 'Fitness tracker with heart rate monitor and GPS tracking',
      category: 'Electronics',
      brand: 'TechWear',
      price: '299.99',
      stock: '12',
      sku: 'SW-002',
      barcode: '1234567890124',
      image: '⌚',
      status: 'Low Stock',
      variants: 'Silver, Gold, Black'
    }
  ]);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    brand: '',
    price: '',
    costPrice: '',
    stock: '',
    minStock: '',
    maxStock: '',
    sku: '',
    barcode: '',
    variants: '',
    weight: '',
    dimensions: '',
    manufacturer: '',
    supplier: '',
    warranty: '',
    tags: '',
    notes: '',
    image: '📦'
  });

  const categories = ['All', 'Electronics', 'Fashion', 'Sports', 'Home'];
  const statuses = ['All', 'In Stock', 'Low Stock', 'Out of Stock'];

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || product.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleSaveProduct = () => {
    if (selectedProduct) {
      setProducts(products.map(p => p.id === selectedProduct.id ? { ...formData, id: p.id, status: getStatus(formData.stock) } : p));
    } else {
      const newProduct = {
        ...formData,
        id: Date.now().toString(),
        status: getStatus(formData.stock),
        sku: `SKU-${Date.now()}`,
        barcode: `${Math.floor(Math.random() * 9000000000000) + 1000000000000}`,
        description: formData.description || `High-quality ${formData.name}`,
        variants: formData.variants || 'Standard'
      };
      setProducts([...products, newProduct]);
    }
    resetForm();
    setCurrentScreen('list');
  };

  const getStatus = (stock) => {
    const s = parseInt(stock);
    return s > 20 ? 'In Stock' : s > 0 ? 'Low Stock' : 'Out of Stock';
  };

  const handleEditProduct = (product) => {
    setSelectedProduct(product);
    setFormData(product);
    setCurrentScreen('form');
  };

  const handleDeleteProduct = (id) => {
    Alert.alert(
      'Delete Product',
      'Are you sure you want to delete this product?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            setProducts(products.filter(p => p.id !== id));
            if (currentScreen === 'detail') {
              setCurrentScreen('list');
            }
          }
        }
      ]
    );
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      brand: '',
      price: '',
      costPrice: '',
      stock: '',
      minStock: '',
      maxStock: '',
      sku: '',
      barcode: '',
      variants: '',
      weight: '',
      dimensions: '',
      manufacturer: '',
      supplier: '',
      warranty: '',
      tags: '',
      notes: '',
      image: '📦'
    });
    setSelectedProduct(null);
  };

  // Quick Stock Adjustment
  const handleQuickStockUpdate = (productId, adjustment) => {
    setProducts(products.map(p => {
      if (p.id === productId) {
        const newStock = Math.max(0, parseInt(p.stock) + adjustment).toString();
        return { ...p, stock: newStock, status: getStatus(newStock) };
      }
      return p;
    }));
  };

  // Auto-populate products from backend
  const handleAutoPopulate = (category) => {
    const categoryProducts = PRE_CREATED_PRODUCTS[category];
    if (!categoryProducts) return;

    const newProducts = categoryProducts.map(product => ({
      id: Date.now().toString() + Math.random(),
      name: product.name,
      description: `Premium ${product.name} from ${product.brand}`,
      category: category,
      brand: product.brand,
      price: product.price,
      stock: '0',
      sku: `${category.substring(0, 3).toUpperCase()}-${Math.floor(Math.random() * 1000)}`,
      barcode: `${Math.floor(Math.random() * 9000000000000) + 1000000000000}`,
      image: product.image,
      status: 'Out of Stock',
      variants: 'Standard'
    }));

    setProducts([...products, ...newProducts]);
    setAutoPopulateVisible(false);
    Alert.alert('Success', `Added ${newProducts.length} products from ${category} category!`);
  };

  // Product List Screen
  const ProductListScreen = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6C2BD9" />
      
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>Inventory</Text>
            <Text style={styles.headerSubtitle}>{products.length} products • Quick Actions</Text>
          </View>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={() => setAutoPopulateVisible(true)}
          >
            <Zap color="#FFFFFF" size={24} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Search color="#9CA3AF" size={20} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products or SKU..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={styles.filterButton}
            onPress={() => setFilterVisible(true)}
          >
            <Filter color="#6C2BD9" size={20} />
            <Text style={styles.filterButtonText}>Filters</Text>
            {(selectedCategory !== 'All' || selectedStatus !== 'All') && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>•</Text>
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.viewToggle}>
            <TouchableOpacity 
              style={[styles.viewButton, viewMode === 'grid' && styles.viewButtonActive]}
              onPress={() => setViewMode('grid')}
            >
              <Grid3x3 color={viewMode === 'grid' ? '#FFFFFF' : '#6B7280'} size={20} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.viewButton, viewMode === 'list' && styles.viewButtonActive]}
              onPress={() => setViewMode('list')}
            >
              <List color={viewMode === 'list' ? '#FFFFFF' : '#6B7280'} size={20} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.productList} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.productListContent}
      >
        {viewMode === 'grid' ? (
          <View style={styles.gridContainer}>
            {filteredProducts.map(product => (
              <View key={product.id} style={styles.gridCard}>
                <TouchableOpacity 
                  activeOpacity={0.7}
                  onPress={() => {
                    setSelectedProduct(product);
                    setCurrentScreen('detail');
                  }}
                >
                  <View style={styles.cardImageContainer}>
                    <Text style={styles.productEmoji}>{product.image}</Text>
                    <View style={[styles.statusBadge, 
                      product.status === 'In Stock' && styles.statusInStock,
                      product.status === 'Low Stock' && styles.statusLowStock,
                      product.status === 'Out of Stock' && styles.statusOutStock
                    ]}>
                      <View style={[styles.statusDot,
                        product.status === 'In Stock' && styles.dotInStock,
                        product.status === 'Low Stock' && styles.dotLowStock,
                        product.status === 'Out of Stock' && styles.dotOutStock
                      ]} />
                      <Text style={styles.statusText}>{product.status}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.cardContent}>
                    <Text style={styles.cardTitle} numberOfLines={2}>{product.name}</Text>
                    <Text style={styles.cardCategory}>{product.category}</Text>
                    <View style={styles.cardFooter}>
                      <Text style={styles.cardPrice}>${product.price}</Text>
                      <Text style={styles.cardStock}>{product.stock} units</Text>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Quick Stock Controls */}
                <View style={styles.quickControls}>
                  <TouchableOpacity 
                    style={styles.quickControlButton}
                    onPress={() => handleQuickStockUpdate(product.id, -1)}
                  >
                    <Minus color="#EF4444" size={16} strokeWidth={2.5} />
                  </TouchableOpacity>
                  <View style={styles.quickControlDivider} />
                  <TouchableOpacity 
                    style={styles.quickControlButton}
                    onPress={() => handleQuickStockUpdate(product.id, 1)}
                  >
                    <Plus color="#10B981" size={16} strokeWidth={2.5} />
                  </TouchableOpacity>
                  <View style={styles.quickControlDivider} />
                  <TouchableOpacity 
                    style={styles.quickControlButton}
                    onPress={() => {
                      setSelectedProduct(product);
                      setQuickAddVisible(true);
                    }}
                  >
                    <PackagePlus color="#6C2BD9" size={16} strokeWidth={2.5} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.listContainer}>
            {filteredProducts.map(product => (
              <View key={product.id} style={styles.listCard}>
                <TouchableOpacity 
                  activeOpacity={0.7}
                  style={styles.listCardMain}
                  onPress={() => {
                    setSelectedProduct(product);
                    setCurrentScreen('detail');
                  }}
                >
                  <View style={styles.listCardImage}>
                    <Text style={styles.listEmoji}>{product.image}</Text>
                  </View>
                  
                  <View style={styles.listCardContent}>
                    <Text style={styles.listCardTitle}>{product.name}</Text>
                    <Text style={styles.listCardSKU}>SKU: {product.sku}</Text>
                    <Text style={styles.listCardPrice}>${product.price}</Text>
                  </View>
                  
                  <View style={styles.listCardRight}>
                    <View style={[styles.statusBadge, styles.statusBadgeList,
                      product.status === 'In Stock' && styles.statusInStock,
                      product.status === 'Low Stock' && styles.statusLowStock,
                      product.status === 'Out of Stock' && styles.statusOutStock
                    ]}>
                      <View style={[styles.statusDot,
                        product.status === 'In Stock' && styles.dotInStock,
                        product.status === 'Low Stock' && styles.dotLowStock,
                        product.status === 'Out of Stock' && styles.dotOutStock
                      ]} />
                      <Text style={styles.statusText}>{product.status}</Text>
                    </View>
                    <Text style={styles.listCardStock}>{product.stock} units</Text>
                  </View>
                </TouchableOpacity>

                {/* Quick Stock Controls for List View */}
                <View style={styles.listQuickControls}>
                  <TouchableOpacity 
                    style={styles.listQuickButton}
                    onPress={() => handleQuickStockUpdate(product.id, -5)}
                  >
                    <PackageMinus color="#EF4444" size={18} />
                    <Text style={styles.listQuickText}>-5</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.listQuickButton}
                    onPress={() => handleQuickStockUpdate(product.id, 5)}
                  >
                    <PackagePlus color="#10B981" size={18} />
                    <Text style={styles.listQuickText}>+5</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.listQuickButton, styles.listQuickButtonPrimary]}
                    onPress={() => {
                      setSelectedProduct(product);
                      setQuickAddVisible(true);
                    }}
                  >
                    <Edit2 color="#FFFFFF" size={16} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity 
        style={styles.fab}
        activeOpacity={0.8}
        onPress={() => {
          resetForm();
          setCurrentScreen('form');
        }}
      >
        <Plus color="#FFFFFF" size={28} strokeWidth={2.5} />
      </TouchableOpacity>

      {/* Quick Stock Adjustment Modal */}
      <Modal visible={quickAddVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.quickAddModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Quick Stock Update</Text>
              <TouchableOpacity 
                onPress={() => {
                  setQuickAddVisible(false);
                  setStockAdjustment('');
                }}
                style={styles.closeButton}
              >
                <X color="#6B7280" size={24} />
              </TouchableOpacity>
            </View>

            {selectedProduct && (
              <View style={styles.quickAddContent}>
                <Text style={styles.quickAddProductName}>{selectedProduct.name}</Text>
                <Text style={styles.quickAddCurrentStock}>
                  Current Stock: <Text style={styles.quickAddStockValue}>{selectedProduct.stock} units</Text>
                </Text>

                <View style={styles.quickAddInputSection}>
                  <Text style={styles.quickAddLabel}>Add/Remove Stock</Text>
                  <View style={styles.quickAddInputRow}>
                    <TouchableOpacity 
                      style={styles.quickAddPreset}
                      onPress={() => setStockAdjustment('-10')}
                    >
                      <Text style={styles.quickAddPresetText}>-10</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.quickAddPreset}
                      onPress={() => setStockAdjustment('-5')}
                    >
                      <Text style={styles.quickAddPresetText}>-5</Text>
                    </TouchableOpacity>
                    <TextInput
                      style={styles.quickAddInput}
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      value={stockAdjustment}
                      onChangeText={setStockAdjustment}
                    />
                    <TouchableOpacity 
                      style={styles.quickAddPreset}
                      onPress={() => setStockAdjustment('+5')}
                    >
                      <Text style={styles.quickAddPresetText}>+5</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.quickAddPreset}
                      onPress={() => setStockAdjustment('+10')}
                    >
                      <Text style={styles.quickAddPresetText}>+10</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity 
                  style={styles.quickAddConfirm}
                  onPress={() => {
                    if (stockAdjustment) {
                      handleQuickStockUpdate(selectedProduct.id, parseInt(stockAdjustment));
                      setQuickAddVisible(false);
                      setStockAdjustment('');
                    }
                  }}
                >
                  <Check color="#FFFFFF" size={20} />
                  <Text style={styles.quickAddConfirmText}>Update Stock</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Auto-populate Modal */}
      <Modal visible={autoPopulateVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.autoPopulateModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Layers color="#6C2BD9" size={24} />
                <Text style={styles.modalTitle}>Quick Add Products</Text>
              </View>
              <TouchableOpacity 
                onPress={() => setAutoPopulateVisible(false)}
                style={styles.closeButton}
              >
                <X color="#6B7280" size={24} />
              </TouchableOpacity>
            </View>

            <Text style={styles.autoPopulateSubtitle}>
              Select a category to instantly add pre-configured products to your inventory
            </Text>

            <ScrollView style={styles.categoryList} showsVerticalScrollIndicator={false}>
              {Object.keys(PRE_CREATED_PRODUCTS).map(category => (
                <TouchableOpacity
                  key={category}
                  style={styles.categoryCard}
                  activeOpacity={0.7}
                  onPress={() => handleAutoPopulate(category)}
                >
                  <View style={styles.categoryCardLeft}>
                    <View style={styles.categoryIcon}>
                      <Package color="#6C2BD9" size={24} />
                    </View>
                    <View>
                      <Text style={styles.categoryCardTitle}>{category}</Text>
                      <Text style={styles.categoryCardCount}>
                        {PRE_CREATED_PRODUCTS[category].length} products available
                      </Text>
                    </View>
                  </View>
                  <Download color="#6C2BD9" size={20} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Filter Modal */}
      <Modal visible={filterVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.filterModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Products</Text>
              <TouchableOpacity 
                onPress={() => setFilterVisible(false)}
                style={styles.closeButton}
              >
                <X color="#6B7280" size={24} />
              </TouchableOpacity>
            </View>

            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Category</Text>
              <View style={styles.chipContainer}>
                {categories.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, selectedCategory === cat && styles.chipActive]}
                    onPress={() => setSelectedCategory(cat)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Status</Text>
              <View style={styles.chipContainer}>
                {statuses.map(status => (
                  <TouchableOpacity
                    key={status}
                    style={[styles.chip, selectedStatus === status && styles.chipActive]}
                    onPress={() => setSelectedStatus(status)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedStatus === status && styles.chipTextActive]}>
                      {status}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.resetButton}
                onPress={() => {
                  setSelectedCategory('All');
                  setSelectedStatus('All');
                }}
              >
                <Text style={styles.resetButtonText}>Reset</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.applyButton}
                onPress={() => setFilterVisible(false)}
              >
                <Check color="#FFFFFF" size={20} />
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );

  // Add/Edit Product Form Screen
  const ProductFormScreen = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6C2BD9" />
      
      <View style={styles.formHeader}>
        <TouchableOpacity 
          onPress={() => {
            resetForm();
            setCurrentScreen('list');
          }}
          style={styles.backButton}
        >
          <ChevronLeft color="#FFFFFF" size={28} />
        </TouchableOpacity>
        <Text style={styles.formHeaderTitle}>
          {selectedProduct ? 'Edit Product' : 'Add New Product'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView 
        style={styles.formScroll} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.formScrollContent}
      >
        {/* Image Upload Section */}
        <TouchableOpacity style={styles.imageUploadSection} activeOpacity={0.7}>
          <View style={styles.imageUploadIcon}>
            <Camera color="#6C2BD9" size={32} />
          </View>
          <Text style={styles.imageUploadTitle}>Upload Product Image</Text>
          <Text style={styles.imageUploadSubtitle}>JPG, PNG or WEBP (Max 5MB)</Text>
          <Text style={styles.imageUploadHint}>Tap to select image from gallery</Text>
        </TouchableOpacity>

        {/* Basic Information */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <Package color="#6C2BD9" size={20} />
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

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Tags</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., wireless, premium, bestseller"
              placeholderTextColor="#9CA3AF"
              value={formData.tags}
              onChangeText={(text) => setFormData({...formData, tags: text})}
            />
            <Text style={styles.inputHint}>Separate tags with commas</Text>
          </View>
        </View>

        {/* Pricing Information */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <TrendingUp color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Pricing Information</Text>
          </View>

          <View style={styles.formRow}>
            <View style={styles.formHalf}>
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

            <View style={styles.formHalf}>
              <Text style={styles.inputLabel}>Cost Price</Text>
              <View style={styles.inputWithIcon}>
                <Text style={styles.inputIcon}>$</Text>
                <TextInput
                  style={[styles.formInput, styles.inputWithPadding]}
                  placeholder="0.00"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="decimal-pad"
                  value={formData.costPrice}
                  onChangeText={(text) => setFormData({...formData, costPrice: text})}
                />
              </View>
            </View>
          </View>

          {formData.price && formData.costPrice && (
            <View style={styles.profitMarginCard}>
              <Text style={styles.profitMarginLabel}>Profit Margin</Text>
              <Text style={styles.profitMarginValue}>
                ${(parseFloat(formData.price || 0) - parseFloat(formData.costPrice || 0)).toFixed(2)} 
                ({(((parseFloat(formData.price || 0) - parseFloat(formData.costPrice || 0)) / parseFloat(formData.price || 1)) * 100).toFixed(1)}%)
              </Text>
            </View>
          )}
        </View>

        {/* Inventory Management */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <Package color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Inventory Management</Text>
          </View>

          <View style={styles.formRow}>
            <View style={styles.formHalf}>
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

            <View style={styles.formHalf}>
              <Text style={styles.inputLabel}>Min Stock Alert</Text>
              <TextInput
                style={styles.formInput}
                placeholder="0"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                value={formData.minStock}
                onChangeText={(text) => setFormData({...formData, minStock: text})}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Max Stock Capacity</Text>
            <TextInput
              style={styles.formInput}
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              value={formData.maxStock}
              onChangeText={(text) => setFormData({...formData, maxStock: text})}
            />
          </View>
        </View>

        {/* Product Identification */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <Filter color="#6C2BD9" size={20} />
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

        {/* Physical Properties */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <Layers color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Physical Properties</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Weight</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., 500g or 1.5kg"
              placeholderTextColor="#9CA3AF"
              value={formData.weight}
              onChangeText={(text) => setFormData({...formData, weight: text})}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Dimensions (L × W × H)</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., 20cm × 15cm × 10cm"
              placeholderTextColor="#9CA3AF"
              value={formData.dimensions}
              onChangeText={(text) => setFormData({...formData, dimensions: text})}
            />
          </View>
        </View>

        {/* Supplier & Manufacturer */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <ShoppingCart color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Supplier & Manufacturer</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Manufacturer</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Enter manufacturer name"
              placeholderTextColor="#9CA3AF"
              value={formData.manufacturer}
              onChangeText={(text) => setFormData({...formData, manufacturer: text})}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Supplier</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Enter supplier name"
              placeholderTextColor="#9CA3AF"
              value={formData.supplier}
              onChangeText={(text) => setFormData({...formData, supplier: text})}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Warranty Period</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., 1 year, 6 months, No warranty"
              placeholderTextColor="#9CA3AF"
              value={formData.warranty}
              onChangeText={(text) => setFormData({...formData, warranty: text})}
            />
          </View>
        </View>

        {/* Additional Notes */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <Edit2 color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Additional Notes</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Internal Notes</Text>
            <TextInput
              style={[styles.formInput, styles.textArea]}
              placeholder="Add any internal notes or special instructions..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={formData.notes}
              onChangeText={(text) => setFormData({...formData, notes: text})}
            />
          </View>
        </View>

        {/* Form Actions */}
        <View style={styles.formActions}>
          <TouchableOpacity 
            style={styles.cancelButton}
            activeOpacity={0.7}
            onPress={() => {
              resetForm();
              setCurrentScreen('list');
            }}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.saveButton}
            activeOpacity={0.8}
            onPress={handleSaveProduct}
          >
            <Check color="#FFFFFF" size={20} />
            <Text style={styles.saveButtonText}>
              {selectedProduct ? 'Update Product' : 'Save Product'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );

  const ProductDetailScreen = () => {
    if (!selectedProduct) return null;

    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#6C2BD9" />
        
        <View style={styles.detailHeader}>
          <TouchableOpacity 
            onPress={() => setCurrentScreen('list')}
            style={styles.backButton}
          >
            <ChevronLeft color="#FFFFFF" size={28} />
          </TouchableOpacity>
          <Text style={styles.detailHeaderTitle}>Product Details</Text>
          <View style={styles.detailHeaderActions}>
            <TouchableOpacity 
              style={styles.headerActionButton}
              onPress={() => handleEditProduct(selectedProduct)}
            >
              <Edit2 color="#FFFFFF" size={20} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.headerActionButton}
              onPress={() => handleDeleteProduct(selectedProduct.id)}
            >
              <Trash2 color="#FFFFFF" size={20} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView 
          style={styles.detailScroll} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.detailScrollContent}
        >
          <View style={styles.detailImageCard}>
            <Text style={styles.detailEmoji}>{selectedProduct.image}</Text>
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailTitleRow}>
              <View style={styles.detailTitleContainer}>
                <Text style={styles.detailProductName}>{selectedProduct.name}</Text>
                <Text style={styles.detailProductCategory}>{selectedProduct.category}</Text>
              </View>
              <View style={[styles.statusBadge, styles.detailStatusBadge,
                selectedProduct.status === 'In Stock' && styles.statusInStock,
                selectedProduct.status === 'Low Stock' && styles.statusLowStock,
                selectedProduct.status === 'Out of Stock' && styles.statusOutStock
              ]}>
                <View style={[styles.statusDot,
                  selectedProduct.status === 'In Stock' && styles.dotInStock,
                  selectedProduct.status === 'Low Stock' && styles.dotLowStock,
                  selectedProduct.status === 'Out of Stock' && styles.dotOutStock
                ]} />
                <Text style={styles.statusText}>{selectedProduct.status}</Text>
              </View>
            </View>

            <View style={styles.statsContainer}>
              <View style={styles.statBox}>
                <View style={styles.statIcon}>
                  <TrendingUp color="#6C2BD9" size={24} />
                </View>
                <Text style={styles.statLabel}>Price</Text>
                <Text style={styles.statValue}>${selectedProduct.price}</Text>
              </View>
              
              <View style={styles.statBox}>
                <View style={styles.statIcon}>
                  <Package color="#6C2BD9" size={24} />
                </View>
                <Text style={styles.statLabel}>In Stock</Text>
                <Text style={styles.statValue}>{selectedProduct.stock}</Text>
              </View>
            </View>

            {/* Quick Stock Management */}
            <View style={styles.detailQuickStock}>
              <Text style={styles.detailQuickStockTitle}>Quick Stock Management</Text>
              <View style={styles.detailQuickButtons}>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.id, -10)}
                >
                  <PackageMinus color="#EF4444" size={20} />
                  <Text style={styles.detailStockButtonText}>-10</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.id, -5)}
                >
                  <PackageMinus color="#EF4444" size={20} />
                  <Text style={styles.detailStockButtonText}>-5</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.id, 5)}
                >
                  <PackagePlus color="#10B981" size={20} />
                  <Text style={styles.detailStockButtonText}>+5</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.id, 10)}
                >
                  <PackagePlus color="#10B981" size={20} />
                  <Text style={styles.detailStockButtonText}>+10</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Product Information</Text>
            
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Brand</Text>
              <Text style={styles.infoValue}>{selectedProduct.brand}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>SKU</Text>
              <Text style={styles.infoValue}>{selectedProduct.sku}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Price</Text>
              <Text style={styles.infoValue}>${selectedProduct.price}</Text>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  };

  return (
    <View style={styles.app}>
      {currentScreen === 'list' && <ProductListScreen />}
      {currentScreen === 'form' && <ProductFormScreen />}
      {currentScreen === 'detail' && <ProductDetailScreen />}
    </View>
  );
};

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  
  header: {
    backgroundColor: '#6C2BD9',
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  headerButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  searchSection: {
    paddingHorizontal: 24,
    marginTop: 24,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  filterButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  filterBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    marginLeft: 8,
  },
  filterBadgeText: {
    color: '#EF4444',
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  viewButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  viewButtonActive: {
    backgroundColor: '#6C2BD9',
  },
  
  productList: {
    flex: 1,
    marginTop: 20,
  },
  productListContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  cardImageContainer: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 24,
    alignItems: 'center',
    position: 'relative',
  },
  productEmoji: {
    fontSize: 48,
  },
  statusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBadgeList: {
    position: 'relative',
    top: 0,
    right: 0,
  },
  statusInStock: {
    backgroundColor: '#D1FAE5',
  },
  statusLowStock: {
    backgroundColor: '#FEF3C7',
  },
  statusOutStock: {
    backgroundColor: '#FEE2E2',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  dotInStock: {
    backgroundColor: '#10B981',
  },
  dotLowStock: {
    backgroundColor: '#F59E0B',
  },
  dotOutStock: {
    backgroundColor: '#EF4444',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#111827',
  },
  cardContent: {
    padding: 16,
    paddingBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
    lineHeight: 20,
    height: 40,
  },
  cardCategory: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  cardPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#6C2BD9',
  },
  cardStock: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  
  quickControls: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  quickControlButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickControlDivider: {
    width: 1,
    backgroundColor: '#F3F4F6',
  },
  
  listContainer: {
    gap: 12,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  listCardMain: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  listCardImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  listEmoji: {
    fontSize: 28,
  },
  listCardContent: {
    flex: 1,
  },
  listCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  listCardSKU: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  listCardPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6C2BD9',
  },
  listCardRight: {
    alignItems: 'flex-end',
  },
  listCardStock: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 6,
  },
  
  listQuickControls: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    padding: 12,
    gap: 8,
  },
  listQuickButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  listQuickButtonPrimary: {
    backgroundColor: '#6C2BD9',
    flex: 0.6,
  },
  listQuickText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#6C2BD9',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#6C2BD9',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
  },
  quickAddModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
  },
  autoPopulateModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  quickAddContent: {
    gap: 20,
  },
  quickAddProductName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  quickAddCurrentStock: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
  },
  quickAddStockValue: {
    fontWeight: '700',
    color: '#6C2BD9',
  },
  quickAddInputSection: {
    gap: 12,
  },
  quickAddLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  quickAddInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  quickAddPreset: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  quickAddPresetText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  quickAddInput: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#111827',
    borderWidth: 1.5,
    borderColor: '#6C2BD9',
    textAlign: 'center',
    fontWeight: '600',
  },
  quickAddConfirm: {
    flexDirection: 'row',
    backgroundColor: '#6C2BD9',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#6C2BD9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  quickAddConfirmText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  
  autoPopulateSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  categoryList: {
    maxHeight: 400,
  },
  categoryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  categoryCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  categoryCardCount: {
    fontSize: 13,
    color: '#6B7280',
  },
  
  filterSection: {
    marginBottom: 24,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  chipActive: {
    backgroundColor: '#EDE9FE',
    borderColor: '#6C2BD9',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  chipTextActive: {
    color: '#6C2BD9',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
  },
  applyButton: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#6C2BD9',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#6C2BD9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#6C2BD9',
    paddingTop: 50,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  formHeaderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  
  formScroll: {
    flex: 1,
  },
  formScrollContent: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  imageUploadSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  imageUploadIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#EDE9FE',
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
    marginBottom: 4,
  },
  imageUploadHint: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  formSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#F3F4F6',
  },
  formSectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  formGroup: {
    marginBottom: 20,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  formHalf: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 10,
  },
  formInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#111827',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  textArea: {
    height: 100,
    paddingTop: 14,
  },
  inputHint: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 6,
    fontStyle: 'italic',
  },
  profitMarginCard: {
    backgroundColor: '#EDE9FE',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profitMarginLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6C2BD9',
  },
  profitMarginValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6C2BD9',
  },
  inputWithIcon: {
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: 16,
    top: 14,
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
    zIndex: 1,
  },
  inputWithPadding: {
    paddingLeft: 32,
  },
  formActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#6C2BD9',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#6C2BD9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#6C2BD9',
    paddingTop: 50,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  detailHeaderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  detailHeaderActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerActionButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailScroll: {
    flex: 1,
  },
  detailScrollContent: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  detailImageCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 24,
    padding: 60,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  detailEmoji: {
    fontSize: 100,
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  detailTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  detailTitleContainer: {
    flex: 1,
    marginRight: 12,
  },
  detailProductName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
    lineHeight: 32,
  },
  detailProductCategory: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6C2BD9',
  },
  detailStatusBadge: {
    position: 'relative',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  
  detailQuickStock: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 20,
  },
  detailQuickStockTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  detailQuickButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  detailStockButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  detailStockButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
});

export default InventoryManagement;

