
import React, { useState } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  TextInput,
  StyleSheet,
  StatusBar,
  Modal
} from 'react-native';
import { Calendar, Filter, ChevronDown, Package, MapPin, Clock, DollarSign } from 'lucide-react-native';

const PurchaseHistoryScreen = () => {
  const [selectedProduct, setSelectedProduct] = useState('All Products');
  const [showProductFilter, setShowProductFilter] = useState(false);
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [dateRange, setDateRange] = useState('All Time');

  const products = ['All Products', 'Wireless Headphones', 'Smart Watch Pro', 'Gaming Mouse', 'USB-C Cable'];
  const dateRanges = ['All Time', 'Last 7 Days', 'Last 30 Days', 'Last 3 Months', 'Last Year'];

  const purchaseHistory = [
    {
      id: 1,
      productName: 'Wireless Headphones',
      date: '2025-11-10',
      time: '10:30 AM',
      warehouse: 'Central Warehouse',
      quantity: 50,
      pricePerUnit: 149.99,
      totalPrice: 7499.50,
      category: 'Electronics'
    },
    {
      id: 2,
      productName: 'Wireless Headphones',
      date: '2025-10-25',
      time: '02:15 PM',
      warehouse: 'East Distribution Center',
      quantity: 30,
      pricePerUnit: 145.00,
      totalPrice: 4350.00,
      category: 'Electronics'
    },
    {
      id: 3,
      productName: 'Smart Watch Pro',
      date: '2025-11-08',
      time: '11:45 AM',
      warehouse: 'West Warehouse',
      quantity: 25,
      pricePerUnit: 299.99,
      totalPrice: 7499.75,
      category: 'Electronics'
    },
    {
      id: 4,
      productName: 'Smart Watch Pro',
      date: '2025-10-15',
      time: '09:20 AM',
      warehouse: 'Central Warehouse',
      quantity: 40,
      pricePerUnit: 289.99,
      totalPrice: 11599.60,
      category: 'Electronics'
    },
    {
      id: 5,
      productName: 'Gaming Mouse',
      date: '2025-11-12',
      time: '03:30 PM',
      warehouse: 'North Distribution Hub',
      quantity: 100,
      pricePerUnit: 79.99,
      totalPrice: 7999.00,
      category: 'Electronics'
    },
    {
      id: 6,
      productName: 'Wireless Headphones',
      date: '2025-09-20',
      time: '01:00 PM',
      warehouse: 'South Warehouse',
      quantity: 45,
      pricePerUnit: 149.99,
      totalPrice: 6749.55,
      category: 'Electronics'
    }
  ];

  const filteredHistory = purchaseHistory.filter(item => {
    if (selectedProduct !== 'All Products' && item.productName !== selectedProduct) {
      return false;
    }
    return true;
  });

  // Group by product
  const groupedHistory = filteredHistory.reduce((acc, item) => {
    if (!acc[item.productName]) {
      acc[item.productName] = [];
    }
    acc[item.productName].push(item);
    return acc;
  }, {});

  const FilterModal = ({ visible, onClose, options, selected, onSelect, title }) => (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity 
        style={styles.modalOverlay} 
        activeOpacity={1} 
        onPress={onClose}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{title}</Text>
          {options.map((option, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.modalOption,
                selected === option && styles.modalOptionSelected
              ]}
              onPress={() => {
                onSelect(option);
                onClose();
              }}
            >
              <Text style={[
                styles.modalOptionText,
                selected === option && styles.modalOptionTextSelected
              ]}>
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Purchase History</Text>
          <Text style={styles.headerSubtitle}>
            {filteredHistory.length} transactions • Track your purchases
          </Text>
        </View>
        <TouchableOpacity style={styles.headerIcon}>
          <Package color="#FFF" size={24} />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by product, warehouse..."
          placeholderTextColor="#94A3B8"
        />
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
        <TouchableOpacity 
          style={styles.filterButton}
          onPress={() => setShowProductFilter(true)}
        >
          <Filter color="#7C3AED" size={18} />
          <Text style={styles.filterButtonText}>{selectedProduct}</Text>
          <ChevronDown color="#7C3AED" size={18} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.filterButton}
          onPress={() => setShowDateFilter(true)}
        >
          <Calendar color="#7C3AED" size={18} />
          <Text style={styles.filterButtonText}>{dateRange}</Text>
          <ChevronDown color="#7C3AED" size={18} />
        </TouchableOpacity>
      </View>

      {/* Timeline */}
      <ScrollView style={styles.timeline} showsVerticalScrollIndicator={false}>
        {Object.entries(groupedHistory).map(([productName, purchases]) => (
          <View key={productName} style={styles.productGroup}>
            <View style={styles.productGroupHeader}>
              <View style={styles.productGroupTitleContainer}>
                <View style={styles.productIcon}>
                  <Package color="#7C3AED" size={20} />
                </View>
                <Text style={styles.productGroupTitle}>{productName}</Text>
              </View>
              <View style={styles.productGroupBadge}>
                <Text style={styles.productGroupBadgeText}>
                  {purchases.length} {purchases.length === 1 ? 'purchase' : 'purchases'}
                </Text>
              </View>
            </View>

            {purchases.map((item, index) => (
              <View key={item.id} style={styles.timelineItem}>
                <View style={styles.timelineLine}>
                  <View style={styles.timelineDot} />
                  {index !== purchases.length - 1 && <View style={styles.timelineConnector} />}
                </View>

                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View style={styles.dateContainer}>
                      <Clock color="#64748B" size={16} />
                      <Text style={styles.dateText}>{item.date}</Text>
                      <Text style={styles.timeText}>{item.time}</Text>
                    </View>
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.infoRow}>
                      <MapPin color="#7C3AED" size={18} />
                      <View style={styles.infoContent}>
                        <Text style={styles.infoLabel}>Warehouse</Text>
                        <Text style={styles.infoValue}>{item.warehouse}</Text>
                      </View>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.statsContainer}>
                      <View style={styles.statBox}>
                        <Text style={styles.statLabel}>Quantity</Text>
                        <Text style={styles.statValue}>{item.quantity} units</Text>
                      </View>

                      <View style={styles.statDivider} />

                      <View style={styles.statBox}>
                        <Text style={styles.statLabel}>Unit Price</Text>
                        <Text style={styles.statValue}>${item.pricePerUnit}</Text>
                      </View>
                    </View>

                    <View style={styles.totalContainer}>
                      <DollarSign color="#10B981" size={20} />
                      <View>
                        <Text style={styles.totalLabel}>Total Amount</Text>
                        <Text style={styles.totalValue}>${item.totalPrice.toFixed(2)}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>

      {/* Filter Modals */}
      <FilterModal
        visible={showProductFilter}
        onClose={() => setShowProductFilter(false)}
        options={products}
        selected={selectedProduct}
        onSelect={setSelectedProduct}
        title="Filter by Product"
      />

      <FilterModal
        visible={showDateFilter}
        onClose={() => setShowDateFilter(false)}
        options={dateRanges}
        selected={dateRange}
        onSelect={setDateRange}
        title="Filter by Date Range"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#7C3AED',
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E9D5FF',
    marginTop: 4,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginTop: -20,
    marginBottom: 20,
  },
  searchInput: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 15,
    color: '#1E293B',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#E9D5FF',
  },
  filterButtonText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  timeline: {
    flex: 1,
    paddingHorizontal: 20,
  },
  productGroup: {
    marginBottom: 30,
  },
  productGroupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  productGroupTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  productIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F3E8FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productGroupTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  productGroupBadge: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  productGroupBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7C3AED',
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  timelineLine: {
    alignItems: 'center',
    marginRight: 16,
  },
  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#7C3AED',
    borderWidth: 3,
    borderColor: '#F3E8FF',
  },
  timelineConnector: {
    width: 2,
    flex: 1,
    backgroundColor: '#E9D5FF',
    marginTop: 4,
  },
  card: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  timeText: {
    fontSize: 13,
    color: '#64748B',
  },
  cardBody: {
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 16,
  },
  totalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },
  totalLabel: {
    fontSize: 12,
    color: '#15803D',
    marginBottom: 2,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    width: '80%',
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 16,
  },
  modalOption: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
  },
  modalOptionSelected: {
    backgroundColor: '#F3E8FF',
  },
  modalOptionText: {
    fontSize: 15,
    color: '#64748B',
    fontWeight: '500',
  },
  modalOptionTextSelected: {
    color: '#7C3AED',
    fontWeight: '600',
  },
});

export default PurchaseHistoryScreen;
