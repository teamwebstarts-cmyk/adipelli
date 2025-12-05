import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import {
  Bell,
  User,
  Package,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  Archive,
  TrendingDown,
  Tag,
  ArrowUpRight,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

import {styles} from "./styles"

export default function SellerDashboard() {

  const navigation = useNavigation<NavProp>();

  const inventoryStats = [
    { 
      label: 'Total Products', 
      value: '1,248', 
      trend: '+12.5%',
      icon: Package, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
    { 
      label: 'Out of Stock', 
      value: '23', 
      trend: 'Critical',
      icon: AlertTriangle, 
      color: '#EF4444',
      lightBg: '#FEE2E2',
    },
    { 
      label: 'Low Stock', 
      value: '87', 
      trend: 'Action Needed',
      icon: TrendingDown, 
      color: '#F59E0B',
      lightBg: '#FEF3C7',
    },
    { 
      label: 'Categories', 
      value: '42', 
      trend: 'Active',
      icon: Archive, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
  ];

  const quickActions = [
    { 
      label: 'Manage Inventory', 
      description: 'Update stock levels',
      icon: Package, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
    { 
      label: 'Manage Cart', 
      description: 'View active carts',
      icon: ShoppingCart, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
    { 
      label: 'View Purchases', 
      description: 'Track order history',
      icon: TrendingUp, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      <View style={styles.container}>
        {/* Purple Header with Rounded Bottom */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Dashboard</Text>
            <Text style={styles.headerSubtitle}>My Awesome Store</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.notificationBtn}>
              <Bell size={22} color="#5b1818" strokeWidth={2} />
              <View style={styles.notificationDot} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileBtn} onPress={() => navigation.navigate("AppTabs", { screen: "profile" })}>
              <User size={20} color="#7C3AED" strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Inventory Overview */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Inventory Overview</Text>
            
            <View style={styles.statsGrid}>
              {inventoryStats.map((stat, index) => {
                const IconComponent = stat.icon;
                return (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.statCard}
                    activeOpacity={0.7}
                  >
                    <View style={styles.statTop}>
                      <View style={[styles.iconWrapper, { backgroundColor: stat.lightBg }]}>
                        <IconComponent size={22} color={stat.color} strokeWidth={2} />
                      </View>
                    </View>
                    
                    <Text style={styles.statValue}>{stat.value}</Text>
                    <Text style={styles.statLabel}>{stat.label}</Text>
                    
                    <View style={styles.statFooter}>
                      <Text style={[styles.statTrend, { color: stat.color }]}>
                        {stat.trend}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Critical Alerts */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Critical Alerts</Text>
              <TouchableOpacity>
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.alertCard}>
              <View style={styles.alertLeft}>
                <View style={styles.alertIconWrapper}>
                  <AlertTriangle size={20} color="#EF4444" strokeWidth={2.5} />
                </View>
                <View style={styles.alertContent}>
                  <Text style={styles.alertTitle}>Out of Stock Items</Text>
                  <Text style={styles.alertDescription}>23 products need immediate restock</Text>
                </View>
              </View>
              <ChevronRight size={20} color="#9CA3AF" strokeWidth={2} />
            </View>

            <View style={styles.alertCard}>
              <View style={styles.alertLeft}>
                <View style={[styles.alertIconWrapper, { backgroundColor: '#FEF3C7' }]}>
                  <TrendingDown size={20} color="#F59E0B" strokeWidth={2.5} />
                </View>
                <View style={styles.alertContent}>
                  <Text style={styles.alertTitle}>Low Stock Warning</Text>
                  <Text style={styles.alertDescription}>87 items below threshold level</Text>
                </View>
              </View>
              <ChevronRight size={20} color="#9CA3AF" strokeWidth={2} />
            </View>
          </View>

          {/* Promotional Banner */}
          <View style={styles.section}>
            <TouchableOpacity style={styles.promoBanner} activeOpacity={0.9}>
              <View style={styles.promoContent}>
                <View style={styles.promoBadge}>
                  <Tag size={14} color="#7C3AED" strokeWidth={2.5} />
                  <Text style={styles.promoBadgeText}>SPECIAL OFFER</Text>
                </View>
                
                <Text style={styles.promoTitle}>Bulk Order Discount</Text>
                <Text style={styles.promoDescription}>
                  Save up to 35% on bulk inventory orders. Free shipping on orders above $500.
                </Text>
                
                <View style={styles.promoFooter}>
                  <View style={styles.promoDiscount}>
                    <Text style={styles.promoDiscountText}>35% OFF</Text>
                  </View>
                  <View style={styles.promoButton}>
                    <Text style={styles.promoButtonText}>Learn More</Text>
                    <ArrowUpRight size={16} color="#7C3AED" strokeWidth={2.5} />
                  </View>
                </View>
              </View>
              
              <View style={styles.promoDecoration}>
                <View style={styles.promoCircle1} />
                <View style={styles.promoCircle2} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Quick Actions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            
            <View style={styles.actionsContainer}>
              {quickActions.map((action, index) => {
                const IconComponent = action.icon;
                return (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.actionCard}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.actionIcon, { backgroundColor: action.lightBg }]}>
                      <IconComponent size={24} color={action.color} strokeWidth={2} />
                    </View>
                    <View style={styles.actionContent}>
                      <Text style={styles.actionLabel}>{action.label}</Text>
                      <Text style={styles.actionDescription}>{action.description}</Text>
                    </View>
                    <ChevronRight size={20} color="#D1D5DB" strokeWidth={2} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={{ height: 20 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}