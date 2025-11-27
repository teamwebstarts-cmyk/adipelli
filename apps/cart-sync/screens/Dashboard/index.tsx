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

export default function SellerDashboard() {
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
              <Bell size={22} color="#FFFFFF" strokeWidth={2} />
              <View style={styles.notificationDot} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileBtn}>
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#7C3AED',
    paddingBottom:80
  },
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    paddingTop: 50,
    paddingBottom: 30,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#7C3AED',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E9D5FF',
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notificationBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7C3AED',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 8,
  },
  statFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statTrend: {
    fontSize: 12,
    fontWeight: '600',
  },
  alertCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  alertLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  alertIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  alertDescription: {
    fontSize: 13,
    color: '#6B7280',
  },
  promoBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  promoContent: {
    padding: 20,
    zIndex: 1,
  },
  promoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
    marginBottom: 12,
  },
  promoBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
    letterSpacing: 0.5,
  },
  promoTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  promoDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  promoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  promoDiscount: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  promoDiscountText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#D97706',
  },
  promoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  promoButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#7C3AED',
  },
  promoDecoration: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 100,
    zIndex: 0,
  },
  promoCircle1: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F3E8FF',
    top: -30,
    right: -40,
    opacity: 0.6,
  },
  promoCircle2: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E9D5FF',
    bottom: -20,
    right: 20,
    opacity: 0.5,
  },
  actionsContainer: {
    gap: 12,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionContent: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  actionDescription: {
    fontSize: 13,
    color: '#6B7280',
  },
});