import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Modal,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator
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
import {styles} from "./styles"
import { inventoryService, productService } from '../../services';
import { IInventory, InventoryStatus } from '@adipeli/shared-types/src/inventory';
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
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [stockAdjustment, setStockAdjustment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Store inventory items from API
  const [inventoryItems, setInventoryItems] = useState<IInventory[]>([]);
  
  // Generate temp storeId and productId for testing (similar to store setup)
  const generateObjectId = useCallback((): string => {
    const timestamp = Math.floor(new Date().getTime() / 1000).toString(16);
    const machineId = '123456';
    const processId = '1234';
    const counter = Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
    return (timestamp + machineId + processId + counter).padEnd(24, '0').substring(0, 24);
  }, []);

  // Map inventory status to UI status
  const mapStatusToUI = (status: InventoryStatus): string => {
    switch (status) {
      case InventoryStatus.IN_STOCK:
        return 'In Stock';
      case InventoryStatus.LOW_STOCK:
        return 'Low Stock';
      case InventoryStatus.OUT_OF_STOCK:
        return 'Out of Stock';
      default:
        return 'Unknown';
    }
  };

  // Map UI status to inventory status
  const mapUIToStatus = (status: string): InventoryStatus => {
    switch (status) {
      case 'In Stock':
        return InventoryStatus.IN_STOCK;
      case 'Low Stock':
        return InventoryStatus.LOW_STOCK;
      case 'Out of Stock':
        return InventoryStatus.OUT_OF_STOCK;
      default:
        return InventoryStatus.OUT_OF_STOCK;
    }
  };

  // Convert inventory items to UI product format
  // Since productId is now an array, we create one UI product per inventory entry
  // representing the category/type (e.g., "Grocery" inventory with multiple products)
  const inventoryToProducts = (inventories: IInventory[]): any[] => {
    return inventories.flatMap((inv) => {
      const productIds = Array.isArray(inv.productId) ? inv.productId : [inv.productId];
      const products = (inv as any).productId || []; // Populated products from backend
      const store = (inv as any).storeId || {};
      
      // If products are populated (array of product objects), use them
      // Otherwise, create a single entry representing the inventory category
      if (Array.isArray(products) && products.length > 0 && typeof products[0] === 'object') {
        // Multiple products in this inventory - create entries for each
        return products.map((product: any, index: number) => ({
          id: `${inv._id}-${index}`,
          inventoryId: inv._id || '',
          name: product.name || 'Unknown Product',
          description: product.description || '',
          category: product.category || 'Uncategorized',
          brand: product.brand || 'Unknown',
          price: product.price?.toString() || '0.00',
          stock: inv.quantity.toString(), // Shared quantity across all products in this inventory
          sku: inv.sku || 'N/A',
          barcode: product.barcode || '',
          image: '📦',
          status: mapStatusToUI(inv.status),
          variants: product.variants || 'Standard',
          storeId: inv.storeId,
          productId: productIds,
          productIds: productIds, // Keep array reference
          thresholdLow: inv.thresholdLow
        }));
      } else {
        // Single entry representing the inventory category/type
        // Use the first product if available, or create a generic entry
        const firstProduct = Array.isArray(products) && products[0] ? products[0] : {};
        return [{
          id: inv._id || '',
          inventoryId: inv._id || '',
          name: firstProduct.name || `Inventory (${productIds.length} products)`,
          description: firstProduct.description || `Inventory entry for ${productIds.length} product(s)`,
          category: firstProduct.category || 'Uncategorized',
          brand: firstProduct.brand || 'Multiple',
          price: firstProduct.price?.toString() || '0.00',
          stock: inv.quantity.toString(),
          sku: inv.sku || 'N/A',
          barcode: firstProduct.barcode || '',
          image: '📦',
          status: mapStatusToUI(inv.status),
          variants: firstProduct.variants || 'Standard',
          storeId: inv.storeId,
          productId: productIds,
          productIds: productIds, // Keep array reference
          thresholdLow: inv.thresholdLow
        }];
      }
    });
  };

  // Fetch inventory items
  const fetchInventory = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // TODO: Replace with actual storeId when auth is implemented
      const tempStoreId = generateObjectId();
      
      const inventories = await inventoryService.find({ storeId: tempStoreId });
      setInventoryItems(inventories);
    } catch (err: any) {
      console.error('Error fetching inventory:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load inventory');
      // On error, start with empty array
      setInventoryItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [generateObjectId]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  // Convert inventory to products for UI
  const products = inventoryToProducts(inventoryItems);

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

  const handleSaveProduct = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Validate required fields
      if (!formData.name) {
        Alert.alert('Error', 'Product name is required');
        setIsLoading(false);
        return;
      }

      // Generate temp IDs for testing
      const tempStoreId = generateObjectId();

      if (selectedProduct && selectedProduct.inventoryId && selectedProduct.id) {
        // Update existing product and inventory
        console.log('[Inventory] Updating product:', selectedProduct.id);
        
        // Update product details
        await productService.modify(selectedProduct.id, {
          name: formData.name,
          description: formData.description || undefined,
          category: formData.category || undefined,
          brand: formData.brand || undefined,
          price: formData.price ? parseFloat(formData.price as string | number) : undefined,
          costPrice: formData.costPrice ? parseFloat(formData.costPrice as string | number) : undefined,
          barcode: formData.barcode || undefined,
          variants: formData.variants ? formData.variants.split(',').map((s: string) => s.trim()) : undefined,
          weight: formData.weight ? parseFloat(formData.weight as string | number) : undefined,
          dimensions: formData.dimensions || undefined,
          manufacturer: formData.manufacturer || undefined,
          supplier: formData.supplier || undefined,
          warranty: formData.warranty || undefined,
          tags: formData.tags ? formData.tags.split(',').map((s: string) => s.trim()) : undefined,
          notes: formData.notes || undefined,
          image: formData.image || undefined,
        });

        // Update inventory
        await inventoryService.update(selectedProduct.inventoryId, {
          sku: formData.sku || undefined,
          quantity: parseInt(formData.stock as string | number) || 0,
          thresholdLow: parseInt(formData.minStock as string | number) || 0
        });
        
        console.log('[Inventory] Product and inventory updated successfully');
        Alert.alert('Success', 'Product and inventory updated successfully');
      } else {
        // Create new product first
        console.log('[Inventory] Creating new product:', formData.name);
        
        const newProduct = await productService.add({
          name: formData.name,
          description: formData.description || undefined,
          category: formData.category || undefined,
          brand: formData.brand || undefined,
          price: formData.price ? parseFloat(formData.price as string | number) : 0,
          costPrice: formData.costPrice ? parseFloat(formData.costPrice as string | number) : 0,
          barcode: formData.barcode || undefined,
          variants: formData.variants ? formData.variants.split(',').map((s: string) => s.trim()) : [],
          weight: formData.weight ? parseFloat(formData.weight as string | number) : undefined,
          dimensions: formData.dimensions || undefined,
          manufacturer: formData.manufacturer || undefined,
          supplier: formData.supplier || undefined,
          warranty: formData.warranty || undefined,
          tags: formData.tags ? formData.tags.split(',').map((s: string) => s.trim()) : [],
          notes: formData.notes || undefined,
          image: formData.image || '📦',
        });

        console.log('[Inventory] Product created:', newProduct._id);

        // Then create inventory entry with the product ID
        await inventoryService.add({
          storeId: tempStoreId,
          productId: [newProduct._id as string], // Use the created product's ID
          sku: formData.sku || undefined,
          quantity: parseInt(formData.stock as string | number) || 0,
          thresholdLow: parseInt(formData.minStock as string | number) || 0
        });
        
        console.log('[Inventory] Product and inventory created successfully');
        Alert.alert('Success', 'Product and inventory added successfully');
      }
      
      // Refresh inventory list
      await fetchInventory();
      resetForm();
      setCurrentScreen('list');
    } catch (err: any) {
      console.error('[Inventory] Error saving:', err);
      console.error('[Inventory] Error details:', err?.response?.data || err?.message);
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to save product and inventory';
      setError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatus = (stock: string | number): string => {
    const s = typeof stock === 'string' ? parseInt(stock) : stock;
    return s > 20 ? 'In Stock' : s > 0 ? 'Low Stock' : 'Out of Stock';
  };

  const handleEditProduct = (product: any) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name || '',
      description: product.description || '',
      category: product.category || '',
      brand: product.brand || '',
      price: product.price || '',
      costPrice: product.costPrice || '',
      stock: product.stock || '',
      minStock: product.thresholdLow?.toString() || '',
      maxStock: product.maxStock || '',
      sku: product.sku || '',
      barcode: product.barcode || '',
      variants: product.variants || '',
      weight: product.weight || '',
      dimensions: product.dimensions || '',
      manufacturer: product.manufacturer || '',
      supplier: product.supplier || '',
      warranty: product.warranty || '',
      tags: product.tags || '',
      notes: product.notes || '',
      image: product.image || '📦'
    });
    setCurrentScreen('form');
  };

  const handleDeleteProduct = async (id: string) => {
    Alert.alert(
      'Delete Inventory Item',
      'Are you sure you want to delete this inventory item?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoading(true);
              setError(null);
              await inventoryService.delete(id);
              Alert.alert('Success', 'Inventory item deleted successfully');
              await fetchInventory();
              if (currentScreen === 'detail') {
                setCurrentScreen('list');
              }
            } catch (err: any) {
              console.error('Error deleting inventory:', err);
              setError(err?.response?.data?.message || err?.message || 'Failed to delete inventory');
              Alert.alert('Error', err?.response?.data?.message || err?.message || 'Failed to delete inventory');
            } finally {
              setIsLoading(false);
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
  const handleQuickStockUpdate = async (inventoryId: string, adjustment: number) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const operation = adjustment > 0 ? 'add' : 'subtract';
      await inventoryService.updateQuantity(inventoryId, Math.abs(adjustment), operation);
      
      // Refresh inventory list
      await fetchInventory();
    } catch (err: any) {
      console.error('Error updating stock:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to update stock');
      Alert.alert('Error', err?.response?.data?.message || err?.message || 'Failed to update stock');
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-populate products from backend (disabled - using API now)
  const handleAutoPopulate = async (category: string) => {
    const categoryProducts = PRE_CREATED_PRODUCTS[category as keyof typeof PRE_CREATED_PRODUCTS];
    if (!categoryProducts) return;

    try {
      setIsLoading(true);
      setError(null);
      
      const tempStoreId = generateObjectId();
      const promises = categoryProducts.map(async (product) => {
        const tempProductId = generateObjectId();
        return inventoryService.add({
          storeId: tempStoreId,
          productId: tempProductId,
          sku: `${category.substring(0, 3).toUpperCase()}-${Math.floor(Math.random() * 1000)}`,
          quantity: 0,
          thresholdLow: 5
        });
      });

      await Promise.all(promises);
      await fetchInventory();
      setAutoPopulateVisible(false);
      Alert.alert('Success', `Added ${categoryProducts.length} inventory items from ${category} category!`);
    } catch (err: any) {
      console.error('Error auto-populating inventory:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to add inventory items');
      Alert.alert('Error', err?.response?.data?.message || err?.message || 'Failed to add inventory items');
    } finally {
      setIsLoading(false);
    }
  };

  // Product List Screen
  const ProductListScreen = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6C2BD9" />
      
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>Inventory</Text>
            <Text style={styles.headerSubtitle}>
              {isLoading ? 'Loading...' : `${products.length} products • Quick Actions`}
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={() => setAutoPopulateVisible(true)}
          >
            <Zap color="#FFFFFF" size={24} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
          <TouchableOpacity onPress={fetchInventory}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {isLoading && inventoryItems.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6C2BD9" />
          <Text style={styles.loadingText}>Loading inventory...</Text>
        </View>
      ) : null}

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
                    onPress={() => handleQuickStockUpdate(product.inventoryId, -1)}
                    disabled={isLoading}
                  >
                    <Minus color="#EF4444" size={16} strokeWidth={2.5} />
                  </TouchableOpacity>
                  <View style={styles.quickControlDivider} />
                  <TouchableOpacity 
                    style={styles.quickControlButton}
                    onPress={() => handleQuickStockUpdate(product.inventoryId, 1)}
                    disabled={isLoading}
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
                    onPress={() => handleQuickStockUpdate(product.inventoryId, -5)}
                    disabled={isLoading}
                  >
                    <PackageMinus color="#EF4444" size={18} />
                    <Text style={styles.listQuickText}>-5</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.listQuickButton}
                    onPress={() => handleQuickStockUpdate(product.inventoryId, 5)}
                    disabled={isLoading}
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
                  style={[styles.quickAddConfirm, isLoading && { opacity: 0.6 }]}
                  onPress={async () => {
                    if (stockAdjustment && selectedProduct) {
                      const adjustment = parseInt(stockAdjustment);
                      if (!isNaN(adjustment)) {
                        await handleQuickStockUpdate(selectedProduct.inventoryId, adjustment);
                        setQuickAddVisible(false);
                        setStockAdjustment('');
                      }
                    }
                  }}
                  disabled={isLoading || !stockAdjustment}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Check color="#FFFFFF" size={20} />
                      <Text style={styles.quickAddConfirmText}>Update Stock</Text>
                    </>
                  )}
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
              {(Object.keys(PRE_CREATED_PRODUCTS) as Array<keyof typeof PRE_CREATED_PRODUCTS>).map(category => (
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
                ${(parseFloat(formData.price || '0') - parseFloat(formData.costPrice || '0')).toFixed(2)} 
                ({(((parseFloat(formData.price || '0') - parseFloat(formData.costPrice || '0')) / parseFloat(formData.price || '1')) * 100).toFixed(1)}%)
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
              onPress={() => handleDeleteProduct(selectedProduct.inventoryId || selectedProduct.id)}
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
                  onPress={() => handleQuickStockUpdate(selectedProduct.inventoryId, -10)}
                  disabled={isLoading}
                >
                  <PackageMinus color="#EF4444" size={20} />
                  <Text style={styles.detailStockButtonText}>-10</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.inventoryId, -5)}
                  disabled={isLoading}
                >
                  <PackageMinus color="#EF4444" size={20} />
                  <Text style={styles.detailStockButtonText}>-5</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.inventoryId, 5)}
                  disabled={isLoading}
                >
                  <PackagePlus color="#10B981" size={20} />
                  <Text style={styles.detailStockButtonText}>+5</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.inventoryId, 10)}
                  disabled={isLoading}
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



export default InventoryManagement;

