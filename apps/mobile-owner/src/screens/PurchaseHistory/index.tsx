import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  StatusBar,
  Modal,
} from 'react-native';
import { Calendar, Filter, ChevronDown, Package, MapPin, Clock, DollarSign } from 'lucide-react-native';
import { styles } from './styles';

interface Purchase {
  id: number;
  productName: string;
  date: string;
  time: string;
  warehouse: string;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
  category: string;
}

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  options: string[];
  selected: string;
  onSelect: (option: string) => void;
  title: string;
}

const FilterModal: React.FC<FilterModalProps> = ({ visible, onClose, options, selected, onSelect, title }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
      <View style={styles.modalContent}>
        <Text style={styles.modalTitle}>{title}</Text>
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.modalOption, selected === option && styles.modalOptionSelected]}
            onPress={() => {
              onSelect(option);
              onClose();
            }}
          >
            <Text style={[styles.modalOptionText, selected === option && styles.modalOptionTextSelected]}>
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </TouchableOpacity>
  </Modal>
);

const PurchaseHistoryScreen: React.FC = () => {
  const [selectedProduct, setSelectedProduct] = useState('All Products');
  const [showProductFilter, setShowProductFilter] = useState(false);
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [dateRange, setDateRange] = useState('All Time');

  const products = ['All Products', 'Wireless Headphones', 'Smart Watch Pro', 'Gaming Mouse', 'USB-C Cable'];
  const dateRanges = ['All Time', 'Last 7 Days', 'Last 30 Days', 'Last 3 Months', 'Last Year'];

  const purchaseHistory: Purchase[] = [
    {
      id: 1,
      productName: 'Wireless Headphones',
      date: '2025-11-10',
      time: '10:30 AM',
      warehouse: 'Central Warehouse',
      quantity: 50,
      pricePerUnit: 149.99,
      totalPrice: 7499.5,
      category: 'Electronics',
    },
    {
      id: 2,
      productName: 'Wireless Headphones',
      date: '2025-10-25',
      time: '02:15 PM',
      warehouse: 'East Distribution Center',
      quantity: 30,
      pricePerUnit: 145.0,
      totalPrice: 4350.0,
      category: 'Electronics',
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
      category: 'Electronics',
    },
    {
      id: 4,
      productName: 'Smart Watch Pro',
      date: '2025-10-15',
      time: '09:20 AM',
      warehouse: 'Central Warehouse',
      quantity: 40,
      pricePerUnit: 289.99,
      totalPrice: 11599.6,
      category: 'Electronics',
    },
    {
      id: 5,
      productName: 'Gaming Mouse',
      date: '2025-11-12',
      time: '03:30 PM',
      warehouse: 'North Distribution Hub',
      quantity: 100,
      pricePerUnit: 79.99,
      totalPrice: 7999.0,
      category: 'Electronics',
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
      category: 'Electronics',
    },
  ];

  const filteredHistory = purchaseHistory.filter(item => {
    if (selectedProduct !== 'All Products' && item.productName !== selectedProduct) {
      return false;
    }
    return true;
  });

  const groupedHistory = filteredHistory.reduce<Record<string, Purchase[]>>((acc, item) => {
    if (!acc[item.productName]) {
      acc[item.productName] = [];
    }
    acc[item.productName].push(item);
    return acc;
  }, {});

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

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

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by product, warehouse..."
          placeholderTextColor="#94A3B8"
        />
      </View>

      <View style={styles.filtersContainer}>
        <TouchableOpacity style={styles.filterButton} onPress={() => setShowProductFilter(true)}>
          <Filter color="#7C3AED" size={18} />
          <Text style={styles.filterButtonText}>{selectedProduct}</Text>
          <ChevronDown color="#7C3AED" size={18} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.filterButton} onPress={() => setShowDateFilter(true)}>
          <Calendar color="#7C3AED" size={18} />
          <Text style={styles.filterButtonText}>{dateRange}</Text>
          <ChevronDown color="#7C3AED" size={18} />
        </TouchableOpacity>
      </View>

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

export default PurchaseHistoryScreen;


