import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  iconColor?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  iconColor = '#D1D5DB',
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons name={icon} size={64} color={iconColor} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  iconContainer: {
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default EmptyState;

// Export pre-made empty states
export const EmptyProducts = () => (
  <EmptyState
    icon="cube-outline"
    title="No Products Yet"
    description="Start by adding your first product to the inventory"
  />
);

export const EmptyCart = () => (
  <EmptyState
    icon="cart-outline"
    title="Cart is Empty"
    description="Add products to your cart to get started"
  />
);

export const EmptyNotifications = () => (
  <EmptyState
    icon="notifications-outline"
    title="No Notifications"
    description="You're all caught up! No new notifications"
  />
);

export const EmptyOrders = () => (
  <EmptyState
    icon="receipt-outline"
    title="No Orders Found"
    description="Your order history will appear here"
  />
);

