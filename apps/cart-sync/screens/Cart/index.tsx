import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, StatusBar, Platform } from 'react-native';
import { Plus, Minus, ShoppingCart, Check, X, AlertCircle, ArrowLeft, Search, Package, Clock, Grid, List, ChevronRight, TrendingUp } from 'lucide-react-native';
import {styles} from "./styles"
const STATUSBAR_HEIGHT = Platform.OS === 'ios' ? 44 : StatusBar.currentHeight || 0;

const SelfCartSystem = () => {
  const [currentScreen, setCurrentScreen] = useState('create');
  const [cartItems, setCartItems] = useState([]);
  const [shoppingItems, setShoppingItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [showCartModal, setShowCartModal] = useState(false);
  const scrollViewRef = useRef(null);

  const catalogItems = [
    { id: 1, name: 'Wireless Headphones', category: 'Electronics', price: 149.99, sku: 'WH-001' },
    { id: 2, name: 'Smart Watch Pro', category: 'Electronics', price: 299.99, sku: 'SW-002' },
    { id: 3, name: 'Laptop Stand', category: 'Accessories', price: 45.99, sku: 'LS-003' },
    { id: 4, name: 'USB-C Cable', category: 'Accessories', price: 19.99, sku: 'UC-004' },
    { id: 5, name: 'Bluetooth Speaker', category: 'Electronics', price: 89.99, sku: 'BS-005' },
    { id: 6, name: 'Phone Case', category: 'Accessories', price: 29.99, sku: 'PC-006' },
  ];

  const addToCart = (item) => {
    const existingItem = cartItems.find(i => i.id === item.id);
    if (existingItem) {
      setCartItems(cartItems.map(i => 
        i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
      ));
    } else {
      setCartItems([...cartItems, { ...item, quantity: 1 }]);
    }
  };

  const updateCartQuantity = (id, delta) => {
    setCartItems(cartItems.map(item => {
      if (item.id === id) {
        const newQuantity = Math.max(0, item.quantity + delta);
        return newQuantity === 0 ? null : { ...item, quantity: newQuantity };
      }
      return item;
    }).filter(Boolean));
  };

  const removeFromCart = (id) => {
    setCartItems(cartItems.filter(item => item.id !== id));
  };

  const startShopping = () => {
    setShoppingItems(cartItems.map(item => ({
      ...item,
      status: 'unmarked',
      takenQuantity: 0
    })));
    setShowCartModal(false);
    setCurrentScreen('shopping');
  };

  const updateItemStatus = (id, status) => {
    setShoppingItems(shoppingItems.map(item =>
      item.id === id ? { ...item, status } : item
    ));
  };

  const updateTakenQuantity = (id, delta) => {
    setShoppingItems(shoppingItems.map(item => {
      if (item.id === id) {
        const newTaken = Math.max(0, Math.min(item.quantity, item.takenQuantity + delta));
        return { ...item, takenQuantity: newTaken };
      }
      return item;
    }));
  };

  const proceedToCheckout = () => {
    setCurrentScreen('checkout');
  };

  const getTakenItems = () => shoppingItems.filter(item => item.status === 'available' && item.takenQuantity > 0);
  const getNotAvailableItems = () => shoppingItems.filter(item => item.status === 'notAvailable');
  const getForgottenItems = () => shoppingItems.filter(item => item.status === 'unmarked' || (item.status === 'available' && item.takenQuantity === 0));

  const getTotalCartItems = () => cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const saveHistory = () => {
    alert('Order history saved successfully!');
  };

  const reorder = () => {
    setCurrentScreen('create');
    setCartItems([]);
    setShoppingItems([]);
  };

  const retryLater = () => {
    alert('Items marked for retry later!');
  };

  // Cart Modal Component
  const CartModal = () => (
    <View style={styles.modalFullScreen}>
      <StatusBar barStyle="light-content" backgroundColor="rgba(0,0,0,0.5)" translucent={true} />
      <TouchableOpacity 
        style={styles.modalBackdrop} 
        activeOpacity={1}
        onPress={() => setShowCartModal(false)}
      />
      <View style={[styles.modalContentNew, { paddingTop: STATUSBAR_HEIGHT + 8 }]}>
        {/* Modal Header */}
        <View style={styles.modalHeader}>
          <View style={styles.modalHeaderLeft}>
            <View style={styles.modalHeaderIconContainer}>
              <ShoppingCart color="#7C3AED" size={28} />
            </View>
            <View style={styles.modalHeaderText}>
              <Text style={styles.modalTitle}>Shopping Cart</Text>
              <Text style={styles.modalSubtitle}>
                {cartItems.length > 0 
                  ? `${cartItems.length} product${cartItems.length > 1 ? 's' : ''} • ${getTotalCartItems()} item${getTotalCartItems() > 1 ? 's' : ''}`
                  : 'Ready to start shopping'
                }
              </Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.modalCloseBtn}
            onPress={() => setShowCartModal(false)}
          >
            <X color="#6B7280" size={24} />
          </TouchableOpacity>
        </View>

        {cartItems.length > 0 ? (
          <>
            {/* Cart Summary Cards */}
            <View style={styles.cartModalSummary}>
              <View style={styles.cartModalSummaryItem}>
                <View style={styles.summaryIconContainer}>
                  <Package color="#7C3AED" size={24} />
                </View>
                <Text style={styles.cartModalSummaryValue}>{getTotalCartItems()}</Text>
                <Text style={styles.cartModalSummaryLabel}>Total Items</Text>
              </View>
              <View style={styles.cartModalSummaryItem}>
                <View style={[styles.summaryIconContainer, { backgroundColor: '#D1FAE5' }]}>
                  <Grid color="#10B981" size={24} />
                </View>
                <Text style={styles.cartModalSummaryValue}>{cartItems.length}</Text>
                <Text style={styles.cartModalSummaryLabel}>Products</Text>
              </View>
            </View>

            {/* Cart Items List */}
            <ScrollView 
              style={styles.cartModalList}
              showsVerticalScrollIndicator={true}
              contentContainerStyle={styles.cartModalListContent}
              nestedScrollEnabled={true}
              bounces={true}
              scrollEnabled={true}
            >
              {cartItems.map(item => (
                <View key={item.id} style={styles.cartModalItem}>
                  <View style={styles.cartModalItemTop}>
                    <View style={styles.cartModalItemIcon}>
                      <Package color="#7C3AED" size={24} />
                    </View>
                    <View style={styles.cartModalItemDetails}>
                      <Text style={styles.cartModalItemName}>{item.name}</Text>
                      <Text style={styles.cartModalItemMeta}>{item.category}</Text>
                      <View style={styles.cartModalItemPriceRow}>
                        <Text style={styles.cartModalItemPrice}>${item.price}</Text>
                        <Text style={styles.cartModalItemPriceLabel}>per unit</Text>
                      </View>
                    </View>
                    <TouchableOpacity 
                      style={styles.cartModalRemoveBtn}
                      onPress={() => removeFromCart(item.id)}
                    >
                      <X color="#EF4444" size={20} />
                    </TouchableOpacity>
                  </View>
                  
                  <View style={styles.cartModalItemBottom}>
                    <View style={styles.cartModalQuantitySection}>
                      <Text style={styles.quantityLabelSmall}>Quantity</Text>
                      <View style={styles.cartModalQuantity}>
                        <TouchableOpacity 
                          style={styles.cartModalQtyBtn}
                          onPress={() => updateCartQuantity(item.id, -1)}
                        >
                          <Minus color="#7C3AED" size={16} />
                        </TouchableOpacity>
                        <Text style={styles.cartModalQtyValue}>{item.quantity}</Text>
                        <TouchableOpacity 
                          style={styles.cartModalQtyBtn}
                          onPress={() => updateCartQuantity(item.id, 1)}
                        >
                          <Plus color="#7C3AED" size={16} />
                        </TouchableOpacity>
                      </View>
                    </View>
                    
                    <View style={styles.cartModalItemTotalSection}>
                      <Text style={styles.itemTotalLabel}>Subtotal</Text>
                      <Text style={styles.itemTotalValue}>${(item.price * item.quantity).toFixed(2)}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>

            {/* Start Shopping Button */}
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.modalStartShoppingBtn}
                onPress={startShopping}
              >
                <View style={styles.startShoppingBtnContent}>
                  <Text style={styles.modalStartShoppingBtnText}>Start Shopping</Text>
                  <Text style={styles.modalStartShoppingBtnSubtext}>{cartItems.length} products ready</Text>
                </View>
                <ChevronRight color="#FFF" size={24} />
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.emptyCartContainer}>
            <View style={styles.emptyCartIconContainer}>
              <View style={styles.emptyCartIconCircle}>
                <ShoppingCart color="#7C3AED" size={48} />
              </View>
              <View style={styles.emptyCartDots}>
                <View style={[styles.emptyCartDot, { backgroundColor: '#7C3AED' }]} />
                <View style={[styles.emptyCartDot, { backgroundColor: '#A78BFA' }]} />
                <View style={[styles.emptyCartDot, { backgroundColor: '#C4B5FD' }]} />
              </View>
            </View>
            <Text style={styles.emptyCartTitle}>Your cart is empty</Text>
            <Text style={styles.emptyCartSubtitle}>
              Start adding products from our catalog to see them here. Build your perfect shopping list!
            </Text>
            <View style={styles.emptyCartSteps}>
              <View style={styles.emptyCartStep}>
                <View style={styles.emptyCartStepNumber}>
                  <Text style={styles.emptyCartStepNumberText}>1</Text>
                </View>
                <Text style={styles.emptyCartStepText}>Browse products</Text>
              </View>
              <View style={styles.emptyCartStep}>
                <View style={styles.emptyCartStepNumber}>
                  <Text style={styles.emptyCartStepNumberText}>2</Text>
                </View>
                <Text style={styles.emptyCartStepText}>Add to cart</Text>
              </View>
              <View style={styles.emptyCartStep}>
                <View style={styles.emptyCartStepNumber}>
                  <Text style={styles.emptyCartStepNumberText}>3</Text>
                </View>
                <Text style={styles.emptyCartStepText}>Start shopping</Text>
              </View>
            </View>
            <TouchableOpacity 
              style={styles.emptyCartBtn}
              onPress={() => setShowCartModal(false)}
            >
              <Package color="#FFF" size={20} />
              <Text style={styles.emptyCartBtnText}>Browse Catalog</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );

  // Create Cart Screen
  const CreateCartScreen = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* App Bar */}
      <View style={styles.appBar}>
        <View style={styles.appBarContent}>
          <View style={styles.appBarLeft}>
            <Text style={styles.appBarTitle}>Self Cart</Text>
            <Text style={styles.appBarSubtitle}>Browse and add to cart</Text>
          </View>
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={() => setSearchQuery('')}
          >
            <Package color="#FFF" size={24} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search and Filter Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Search color="#9CA3AF" size={20} />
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
            <Grid color={viewMode === 'grid' ? '#7C3AED' : '#6B7280'} size={20} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.viewButton, viewMode === 'list' && styles.viewButtonActive]}
            onPress={() => setViewMode('list')}
          >
            <List color={viewMode === 'list' ? '#7C3AED' : '#6B7280'} size={20} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        ref={scrollViewRef}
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
              {catalogItems.filter(item => 
                item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.sku.toLowerCase().includes(searchQuery.toLowerCase())
              ).map(item => (
                <View key={item.id} style={styles.productCardGrid}>
                  <View style={styles.productImagePlaceholder}>
                    <Package color="#7C3AED" size={32} />
                  </View>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                    <Text style={styles.productCategory}>{item.category}</Text>
                    <View style={styles.productFooter}>
                      <Text style={styles.productPrice}>${item.price}</Text>
                      <TouchableOpacity 
                        style={styles.addToCartBtn}
                        onPress={() => addToCart(item)}
                      >
                        <Plus color="#FFF" size={18} />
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
              {catalogItems.filter(item => 
                item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.sku.toLowerCase().includes(searchQuery.toLowerCase())
              ).map(item => (
                <View key={item.id} style={styles.productCardList}>
                  <View style={styles.productImagePlaceholderList}>
                    <Package color="#7C3AED" size={28} />
                  </View>
                  <View style={styles.productInfoList}>
                    <Text style={styles.productNameList}>{item.name}</Text>
                    <Text style={styles.productCategoryList}>{item.category} • {item.sku}</Text>
                    <Text style={styles.productPriceList}>${item.price}</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.addToCartBtnList}
                    onPress={() => addToCart(item)}
                  >
                    <Plus color="#FFF" size={20} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Cart Button */}
      {!showCartModal && (
        <TouchableOpacity 
          style={styles.floatingCartBtn}
          onPress={() => setShowCartModal(true)}
          activeOpacity={0.9}
        >
          <View style={styles.floatingCartIcon}>
            <ShoppingCart color="#FFF" size={26} />
            {cartItems.length > 0 && (
              <View style={styles.floatingCartBadge}>
                <Text style={styles.floatingCartBadgeText}>{getTotalCartItems()}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      )}
    </View>
  );

  // Shopping Mode Screen
  const ShoppingModeScreen = () => {
    const totalItems = shoppingItems.reduce((sum, item) => sum + item.takenQuantity, 0);
    const checkedItems = shoppingItems.filter(item => item.status !== 'unmarked').length;
    const progress = shoppingItems.length > 0 ? (checkedItems / shoppingItems.length) * 100 : 0;

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        
        {/* App Bar */}
        <View style={styles.appBar}>
          <View style={styles.appBarContent}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => setCurrentScreen('create')}
            >
              <ArrowLeft color="#FFF" size={24} />
            </TouchableOpacity>
            <View style={styles.appBarLeft}>
              <Text style={styles.appBarTitle}>Shopping Mode</Text>
              <Text style={styles.appBarSubtitle}>Mark items as you collect</Text>
            </View>
          </View>
          
          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{checkedItems}/{shoppingItems.length} checked • {totalItems} collected</Text>
          </View>
        </View>

        <ScrollView 
          style={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContentContainer}
        >
          {shoppingItems.map(item => (
            <View key={item.id} style={styles.shoppingItem}>
              <View style={styles.shoppingItemHeader}>
                <View style={styles.shoppingItemLeft}>
                  <View style={styles.shoppingItemIcon}>
                    <Package color="#7C3AED" size={28} />
                  </View>
                  <View style={styles.shoppingItemInfo}>
                    <Text style={styles.shoppingItemName}>{item.name}</Text>
                    <Text style={styles.shoppingItemMeta}>{item.category}</Text>
                    <Text style={styles.shoppingItemQty}>Need: {item.quantity} units</Text>
                  </View>
                </View>
                
                {/* Status Badge */}
                <View style={styles.statusBadgeContainer}>
                  {item.status === 'available' && (
                    <View style={styles.statusBadgeGreen}>
                      <Check color="#10B981" size={16} />
                    </View>
                  )}
                  {item.status === 'notAvailable' && (
                    <View style={styles.statusBadgeRed}>
                      <X color="#EF4444" size={16} />
                    </View>
                  )}
                  {item.status === 'unmarked' && (
                    <View style={styles.statusBadgeGray}>
                      <AlertCircle color="#9CA3AF" size={16} />
                    </View>
                  )}
                </View>
              </View>

              {/* Status Buttons */}
              <View style={styles.statusButtons}>
                <TouchableOpacity 
                  style={[
                    styles.statusBtn,
                    styles.statusBtnGreen,
                    item.status === 'available' && styles.statusBtnActiveGreen
                  ]}
                  onPress={() => updateItemStatus(item.id, 'available')}
                >
                  <Check color={item.status === 'available' ? '#FFF' : '#10B981'} size={18} />
                  <Text style={[
                    styles.statusBtnText,
                    item.status === 'available' && styles.statusBtnTextActive
                  ]}>Available</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[
                    styles.statusBtn,
                    styles.statusBtnRed,
                    item.status === 'notAvailable' && styles.statusBtnActiveRed
                  ]}
                  onPress={() => updateItemStatus(item.id, 'notAvailable')}
                >
                  <X color={item.status === 'notAvailable' ? '#FFF' : '#EF4444'} size={18} />
                  <Text style={[
                    styles.statusBtnText,
                    item.status === 'notAvailable' && styles.statusBtnTextActive
                  ]}>Not Avail.</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[
                    styles.statusBtn,
                    styles.statusBtnGray,
                    item.status === 'unmarked' && styles.statusBtnActiveGray
                  ]}
                  onPress={() => updateItemStatus(item.id, 'unmarked')}
                >
                  <AlertCircle color={item.status === 'unmarked' ? '#FFF' : '#9CA3AF'} size={18} />
                  <Text style={[
                    styles.statusBtnText,
                    item.status === 'unmarked' && styles.statusBtnTextActive
                  ]}>Skip</Text>
                </TouchableOpacity>
              </View>

              {/* Quantity Picker for Available Items */}
              {item.status === 'available' && (
                <View style={styles.quantityPicker}>
                  <Text style={styles.quantityLabel}>Collected:</Text>
                  <View style={styles.quantitySelector}>
                    <TouchableOpacity 
                      style={styles.quantityBtn}
                      onPress={() => updateTakenQuantity(item.id, -1)}
                    >
                      <Minus color="#7C3AED" size={16} />
                    </TouchableOpacity>
                    <Text style={styles.quantityValue}>{item.takenQuantity}</Text>
                    <TouchableOpacity 
                      style={styles.quantityBtn}
                      onPress={() => updateTakenQuantity(item.id, 1)}
                    >
                      <Plus color="#7C3AED" size={16} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          ))}

          <View style={{ height: 180 }} />
        </ScrollView>

        {/* Bottom Summary Panel */}
        <View style={styles.bottomPanel}>
          <View style={styles.summaryStats}>
            <View style={styles.statItem}>
              <Package color="#7C3AED" size={24} />
              <Text style={styles.statValue}>{totalItems}</Text>
              <Text style={styles.statLabel}>Collected</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <TrendingUp color="#10B981" size={24} />
              <Text style={styles.statValue}>{Math.round(progress)}%</Text>
              <Text style={styles.statLabel}>Progress</Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.checkoutBtn}
            onPress={proceedToCheckout}
          >
            <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
            <ChevronRight color="#FFF" size={24} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  };

  // Checkout Summary Screen
  const CheckoutSummaryScreen = () => {
    const takenItems = getTakenItems();
    const notAvailableItems = getNotAvailableItems();
    const forgottenItems = getForgottenItems();

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        
        {/* App Bar */}
        <View style={styles.appBar}>
          <View style={styles.appBarContent}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => setCurrentScreen('shopping')}
            >
              <ArrowLeft color="#FFF" size={24} />
            </TouchableOpacity>
            <View style={styles.appBarLeft}>
              <Text style={styles.appBarTitle}>Checkout Summary</Text>
              <Text style={styles.appBarSubtitle}>Review your shopping results</Text>
            </View>
          </View>
        </View>

        <ScrollView 
          style={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContentContainer}
        >
          {/* Summary Cards */}
          <View style={styles.summaryCardsContainer}>
            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#D1FAE5' }]}>
                <Check color="#10B981" size={24} />
              </View>
              <Text style={styles.summaryCardValue}>{takenItems.length}</Text>
              <Text style={styles.summaryCardLabel}>Items Taken</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#FEE2E2' }]}>
                <X color="#EF4444" size={24} />
              </View>
              <Text style={styles.summaryCardValue}>{notAvailableItems.length}</Text>
              <Text style={styles.summaryCardLabel}>Not Available</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#FEF3C7' }]}>
                <AlertCircle color="#F59E0B" size={24} />
              </View>
              <Text style={styles.summaryCardValue}>{forgottenItems.length}</Text>
              <Text style={styles.summaryCardLabel}>Forgotten</Text>
            </View>
          </View>

          {/* Taken Items Section */}
          {takenItems.length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.checkoutSectionHeader}>
                <View style={[styles.checkoutSectionIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Check color="#10B981" size={20} />
                </View>
                <Text style={styles.checkoutSectionTitle}>Taken Items</Text>
              </View>
              {takenItems.map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={[styles.checkoutItemDot, { backgroundColor: '#10B981' }]} />
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{item.name}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category}</Text>
                    </View>
                  </View>
                  <View style={[styles.checkoutItemBadge, { backgroundColor: '#D1FAE5' }]}>
                    <Text style={[styles.checkoutItemBadgeText, { color: '#10B981' }]}>{item.takenQuantity}/{item.quantity}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Not Available Section */}
          {notAvailableItems.length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.checkoutSectionHeader}>
                <View style={[styles.checkoutSectionIcon, { backgroundColor: '#FEE2E2' }]}>
                  <X color="#EF4444" size={20} />
                </View>
                <Text style={styles.checkoutSectionTitle}>Not Available</Text>
              </View>
              {notAvailableItems.map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={[styles.checkoutItemDot, { backgroundColor: '#EF4444' }]} />
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{item.name}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category}</Text>
                    </View>
                  </View>
                  <View style={[styles.checkoutItemBadge, { backgroundColor: '#FEE2E2' }]}>
                    <Text style={[styles.checkoutItemBadgeText, { color: '#EF4444' }]}>Out of stock</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Forgotten Section */}
          {forgottenItems.length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.checkoutSectionHeader}>
                <View style={[styles.checkoutSectionIcon, { backgroundColor: '#FEF3C7' }]}>
                  <AlertCircle color="#F59E0B" size={20} />
                </View>
                <Text style={styles.checkoutSectionTitle}>Forgotten Items</Text>
              </View>
              {forgottenItems.map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={[styles.checkoutItemDot, { backgroundColor: '#F59E0B' }]} />
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{item.name}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category}</Text>
                    </View>
                  </View>
                  <View style={[styles.checkoutItemBadge, { backgroundColor: '#FEF3C7' }]}>
                    <Text style={[styles.checkoutItemBadgeText, { color: '#F59E0B' }]}>Not collected</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={saveHistory}
          >
            <View style={styles.actionBtnIcon}>
              <Package color="#7C3AED" size={20} />
            </View>
            <Text style={styles.actionBtnText}>Save History</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={reorder}
          >
            <View style={styles.actionBtnIcon}>
              <ShoppingCart color="#7C3AED" size={20} />
            </View>
            <Text style={styles.actionBtnText}>Reorder</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={retryLater}
          >
            <View style={styles.actionBtnIcon}>
              <Clock color="#7C3AED" size={20} />
            </View>
            <Text style={styles.actionBtnText}>Retry Later</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  };

  return (
    <>
      {currentScreen === 'create' && <CreateCartScreen />}
      {currentScreen === 'shopping' && <ShoppingModeScreen />}
      {currentScreen === 'checkout' && <CheckoutSummaryScreen />}
      
      {/* Global Cart Modal */}
      {showCartModal && <CartModal />}
    </>
  );
};



export default SelfCartSystem;