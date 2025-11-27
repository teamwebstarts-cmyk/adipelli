
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Image,
  Linking,
  TextInput,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default StationProfile = () => {
  const [mapVisible, setMapVisible] = useState(false);
  const [reviewsVisible, setReviewsVisible] = useState(false);
  const [selectedTab, setSelectedTab] = useState('available');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const stationData = {
    name: 'Shell Gas Station',
    address: '123 Main Street, Bhopal, MP',
    rating: 4.8,
    reviews: 234,
    distance: '0.5 mi',
    eta: '5 min',
    image: 'https://images.unsplash.com/photo-1579532537598-459ecdaf39cc?w=800',
    coordinates: { lat: 23.2599, lng: 77.4126 },
  };

  const categories = [
    { id: 'all', name: 'All', icon: 'apps' },
    { id: 'drinks', name: 'Drinks', icon: 'wine' },
    { id: 'snacks', name: 'Snacks', icon: 'fast-food' },
    { id: 'vape', name: 'Vape', icon: 'cloud' },
    { id: 'cigar', name: 'Cigar', icon: 'leaf' },
  ];

  const allItems = {
    available: [
      { id: 1, name: 'Red Bull', price: '₹120', stock: 25, category: 'drinks', icon: '🥫' },
      { id: 2, name: 'Marlboro', price: '₹350', stock: 15, category: 'cigar', icon: '🚬' },
      { id: 3, name: 'Doritos', price: '₹60', stock: 30, category: 'snacks', icon: '🍿' },
      { id: 4, name: 'Coca Cola', price: '₹40', stock: 50, category: 'drinks', icon: '🥤' },
      { id: 5, name: 'Lays Chips', price: '₹20', stock: 45, category: 'snacks', icon: '🥔' },
      { id: 10, name: 'Sprite', price: '₹40', stock: 35, category: 'drinks', icon: '🥤' },
      { id: 11, name: 'KitKat', price: '₹30', stock: 28, category: 'snacks', icon: '🍫' },
    ],
    lowStock: [
      { id: 6, name: 'Monster Energy', price: '₹150', stock: 3, category: 'drinks', icon: '⚡' },
      { id: 7, name: 'Pringles', price: '₹120', stock: 2, category: 'snacks', icon: '🥫' },
    ],
    unavailable: [
      { id: 8, name: 'Pepsi 2L', price: '₹80', stock: 0, category: 'drinks', icon: '🥤' },
      { id: 9, name: 'Kurkure', price: '₹25', stock: 0, category: 'snacks', icon: '🌶️' },
    ],
  };

  const reviews = [
    { id: 1, name: 'Rahul Sharma', rating: 5, comment: 'Great service and clean station! Staff is very friendly and helpful.', date: '2 days ago', avatar: '👨' },
    { id: 2, name: 'Priya Patel', rating: 4, comment: 'Good variety of products. Quick service and convenient location.', date: '1 week ago', avatar: '👩' },
    { id: 3, name: 'Amit Kumar', rating: 5, comment: 'Quick and friendly staff. Always well stocked with everything I need.', date: '2 weeks ago', avatar: '👨' },
    { id: 4, name: 'Sneha Reddy', rating: 4, comment: 'Nice location, easy to find. Clean and organized store.', date: '3 weeks ago', avatar: '👩' },
    { id: 5, name: 'Vijay Singh', rating: 5, comment: 'Excellent service! Best gas station in the area.', date: '1 month ago', avatar: '👨' },
    { id: 6, name: 'Neha Gupta', rating: 4, comment: 'Good prices and friendly atmosphere.', date: '1 month ago', avatar: '👩' },
  ];

  const openGoogleMaps = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${stationData.coordinates.lat},${stationData.coordinates.lng}`;
    Linking.openURL(url);
  };

  const getStockColor = (stock) => {
    if (stock === 0) return '#FF4444';
    if (stock < 5) return '#FFA726';
    return '#4CAF50';
  };

  const getStockStatus = (stock) => {
    if (stock === 0) return 'Out of Stock';
    if (stock < 5) return `Only ${stock} left`;
    return 'In Stock';
  };

  const filteredItems = allItems[selectedTab].filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const renderStars = (rating) => {
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Ionicons
            key={star}
            name={star <= rating ? 'star' : 'star-outline'}
            size={16}
            color="#FFB800"
          />
        ))}
      </View>
    );
  };

  const renderItem = ({ item }) => (
    <View style={styles.itemCard}>
      <View style={styles.itemIconContainer}>
        <Text style={styles.itemIcon}>{item.icon}</Text>
      </View>
      <View style={styles.itemDetails}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemPrice}>{item.price}</Text>
      </View>
      <View style={[styles.stockBadge, { backgroundColor: getStockColor(item.stock) + '20' }]}>
        <View style={[styles.stockDot, { backgroundColor: getStockColor(item.stock) }]} />
        <Text style={[styles.stockText, { color: getStockColor(item.stock) }]}>
          {getStockStatus(item.stock)}
        </Text>
      </View>
    </View>
  );

  const renderReview = ({ item }) => (
    <View style={styles.reviewModalCard}>
      <View style={styles.reviewHeader}>
        <View style={styles.reviewerInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarEmoji}>{item.avatar}</Text>
          </View>
          <View style={styles.reviewerDetails}>
            <Text style={styles.reviewerName}>{item.name}</Text>
            <Text style={styles.reviewDate}>{item.date}</Text>
          </View>
        </View>
        {renderStars(item.rating)}
      </View>
      <Text style={styles.reviewComment}>{item.comment}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Curved Header with Image */}
        <View style={styles.headerContainer}>
          <Image source={{ uri: stationData.image }} style={styles.headerImage} />
          <LinearGradient
            colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)']}
            style={styles.headerGradient}
          />
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="heart" size={24} color="#FF4D67" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
        {/* Station Info Card */}
        <View style={styles.stationCard}>
          <View style={styles.stationHeader}>
            <View style={styles.stationTitleRow}>
              <Text style={styles.stationName}>{stationData.name}</Text>
              <View style={styles.openBadge}>
                <View style={styles.openDot} />
                <Text style={styles.openText}>Open</Text>
              </View>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="star" size={18} color="#FFB800" />
              <Text style={styles.statText}>{stationData.rating}</Text>
              <Text style={styles.statSubtext}>({stationData.reviews})</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="location" size={18} color="#8B5CF6" />
              <Text style={styles.statText}>{stationData.distance}</Text>
              <Text style={styles.statSubtext}>away</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="time-outline" size={18} color="#4CAF50" />
              <Text style={styles.statText}>{stationData.eta}</Text>
              <Text style={styles.statSubtext}>drive</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.addressRow} onPress={() => setMapVisible(true)}>
            <Ionicons name="location-outline" size={20} color="#8B5CF6" />
            <Text style={styles.addressText}>{stationData.address}</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.directionButton} onPress={openGoogleMaps}>
              <LinearGradient colors={['#8B5CF6', '#7C3AED']} style={styles.gradientButton}>
                <Ionicons name="navigate" size={20} color="#fff" />
                <Text style={styles.directionText}>Directions</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity style={styles.reviewsButton} onPress={() => setReviewsVisible(true)}>
              <View style={styles.reviewsButtonContent}>
                <Ionicons name="star" size={20} color="#8B5CF6" />
                <Text style={styles.reviewsButtonText}>Reviews</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Items Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Items Available</Text>
            <Text style={styles.itemCount}>{filteredItems.length} items</Text>
          </View>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#999" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products..."
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#999" />
              </TouchableOpacity>
            )}
          </View>

          {/* Category Filter */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryChip, selectedCategory === cat.id && styles.categoryChipActive]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Ionicons
                  name={cat.icon}
                  size={16}
                  color={selectedCategory === cat.id ? '#fff' : '#8B5CF6'}
                />
                <Text style={[styles.categoryText, selectedCategory === cat.id && styles.categoryTextActive]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Stock Tabs */}
          <View style={styles.tabContainer}>
            {[
              { key: 'available', label: 'Available', count: allItems.available.length },
              { key: 'lowStock', label: 'Low Stock', count: allItems.lowStock.length },
              { key: 'unavailable', label: 'Unavailable', count: allItems.unavailable.length },
            ].map((tab) => (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tab, selectedTab === tab.key && styles.activeTab]}
                onPress={() => setSelectedTab(tab.key)}
              >
                <Text style={[styles.tabText, selectedTab === tab.key && styles.activeTabText]}>
                  {tab.label}
                </Text>
                <View style={[styles.countBadge, selectedTab === tab.key && styles.countBadgeActive]}>
                  <Text style={[styles.countText, selectedTab === tab.key && styles.countTextActive]}>
                    {tab.count}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Items List */}
          <FlatList
            data={filteredItems}
            renderItem={renderItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
            contentContainerStyle={styles.itemsList}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="cube-outline" size={48} color="#ccc" />
                <Text style={styles.emptyText}>No items found</Text>
              </View>
            }
          />
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Map Preview Modal */}
      <Modal
        visible={mapVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setMapVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={styles.modalBackdrop} 
            activeOpacity={1} 
            onPress={() => setMapVisible(false)}
          />
          <View style={styles.mapModal}>
            <View style={styles.modalHandle} />
            <View style={styles.mapHeader}>
              <Text style={styles.mapTitle}>Location</Text>
              <TouchableOpacity onPress={() => setMapVisible(false)}>
                <Ionicons name="close-circle" size={28} color="#999" />
              </TouchableOpacity>
            </View>
            <View style={styles.mapPlaceholder}>
              <Ionicons name="location" size={60} color="#8B5CF6" />
              <Text style={styles.mapPlaceholderText}>{stationData.name}</Text>
              <Text style={styles.mapAddress}>{stationData.address}</Text>
            </View>
            <TouchableOpacity style={styles.openMapsButton} onPress={() => { setMapVisible(false); openGoogleMaps(); }}>
              <LinearGradient colors={['#8B5CF6', '#7C3AED']} style={styles.gradientButton}>
                <Ionicons name="navigate" size={20} color="#fff" />
                <Text style={styles.openMapsText}>Open in Google Maps</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Reviews Modal */}
      <Modal
        visible={reviewsVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setReviewsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={styles.modalBackdrop} 
            activeOpacity={1} 
            onPress={() => setReviewsVisible(false)}
          />
          <View style={styles.reviewsModal}>
            <View style={styles.modalHandle} />
            <View style={styles.reviewsModalHeader}>
              <View>
                <Text style={styles.reviewsModalTitle}>Customer Reviews</Text>
                <View style={styles.reviewsRatingRow}>
                  <Text style={styles.largeRating}>{stationData.rating}</Text>
                  <View style={styles.ratingDetails}>
                    {renderStars(Math.floor(stationData.rating))}
                    <Text style={styles.reviewsCount}>{stationData.reviews} reviews</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity onPress={() => setReviewsVisible(false)}>
                <Ionicons name="close-circle" size={28} color="#999" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={reviews}
              renderItem={renderReview}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.reviewsModalList}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  headerContainer: {
    height: 280,
    position: 'relative',
  },
  headerImage: {
    width: '100%',
    height: '100%',
  },
  headerGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  headerContent: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    backdropFilter: 'blur(10px)',
  },
  stationCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: -30,
    padding: 20,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  stationHeader: {
    marginBottom: 16,
  },
  stationTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stationName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  openBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  openDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
  },
  openText: {
    color: '#4CAF50',
    fontSize: 13,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F0F0F0',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    justifyContent: 'center',
  },
  statText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  statSubtext: {
    fontSize: 12,
    color: '#999',
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E0E0E0',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  addressText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  directionButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  reviewsButton: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#8B5CF6',
    overflow: 'hidden',
  },
  reviewsButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  reviewsButtonText: {
    color: '#8B5CF6',
    fontSize: 16,
    fontWeight: '700',
  },
  gradientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  directionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  section: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 20,
    borderRadius: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  itemCount: {
    fontSize: 14,
    color: '#999',
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#1A1A1A',
  },
  categoryScroll: {
    marginBottom: 16,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F5F3FF',
    marginRight: 10,
  },
  categoryChipActive: {
    backgroundColor: '#8B5CF6',
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  categoryTextActive: {
    color: '#fff',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F8F8F8',
    borderRadius: 16,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  activeTab: {
    backgroundColor: '#8B5CF6',
  },
  tabText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '700',
  },
  activeTabText: {
    color: '#fff',
  },
  countBadge: {
    backgroundColor: '#E0E0E0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 24,
    alignItems: 'center',
  },
  countBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#666',
  },
  countTextActive: {
    color: '#fff',
  },
  itemsList: {
    gap: 12,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: 16,
    padding: 12,
    gap: 12,
  },
  itemIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIcon: {
    fontSize: 32,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 15,
    color: '#8B5CF6',
    fontWeight: '700',
  },
  stockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stockText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 15,
    color: '#999',
  },
  bottomSpacer: {
    height: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  mapModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingTop: 12,
    maxHeight: '80%',
  },
  reviewsModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingTop: 12,
    maxHeight: '85%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  mapTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  mapPlaceholder: {
    height: 280,
    backgroundColor: '#F5F3FF',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  mapPlaceholderText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#8B5CF6',
    marginTop: 16,
  },
  mapAddress: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  openMapsButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  openMapsText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  reviewsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  reviewsModalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  reviewsRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  largeRating: {
    fontSize: 48,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  ratingDetails: {
    justifyContent: 'center',
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewsCount: {
    fontSize: 13,
    color: '#999',
    marginTop: 4,
  },
  reviewsModalList: {
    paddingBottom: 20,
  },
  reviewModalCard: {
    padding: 16,
    backgroundColor: '#FAFAFA',
    borderRadius: 16,
    marginBottom: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  reviewerInfo: {
    flexDirection: 'row',
    gap: 10,
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 24,
  },
  reviewerDetails: {
    flex: 1,
  },
  reviewerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  reviewDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  reviewComment: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});
