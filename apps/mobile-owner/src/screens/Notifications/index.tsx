import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';

interface NotificationItem {
  id: number;
  type: 'low-stock' | 'offer' | 'reorder' | 'order';
  title: string;
  message: string;
  time: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bgColor: string;
}

const NotificationsScreen: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 1,
      type: 'low-stock',
      title: 'Low Stock Alert',
      message: 'Wireless Headphones - Only 12 units left',
      time: '2 hours ago',
      icon: 'warning',
      color: '#EF4444',
      bgColor: '#FEE2E2',
    },
    {
      id: 2,
      type: 'order',
      title: 'New Order Received',
      message: 'Order #ORD-1234 has been placed',
      time: '3 hours ago',
      icon: 'cart',
      color: '#10B981',
      bgColor: '#D1FAE5',
    },
    {
      id: 3,
      type: 'offer',
      title: 'Special Promotion',
      message: 'Get 20% off on bulk orders of Electronics',
      time: '5 hours ago',
      icon: 'pricetag',
      color: '#F59E0B',
      bgColor: '#FEF3C7',
    },
    {
      id: 4,
      type: 'reorder',
      title: 'Reorder Reminder',
      message: 'Time to restock Wireless Headphones based on sales trend',
      time: '1 day ago',
      icon: 'refresh',
      color: '#7C3AED',
      bgColor: '#F3E8FF',
    },
    {
      id: 5,
      type: 'low-stock',
      title: 'Critical Stock Level',
      message: 'Smart Watch Pro - Only 5 units remaining',
      time: '1 day ago',
      icon: 'warning',
      color: '#EF4444',
      bgColor: '#FEE2E2',
    },
  ]);

  const dismissNotification = (id: number) => {
    setNotifications(notifications.filter(notif => notif.id !== id));
  };

  const NotificationCard: React.FC<{ item: NotificationItem }> = ({ item }) => (
    <View style={styles.notificationCard}>
      <View style={[styles.accentBar, { backgroundColor: item.color }]} />
      
      <View style={[styles.iconContainer, { backgroundColor: item.bgColor }]}>
        <Ionicons name={item.icon} size={24} color={item.color} />
      </View>
      
      <View style={styles.contentContainer}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>{item.title}</Text>
          <TouchableOpacity 
            onPress={() => dismissNotification(item.id)} 
            style={styles.dismissBtn}
          >
            <Ionicons name="close" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </View>
        <Text style={styles.message}>{item.message}</Text>
        <View style={styles.timeRow}>
          <View style={[styles.timeDot, { backgroundColor: item.color }]} />
          <Text style={styles.time}>{item.time}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      <View style={styles.container}>
      
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <View style={styles.titleRow}>
              <Text style={styles.headerTitle}>Notifications</Text>
              <Ionicons name="sparkles" size={18} color="#FCD34D" style={{ marginLeft: 8 }} />
            </View>
            <Text style={styles.headerSubtitle}>
              {notifications.length} unread • Quick Actions
            </Text>
          </View>
          <TouchableOpacity style={styles.bellContainer}>
            <Ionicons name="notifications" size={24} color="#fff" />
            {notifications.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{notifications.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="flash" size={18} color="#7C3AED" />
            <Text style={styles.sectionTitle}>Recent Alerts</Text>
          </View>
          
          {notifications.length > 0 ? (
            <View>
              {notifications.map((item) => (
                <NotificationCard key={item.id} item={item} />
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="checkmark-circle-outline" size={64} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>All Caught Up!</Text>
              <Text style={styles.emptySubtitle}>
                No new notifications at the moment
              </Text>
            </View>
          )}
        </View>
        
        <View style={{ height: 100 }} />
      </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default NotificationsScreen;

