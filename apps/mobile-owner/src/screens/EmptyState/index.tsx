import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Dimensions, StatusBar } from 'react-native';
import { Box, ShoppingCart, Bell, Package, Plus, Search } from 'lucide-react-native';
import { styles } from './styles';

const { width } = Dimensions.get('window');

type ScreenType = 'products' | 'cart' | 'notifications';

const EmptyStateScreens: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('products');

  const EmptyProducts = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Inventory</Text>
        <Text style={styles.headerSubtitle}>0 products</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.illustrationContainer}>
          <View style={styles.circle}>
            <View style={styles.innerCircle}>
              <Package stroke="#7C3AED" width={80} height={80} strokeWidth={1.5} />
            </View>
          </View>

          <View style={[styles.floatingDot, { top: 20, left: 20 }]} />
          <View style={[styles.floatingDot, { bottom: 40, right: 30 }]} />
          <View style={[styles.floatingRing, { top: 60, right: 20 }]} />
          <View style={[styles.floatingRing, { bottom: 20, left: 40 }]} />
        </View>

        <View style={styles.textContainer}>
          <Text style={styles.emptyTitle}>No Products Yet</Text>
          <Text style={styles.emptyDescription}>
            Start building your inventory by adding your first product. Track stock, manage prices, and grow your business.
          </Text>
        </View>

        <TouchableOpacity style={styles.primaryButton} activeOpacity={0.8}>
          <Plus stroke="#FFFFFF" width={24} height={24} strokeWidth={2.5} />
          <Text style={styles.primaryButtonText}>Add Your First Product</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} activeOpacity={0.7}>
          <Search stroke="#7C3AED" width={20} height={20} strokeWidth={2} />
          <Text style={styles.secondaryButtonText}>Import Products</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.switcherContainer}>
        <TouchableOpacity
          style={[styles.switcherButton, currentScreen === 'products' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('products')}
        >
          <Text style={[styles.switcherText, currentScreen === 'products' && styles.switcherTextActive]}>No Products</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switcherButton, currentScreen === 'cart' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('cart')}
        >
          <Text style={[styles.switcherText, currentScreen === 'cart' && styles.switcherTextActive]}>Empty Cart</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switcherButton, currentScreen === 'notifications' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('notifications')}
        >
          <Text style={[styles.switcherText, currentScreen === 'notifications' && styles.switcherTextActive]}>
            No Notifications
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const EmptyCart = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Shopping Cart</Text>
        <Text style={styles.headerSubtitle}>0 items</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.illustrationContainer}>
          <View style={[styles.circle, { backgroundColor: '#FEF3C7' }]}>
            <View style={[styles.innerCircle, { backgroundColor: '#FDE68A' }]}>
              <ShoppingCart stroke="#F59E0B" width={80} height={80} strokeWidth={1.5} />
            </View>
          </View>

          <View style={[styles.floatingDot, { top: 30, left: 30, backgroundColor: '#FCD34D' }]} />
          <View style={[styles.floatingDot, { bottom: 50, right: 20, backgroundColor: '#FBBF24' }]} />
          <View style={[styles.floatingRing, { top: 50, right: 30, borderColor: '#F59E0B' }]} />
          <View style={[styles.floatingRing, { bottom: 30, left: 30, borderColor: '#FBBF24' }]} />
        </View>

        <View style={styles.textContainer}>
          <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
          <Text style={styles.emptyDescription}>
            Looks like you haven't added anything to your cart yet. Browse products and add items you love!
          </Text>
        </View>

        <TouchableOpacity style={[styles.primaryButton, { backgroundColor: '#F59E0B' }]} activeOpacity={0.8}>
          <Search stroke="#FFFFFF" width={24} height={24} strokeWidth={2.5} />
          <Text style={styles.primaryButtonText}>Browse Products</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.secondaryButton, { borderColor: '#F59E0B' }]} activeOpacity={0.7}>
          <Box stroke="#F59E0B" width={20} height={20} strokeWidth={2} />
          <Text style={[styles.secondaryButtonText, { color: '#F59E0B' }]}>View Saved Items</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.switcherContainer}>
        <TouchableOpacity
          style={[styles.switcherButton, currentScreen === 'products' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('products')}
        >
          <Text style={[styles.switcherText, currentScreen === 'products' && styles.switcherTextActive]}>No Products</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switcherButton, currentScreen === 'cart' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('cart')}
        >
          <Text style={[styles.switcherText, currentScreen === 'cart' && styles.switcherTextActive]}>Empty Cart</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switcherButton, currentScreen === 'notifications' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('notifications')}
        >
          <Text style={[styles.switcherText, currentScreen === 'notifications' && styles.switcherTextActive]}>
            No Notifications
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const EmptyNotifications = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        <Text style={styles.headerSubtitle}>All caught up!</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.illustrationContainer}>
          <View style={[styles.circle, { backgroundColor: '#DBEAFE' }]}>
            <View style={[styles.innerCircle, { backgroundColor: '#BFDBFE' }]}>
              <Bell stroke="#3B82F6" width={80} height={80} strokeWidth={1.5} />
            </View>
          </View>

          <View style={[styles.floatingDot, { top: 25, left: 25, backgroundColor: '#93C5FD' }]} />
          <View style={[styles.floatingDot, { bottom: 45, right: 25, backgroundColor: '#60A5FA' }]} />
          <View style={[styles.floatingRing, { top: 55, right: 25, borderColor: '#3B82F6' }]} />
          <View style={[styles.floatingRing, { bottom: 25, left: 35, borderColor: '#60A5FA' }]} />
        </View>

        <View style={styles.textContainer}>
          <Text style={styles.emptyTitle}>No Notifications</Text>
          <Text style={styles.emptyDescription}>
            You're all caught up! We'll notify you about important updates, low stock alerts, and new orders.
          </Text>
        </View>

        <TouchableOpacity style={[styles.primaryButton, { backgroundColor: '#3B82F6' }]} activeOpacity={0.8}>
          <Box stroke="#FFFFFF" width={24} height={24} strokeWidth={2.5} />
          <Text style={styles.primaryButtonText}>Check Inventory</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.secondaryButton, { borderColor: '#3B82F6' }]} activeOpacity={0.7}>
          <Bell stroke="#3B82F6" width={20} height={20} strokeWidth={2} />
          <Text style={[styles.secondaryButtonText, { color: '#3B82F6' }]}>Notification Settings</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.switcherContainer}>
        <TouchableOpacity
          style={[styles.switcherButton, currentScreen === 'products' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('products')}
        >
          <Text style={[styles.switcherText, currentScreen === 'products' && styles.switcherTextActive]}>No Products</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switcherButton, currentScreen === 'cart' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('cart')}
        >
          <Text style={[styles.switcherText, currentScreen === 'cart' && styles.switcherTextActive]}>Empty Cart</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switcherButton, currentScreen === 'notifications' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('notifications')}
        >
          <Text style={[styles.switcherText, currentScreen === 'notifications' && styles.switcherTextActive]}>
            No Notifications
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      {currentScreen === 'products' && <EmptyProducts />}
      {currentScreen === 'cart' && <EmptyCart />}
      {currentScreen === 'notifications' && <EmptyNotifications />}
    </View>
  );
};

export default EmptyStateScreens;

