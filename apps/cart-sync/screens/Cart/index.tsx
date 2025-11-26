import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, StatusBar, Platform } from 'react-native';
import { Plus, Minus, ShoppingCart, Check, X, AlertCircle, ArrowLeft, Search, Package, Clock, Grid, List, ChevronRight, TrendingUp } from 'lucide-react-native';

const STATUSBAR_HEIGHT = Platform.OS === 'ios' ? 44 : StatusBar.currentHeight || 0;

const SelfCart = () => {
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  
  // App Bar Styles
  appBar: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 30,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 1,
  },
  appBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  appBarLeft: {
    flex: 1,
  },
  appBarTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#FFF',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  appBarSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '500',
  },
  quickActionButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  progressContainer: {
    marginTop: 20,
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFF',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 8,
    fontWeight: '600',
  },

  // Search Section
  searchSection: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 4,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  viewButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewButtonActive: {
    backgroundColor: '#F3F4F6',
  },

  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    paddingBottom: 20,
    paddingTop: 20,
  },

  // Section Styles
  section: {
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 24,
  },
  catalogTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
    letterSpacing: -0.3,
  },

  // Product Card - Grid View
  catalogGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  productCardGrid: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  productImagePlaceholder: {
    height: 120,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    padding: 14,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    minHeight: 36,
  },
  productCategory: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 10,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#7C3AED',
  },
  addToCartBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },

  // Product Card - List View
  catalogList: {
    gap: 12,
  },
  productCardList: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  productImagePlaceholderList: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  productInfoList: {
    flex: 1,
  },
  productNameList: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  productCategoryList: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 6,
  },
  productPriceList: {
    fontSize: 16,
    fontWeight: '700',
    color: '#7C3AED',
  },
  addToCartBtnList: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },

  // Floating Cart Button
  floatingCartBtn: {
    position: 'absolute',
    bottom: 110,
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  floatingCartIcon: {
    position: 'relative',
  },
  floatingCartBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: '#FFF',
  },
  floatingCartBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },

  // Cart Modal - New Full Screen Design
  modalFullScreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContentNew: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    height: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 20,
  },

  // Cart Modal (Old - Keep for reference)
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 8,
    paddingBottom: 32,
    height: '95%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  modalHeaderIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  modalCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartModalSummary: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginTop: 20,
    marginBottom: 20,
    gap: 12,
  },
  cartModalSummaryItem: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  summaryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cartModalSummaryValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  cartModalSummaryLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  cartModalList: {
    flex: 1,
    paddingHorizontal: 24,
  },
  cartModalListContent: {
    paddingBottom: 20,
    flexGrow: 1,
  },
  cartModalItem: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cartModalItemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cartModalItemIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  cartModalItemDetails: {
    flex: 1,
  },
  cartModalItemName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  cartModalItemMeta: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 8,
  },
  cartModalItemPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  cartModalItemPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#7C3AED',
  },
  cartModalItemPriceLabel: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  cartModalRemoveBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  cartModalItemBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  cartModalQuantitySection: {
    flex: 1,
  },
  quantityLabelSmall: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 8,
  },
  cartModalQuantity: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 4,
    alignSelf: 'flex-start',
  },
  cartModalQtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cartModalQtyValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    minWidth: 40,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  cartModalItemTotalSection: {
    alignItems: 'flex-end',
  },
  itemTotalLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  itemTotalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalFooter: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom:20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  modalStartShoppingBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  startShoppingBtnContent: {
    flex: 1,
  },
  modalStartShoppingBtnText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  modalStartShoppingBtnSubtext: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '500',
  },

  // Empty Cart State
  emptyCartContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
    minHeight: 400,
  },
  emptyCartIconContainer: {
    position: 'relative',
    marginBottom: 32,
  },
  emptyCartIconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 8,
    borderColor: '#FFF',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  emptyCartDots: {
    position: 'absolute',
    bottom: -10,
    right: -10,
    flexDirection: 'row',
    gap: 6,
  },
  emptyCartDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  emptyCartTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  emptyCartSubtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  emptyCartSteps: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 36,
  },
  emptyCartStep: {
    alignItems: 'center',
    flex: 1,
  },
  emptyCartStepNumber: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 3,
    borderColor: '#7C3AED',
  },
  emptyCartStepNumberText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#7C3AED',
  },
  emptyCartStepText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyCartBtn: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  emptyCartBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Quantity Selector (Shopping Mode)
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 4,
  },
  quantityBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  quantityValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    minWidth: 36,
    textAlign: 'center',
    marginHorizontal: 8,
  },

  // Shopping Item
  shoppingItem: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  shoppingItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  shoppingItemLeft: {
    flex: 1,
    flexDirection: 'row',
    marginRight: 12,
  },
  shoppingItemIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  shoppingItemInfo: {
    flex: 1,
  },
  shoppingItemName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  shoppingItemMeta: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 6,
  },
  shoppingItemQty: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7C3AED',
  },

  // Status Badges
  statusBadgeContainer: {
    alignSelf: 'flex-start',
  },
  statusBadgeGreen: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadgeRed: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadgeGray: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Status Buttons
  statusButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
  },
  statusBtnGreen: {
    backgroundColor: '#F0FDF4',
    borderColor: '#D1FAE5',
  },
  statusBtnActiveGreen: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  statusBtnRed: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FEE2E2',
  },
  statusBtnActiveRed: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  statusBtnGray: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  statusBtnActiveGray: {
    backgroundColor: '#6B7280',
    borderColor: '#6B7280',
  },
  statusBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
    marginLeft: 6,
  },
  statusBtnTextActive: {
    color: '#FFF',
  },

  // Quantity Picker
  quantityPicker: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  quantityLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },

  // Bottom Panel
  bottomPanel: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  summaryStats: {
    flexDirection: 'row',
    marginBottom: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 20,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginTop: 10,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  checkoutBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  checkoutBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginRight: 8,
  },

  // Checkout Summary
  summaryCardsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryCardIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryCardValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  summaryCardLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    textAlign: 'center',
  },

  // Checkout Section
  checkoutSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  checkoutSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  checkoutSectionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkoutSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.3,
  },
  checkoutItem: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  checkoutItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  checkoutItemDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  checkoutItemDetails: {
    flex: 1,
  },
  checkoutItemName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  checkoutItemMeta: {
    fontSize: 12,
    color: '#6B7280',
  },
  checkoutItemBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#D1FAE5',
  },
  checkoutItemBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#10B981',
  },

  // Action Buttons
  actionButtonsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  actionBtnIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3AED',
    textAlign: 'center',
  },
});

export default SelfCart;

