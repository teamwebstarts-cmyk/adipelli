// customer home screen implementation with product search

import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  ScrollView, 
  TouchableOpacity, 
  StyleSheet,
  StatusBar,
  Dimensions,
  ActivityIndicator
} from 'react-native';
import { Search, Cigarette, Wine, Coffee, Package, MapPin, Clock, Star, Zap, TrendingUp, Heart, User, Bell, Navigation, Info } from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function CustomerHomeScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState('Bhopal');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSearchType, setSelectedSearchType] = useState(null); // 'product' or 'station'
  const [isLoading, setIsLoading] = useState(false);
  const [locationSearchQuery, setLocationSearchQuery] = useState('');

  const categories = [
    { id: 1, name: 'Vape', icon: Cigarette, gradient: ['#A78BFA', '#7C3AED'] },
    { id: 2, name: 'Cigar', icon: Coffee, gradient: ['#FB7185', '#E11D48'] },
    { id: 3, name: 'Drinks', icon: Wine, gradient: ['#38BDF8', '#0284C7'] },
    { id: 4, name: 'Snacks', icon: Package, gradient: ['#FBBF24', '#F59E0B'] },
  ];

  const nearbyLocations = [
    { id: 1, name: 'Bhopal', state: 'Madhya Pradesh', distance: 'Current' },
    { id: 2, name: 'New Market', state: 'Bhopal', distance: '2.3 km' },
    { id: 3, name: 'MP Nagar', state: 'Bhopal', distance: '5.1 km' },
    { id: 4, name: 'Arera Colony', state: 'Bhopal', distance: '7.8 km' },
    { id: 5, name: 'Indore', state: 'Madhya Pradesh', distance: '195 km' },
  ];

  const nearbyStations = [
    {
      id: 1,
      name: 'Shell Gas Station',
      distance: '0.5 mi',
      rating: 4.8,
      reviews: 234,
      popular: ['Red Bull', 'Marlboro', 'Doritos'],
      openNow: true,
      time: '5 min',
      discount: '20% OFF',
      color: '#EC4899'
    },
    {
      id: 2,
      name: 'BP Express',
      distance: '1.2 mi',
      rating: 4.6,
      reviews: 189,
      popular: ['Monster', 'Juul Pods', 'Snickers'],
      openNow: true,
      time: '8 min',
      discount: 'FREE Delivery',
      color: '#8B5CF6'
    },
    {
      id: 3,
      name: 'Chevron Mart',
      distance: '1.8 mi',
      rating: 4.7,
      reviews: 312,
      popular: ['Coca-Cola', 'Pringles', 'Camel'],
      openNow: false,
      time: '12 min',
      discount: null,
      color: '#06B6D4'
    },
  ];

  const allProducts = [
    {
      id: 1,
      name: 'Red Bull Energy Drink',
      category: 'Drinks',
      price: '₹120',
      image: '🥤',
      availability: [
        { stationId: 1, stationName: 'Shell Gas Station', distance: '0.5 mi', inStock: true, quantity: 24, price: '₹120' },
        { stationId: 2, stationName: 'BP Express', distance: '1.2 mi', inStock: true, quantity: 12, price: '₹115' },
      ]
    },
    {
      id: 2,
      name: 'Marlboro Red',
      category: 'Cigar',
      price: '₹350',
      image: '🚬',
      availability: [
        { stationId: 1, stationName: 'Shell Gas Station', distance: '0.5 mi', inStock: true, quantity: 48, price: '₹350' },
        { stationId: 3, stationName: 'Chevron Mart', distance: '1.8 mi', inStock: false, quantity: 0, price: '₹345' },
      ]
    },
    {
      id: 3,
      name: 'Doritos Nacho Cheese',
      category: 'Snacks',
      price: '₹40',
      image: '🌮',
      availability: [
        { stationId: 1, stationName: 'Shell Gas Station', distance: '0.5 mi', inStock: true, quantity: 36, price: '₹40' },
        { stationId: 2, stationName: 'BP Express', distance: '1.2 mi', inStock: true, quantity: 28, price: '₹38' },
        { stationId: 3, stationName: 'Chevron Mart', distance: '1.8 mi', inStock: true, quantity: 15, price: '₹42' },
      ]
    },
    {
      id: 4,
      name: 'Juul Mint Pods',
      category: 'Vape',
      price: '₹899',
      image: '💨',
      availability: [
        { stationId: 2, stationName: 'BP Express', distance: '1.2 mi', inStock: true, quantity: 8, price: '₹899' },
      ]
    },
    {
      id: 5,
      name: 'Monster Energy',
      category: 'Drinks',
      price: '₹150',
      image: '⚡',
      availability: [
        { stationId: 2, stationName: 'BP Express', distance: '1.2 mi', inStock: true, quantity: 18, price: '₹150' },
        { stationId: 3, stationName: 'Chevron Mart', distance: '1.8 mi', inStock: true, quantity: 22, price: '₹145' },
      ]
    },
    {
      id: 6,
      name: 'Coca-Cola 500ml',
      category: 'Drinks',
      price: '₹40',
      image: '🥤',
      availability: [
        { stationId: 1, stationName: 'Shell Gas Station', distance: '0.5 mi', inStock: true, quantity: 50, price: '₹40' },
        { stationId: 2, stationName: 'BP Express', distance: '1.2 mi', inStock: true, quantity: 45, price: '₹40' },
        { stationId: 3, stationName: 'Chevron Mart', distance: '1.8 mi', inStock: true, quantity: 38, price: '₹42' },
      ]
    },
    {
      id: 7,
      name: 'Pringles Original',
      category: 'Snacks',
      price: '₹99',
      image: '🥔',
      availability: [
        { stationId: 2, stationName: 'BP Express', distance: '1.2 mi', inStock: true, quantity: 20, price: '₹99' },
        { stationId: 3, stationName: 'Chevron Mart', distance: '1.8 mi', inStock: true, quantity: 16, price: '₹95' },
      ]
    },
    {
      id: 8,
      name: 'Camel Blue',
      category: 'Cigar',
      price: '₹320',
      image: '🚬',
      availability: [
        { stationId: 1, stationName: 'Shell Gas Station', distance: '0.5 mi', inStock: true, quantity: 32, price: '₹320' },
        { stationId: 3, stationName: 'Chevron Mart', distance: '1.8 mi', inStock: true, quantity: 28, price: '₹315' },
      ]
    },
  ];

  // Get search suggestions (both products and stations)
  const getSearchSuggestions = () => {
    if (!searchQuery.trim()) return { products: [], stations: [] };
    
    const query = searchQuery.toLowerCase();
    
    const productMatches = allProducts.filter(product => 
      product.name.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query)
    );
    
    const stationMatches = nearbyStations.filter(station =>
      station.name.toLowerCase().includes(query)
    );
    
    return { products: productMatches, stations: stationMatches };
  };

  const suggestions = getSearchSuggestions();
  const hasAnySuggestions = suggestions.products.length > 0 || suggestions.stations.length > 0;

  // Filter products or stations based on selected type
  const filteredProducts = selectedSearchType === 'product' && searchQuery.trim() 
    ? allProducts.filter(product => 
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const filteredStations = selectedSearchType === 'station' && searchQuery.trim()
    ? nearbyStations.filter(station =>
        station.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  // Filter locations based on search
  const filteredLocations = locationSearchQuery.trim()
    ? nearbyLocations.filter(location =>
        location.name.toLowerCase().includes(locationSearchQuery.toLowerCase()) ||
        location.state.toLowerCase().includes(locationSearchQuery.toLowerCase())
      )
    : nearbyLocations;

  const handleSearch = (productName) => {
    setIsLoading(true);
    setTimeout(() => {
      setSearchQuery(productName);
      setShowSuggestions(false);
      setShowSearchResults(true);
      setSelectedSearchType('product');
      setIsLoading(false);
    }, 800);
  };

  const CategoryCard = ({ item }) => {
    const Icon = item.icon;
    const isSelected = selectedCategory === item.id;
    
    return (
      <TouchableOpacity 
        style={styles.categoryCard}
        onPress={() => setSelectedCategory(isSelected ? null : item.id)}
        activeOpacity={0.8}
      >
        <View style={[styles.categoryGradient, { backgroundColor: item.gradient[0] }]}>
          <View style={styles.categoryShine} />
          <Icon color="#FFFFFF" size={36} strokeWidth={2.5} />
        </View>
        <Text style={styles.categoryName}>{item.name}</Text>
        {isSelected && (
          <View style={[styles.selectedDot, { backgroundColor: item.gradient[0] }]} />
        )}
      </TouchableOpacity>
    );
  };

  const ProductStationCard = ({ product, station }) => {
    const stationDetails = nearbyStations.find(s => s.id === station.stationId);
    
    return (
      <TouchableOpacity 
        style={styles.productStationCard}
        activeOpacity={0.95}
      >
        <View style={styles.productStationHeader}>
          <View style={styles.productStationLeft}>
            <View style={styles.productImageContainer}>
              <Text style={styles.productEmoji}>{product.image}</Text>
            </View>
            
            <View style={styles.productStationInfo}>
              <Text style={styles.productName}>{product.name}</Text>
              <Text style={styles.productCategory}>{product.category}</Text>
            </View>
          </View>
        </View>

        <View style={styles.stationDetailsSection}>
          <View style={styles.stationHeaderRow}>
            <View style={[styles.stationColorDot, { backgroundColor: stationDetails?.color || '#8B5CF6' }]} />
            <Text style={styles.stationNameText}>{station.stationName}</Text>
          </View>

          <View style={styles.productStationMetrics}>
            <View style={styles.metricItem}>
              <MapPin color="#8B5CF6" size={14} strokeWidth={2.5} />
              <Text style={styles.metricItemText}>{station.distance}</Text>
            </View>

            {stationDetails && (
              <>
                <View style={styles.metricDivider} />
                <View style={styles.metricItem}>
                  <Clock color="#06B6D4" size={14} strokeWidth={2.5} />
                  <Text style={styles.metricItemText}>{stationDetails.time}</Text>
                </View>

                <View style={styles.metricDivider} />
                <View style={styles.metricItem}>
                  <Star color="#FBBF24" size={14} strokeWidth={2.5} fill="#FBBF24" />
                  <Text style={styles.metricItemText}>{stationDetails.rating}</Text>
                </View>
              </>
            )}
          </View>

          <View style={styles.productStationFooter}>
            <View style={styles.priceStockSection}>
              <Text style={styles.stationPrice}>{station.price}</Text>
              <View style={styles.stockBadge}>
                <View style={[styles.stockDot, { backgroundColor: station.inStock ? '#10B981' : '#EF4444' }]} />
                <Text style={[styles.stockText, { color: station.inStock ? '#10B981' : '#EF4444' }]}>
                  {station.inStock ? `${station.quantity} in stock` : 'Out of Stock'}
                </Text>
              </View>
            </View>

            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.detailsButton}>
                <Info color="#8B5CF6" size={18} strokeWidth={2.5} />
                <Text style={styles.detailsButtonText}>Details</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.directionButton}>
                <Navigation color="#FFFFFF" size={18} strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const StationCard = ({ station, isSearchResult }) => (
    <TouchableOpacity 
      style={[styles.stationCard, isSearchResult && styles.searchResultStationCard]}
      activeOpacity={0.95}
    >
      <View style={[styles.stationGlassTop, { backgroundColor: station.color }]}>
        <View style={styles.glassPattern}>
          <View style={[styles.glassCircle, { top: -20, left: -20 }]} />
          <View style={[styles.glassCircle, { bottom: -30, right: -30 }]} />
        </View>
        
        <View style={styles.badgesRow}>
          {station.openNow ? (
            <View style={styles.statusBadge}>
              <Zap color="#10B981" size={14} strokeWidth={2.5} fill="#10B981" />
              <Text style={styles.statusText}>Open Now</Text>
            </View>
          ) : (
            <View style={[styles.statusBadge, styles.closedBadge]}>
              <Clock color="#EF4444" size={14} strokeWidth={2.5} />
              <Text style={[styles.statusText, styles.closedText]}>Closed</Text>
            </View>
          )}
          
          {station.discount && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>{station.discount}</Text>
            </View>
          )}
        </View>

        <View style={styles.stationIconContainer}>
          <MapPin color="#FFFFFF" size={28} strokeWidth={2.5} />
        </View>
      </View>

      <View style={styles.stationInfo}>
        <View style={styles.stationHeader}>
          <Text style={styles.stationName}>{station.name}</Text>
          <TouchableOpacity style={styles.favoriteButton}>
            <Heart color="#EC4899" size={20} strokeWidth={2} fill="#EC4899" />
          </TouchableOpacity>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metric}>
            <View style={styles.metricIcon}>
              <Star color="#FBBF24" size={14} strokeWidth={2.5} fill="#FBBF24" />
            </View>
            <Text style={styles.metricText}>{station.rating}</Text>
            <Text style={styles.metricSubtext}>({station.reviews})</Text>
          </View>
          
          <View style={styles.metricDivider} />
          
          <View style={styles.metric}>
            <View style={styles.metricIcon}>
              <MapPin color="#8B5CF6" size={14} strokeWidth={2.5} />
            </View>
            <Text style={styles.metricText}>{station.distance}</Text>
          </View>
          
          <View style={styles.metricDivider} />
          
          <View style={styles.metric}>
            <View style={styles.metricIcon}>
              <Clock color="#06B6D4" size={14} strokeWidth={2.5} />
            </View>
            <Text style={styles.metricText}>{station.time}</Text>
          </View>
        </View>

        <View style={styles.popularContainer}>
          <View style={styles.popularHeader}>
            <TrendingUp color="#F59E0B" size={16} strokeWidth={2.5} />
            <Text style={styles.popularTitle}>Trending Items</Text>
          </View>
          <View style={styles.popularTags}>
            {station.popular.map((item, index) => (
              <View key={index} style={styles.popularChip}>
                <Text style={styles.popularChipText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const EmptyState = ({ icon: Icon, title, subtitle }) => (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyStateIconContainer}>
        <Icon color="#CBD5E1" size={64} strokeWidth={1.5} />
      </View>
      <Text style={styles.emptyStateTitle}>{title}</Text>
      <Text style={styles.emptyStateSubtitle}>{subtitle}</Text>
    </View>
  );

  const LoadingState = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#8B5CF6" />
      <Text style={styles.loadingText}>Searching...</Text>
    </View>
  );

  const LocationModal = () => (
    <View style={styles.modalOverlay}>
      <TouchableOpacity 
        style={styles.modalBackdrop}
        activeOpacity={1}
        onPress={() => setShowLocationModal(false)}
      />
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Select Location</Text>
          <TouchableOpacity onPress={() => setShowLocationModal(false)}>
            <Text style={styles.modalClose}>✕</Text>
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity 
          style={styles.currentLocationButton}
          onPress={() => {
            setSelectedLocation('Current Location');
            setShowLocationModal(false);
          }}
        >
          <View style={styles.currentLocationIcon}>
            <MapPin color="#FFFFFF" size={20} strokeWidth={2.5} fill="#8B5CF6" />
          </View>
          <View style={styles.currentLocationInfo}>
            <Text style={styles.currentLocationTitle}>Use Current Location</Text>
            <Text style={styles.currentLocationSubtitle}>Auto-detect your location</Text>
          </View>
          <Zap color="#8B5CF6" size={20} strokeWidth={2.5} />
        </TouchableOpacity>

        <View style={styles.modalDivider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR SELECT</Text>
          <View style={styles.dividerLine} />
        </View>
        
        <View style={styles.modalSearch}>
          <Search color="#8B5CF6" size={18} strokeWidth={2.5} />
          <TextInput
            style={styles.modalSearchInput}
            placeholder="Search location..."
            placeholderTextColor="#94A3B8"
            value={locationSearchQuery}
            onChangeText={setLocationSearchQuery}
          />
        </View>

        <ScrollView 
          style={styles.locationList}
          showsVerticalScrollIndicator={true}
          nestedScrollEnabled={true}
        >
          {filteredLocations.length > 0 ? (
            filteredLocations.map((location) => (
              <TouchableOpacity
                key={location.id}
                style={styles.locationItem}
                onPress={() => {
                  setSelectedLocation(location.name);
                  setShowLocationModal(false);
                  setLocationSearchQuery('');
                }}
              >
                <View style={styles.locationIcon}>
                  <MapPin color="#8B5CF6" size={20} strokeWidth={2.5} />
                </View>
                <View style={styles.locationDetails}>
                  <Text style={styles.locationName}>{location.name}</Text>
                  <Text style={styles.locationState}>{location.state}</Text>
                </View>
                <Text style={styles.locationDistance}>{location.distance}</Text>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyLocationState}>
              <MapPin color="#CBD5E1" size={48} strokeWidth={1.5} />
              <Text style={styles.emptyLocationText}>No locations found</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* Header with Profile */}
      <View style={styles.headerGradient}>
        <View style={styles.headerPattern}>
          <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
        </View>
        
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <Text style={styles.welcomeText}>Hello! 👋</Text>
            <Text style={styles.subHeaderText}>Find what you need</Text>
          </View>
          
          <View style={styles.headerButtons}>
            <TouchableOpacity style={styles.notificationButton}>
              <Bell color="#FFFFFF" size={20} strokeWidth={2.5} />
              <View style={styles.notificationDot} />
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.profileButton}>
              <User color="#7C3AED" size={20} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Curved Separator with Search Bar */}
      <View style={styles.curvedSection}>
        <View style={styles.curveBackground} />
        
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Search color="#8B5CF6" size={20} strokeWidth={2.5} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products, stores..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                setShowSuggestions(text.trim().length > 0);
                setShowSearchResults(false);
                setSelectedSearchType(null);
              }}
              onFocus={() => {
                if (searchQuery.trim().length > 0) {
                  setShowSuggestions(true);
                }
              }}
            />
            <TouchableOpacity 
              style={styles.locationButton}
              onPress={() => setShowLocationModal(true)}
            >
              <MapPin color="#8B5CF6" size={16} strokeWidth={2.5} />
              <Text style={styles.locationText}>{selectedLocation}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Loading State */}
        {isLoading && <LoadingState />}

        {/* Search Suggestions Dropdown */}
        {!isLoading && showSuggestions && hasAnySuggestions && (
          <View style={styles.suggestionsContainer}>
            {/* Product Suggestions */}
            {suggestions.products.length > 0 && (
              <View style={styles.suggestionSection}>
                <View style={styles.suggestionHeader}>
                  <Package color="#8B5CF6" size={16} strokeWidth={2.5} />
                  <Text style={styles.suggestionHeaderText}>Products</Text>
                </View>
                {suggestions.products.slice(0, 3).map((product) => (
                  <TouchableOpacity
                    key={`product-${product.id}`}
                    style={styles.suggestionItem}
                    onPress={() => handleSearch(product.name)}
                  >
                    <View style={styles.suggestionIcon}>
                      <Text style={styles.suggestionEmoji}>{product.image}</Text>
                    </View>
                    <View style={styles.suggestionContent}>
                      <Text style={styles.suggestionName}>{product.name}</Text>
                      <Text style={styles.suggestionCategory}>{product.category} • {product.price}</Text>
                    </View>
                    <Search color="#CBD5E1" size={16} strokeWidth={2} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Station Suggestions */}
            {suggestions.stations.length > 0 && (
              <View style={styles.suggestionSection}>
                <View style={styles.suggestionHeader}>
                  <MapPin color="#8B5CF6" size={16} strokeWidth={2.5} />
                  <Text style={styles.suggestionHeaderText}>Stations</Text>
                </View>
                {suggestions.stations.slice(0, 3).map((station) => (
                  <TouchableOpacity
                    key={`station-${station.id}`}
                    style={styles.suggestionItem}
                    onPress={() => {
                      setSearchQuery(station.name);
                      setShowSuggestions(false);
                      setShowSearchResults(true);
                      setSelectedSearchType('station');
                    }}
                  >
                    <View style={[styles.suggestionIcon, { backgroundColor: station.color + '20' }]}>
                      <MapPin color={station.color} size={18} strokeWidth={2.5} />
                    </View>
                    <View style={styles.suggestionContent}>
                      <Text style={styles.suggestionName}>{station.name}</Text>
                      <View style={styles.suggestionMeta}>
                        <Star color="#FBBF24" size={12} strokeWidth={2.5} fill="#FBBF24" />
                        <Text style={styles.suggestionMetaText}>{station.rating}</Text>
                        <Text style={styles.suggestionMetaDivider}>•</Text>
                        <Text style={styles.suggestionMetaText}>{station.distance}</Text>
                        {station.openNow && (
                          <>
                            <Text style={styles.suggestionMetaDivider}>•</Text>
                            <Text style={[styles.suggestionMetaText, styles.openNowText]}>Open</Text>
                          </>
                        )}
                      </View>
                    </View>
                    <Search color="#CBD5E1" size={16} strokeWidth={2} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Search Results for Products */}
        {!isLoading && showSearchResults && selectedSearchType === 'product' && (
          <View style={styles.searchResultsSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.resultHeaderLeft}>
                <TouchableOpacity 
                  style={styles.backButton}
                  onPress={() => {
                    setShowSearchResults(false);
                    setSelectedSearchType(null);
                    setSearchQuery('');
                  }}
                >
                  <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>
                <View>
                  <Text style={styles.sectionTitle}>Product Results</Text>
                  <Text style={styles.sectionSubtitle}>
                    {filteredProducts.length > 0 
                      ? `Found at ${filteredProducts.reduce((acc, p) => acc + p.availability.length, 0)} locations`
                      : 'No results found'
                    }
                  </Text>
                </View>
              </View>
            </View>

            {filteredProducts.length > 0 ? (
              filteredProducts.map((product) => (
                <View key={product.id} style={styles.productResultGroup}>
                  {product.availability.map((station, index) => (
                    <ProductStationCard 
                      key={`${product.id}-${station.stationId}`}
                      product={product}
                      station={station}
                    />
                  ))}
                </View>
              ))
            ) : (
              <EmptyState 
                icon={Search}
                title="No products found"
                subtitle="Try searching with different keywords or check spelling"
              />
            )}
          </View>
        )}

        {/* Search Results for Stations */}
        {!isLoading && showSearchResults && selectedSearchType === 'station' && (
          <View style={styles.searchResultsSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.resultHeaderLeft}>
                <TouchableOpacity 
                  style={styles.backButton}
                  onPress={() => {
                    setShowSearchResults(false);
                    setSelectedSearchType(null);
                    setSearchQuery('');
                  }}
                >
                  <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>
                <View>
                  <Text style={styles.sectionTitle}>Stations</Text>
                  <Text style={styles.sectionSubtitle}>
                    {filteredStations.length} station{filteredStations.length !== 1 ? 's' : ''} found
                  </Text>
                </View>
              </View>
            </View>

            {filteredStations.length > 0 ? (
              filteredStations.map((station) => (
                <StationCard key={station.id} station={station} isSearchResult={true} />
              ))
            ) : (
              <EmptyState 
                icon={MapPin}
                title="No stations found"
                subtitle="Try searching with different keywords"
              />
            )}
          </View>
        )}

        {/* Categories */}
        {!isLoading && !showSearchResults && !showSuggestions && (
          <View style={styles.categoriesSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Categories</Text>
              <Text style={styles.sectionSubtitle}>Browse by type</Text>
            </View>
            
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesScroll}
            >
              {categories.map((category) => (
                <CategoryCard key={category.id} item={category} />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Stations */}
        {!isLoading && !showSearchResults && !showSuggestions && (
          <View style={styles.stationsSection}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Nearby Stations</Text>
                <Text style={styles.sectionSubtitle}>
                  {nearbyStations.filter(s => s.openNow).length} open • Best deals inside
                </Text>
              </View>
            </View>
            
            {nearbyStations.length > 0 ? (
              nearbyStations.map((station) => (
                <StationCard key={station.id} station={station} />
              ))
            ) : (
              <EmptyState 
                icon={MapPin}
                title="No stations nearby"
                subtitle="Try changing your location to see more stations"
              />
            )}
          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Location Modal */}
      {showLocationModal && <LocationModal />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FF',
  },
  
  // Header Styles
  headerGradient: {
    backgroundColor: '#7C3AED',
    paddingTop: 50,
    paddingBottom: 30,
    position: 'relative',
    overflow: 'hidden',
  },
  headerPattern: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  headerCircle: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 2,
  },
  headerLeft: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  subHeaderText: {
    fontSize: 14,
    color: '#E9D5FF',
    fontWeight: '500',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  
  // Curved Separator Section
  curvedSection: {
    height: 80,
    position: 'relative',
    marginTop: -30,
  },
  curveBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: '#7C3AED',
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  searchContainer: {
    position: 'absolute',
    top: 15,
    left: 20,
    right: 20,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 16,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
    color: '#1E293B',
    fontWeight: '500',
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  locationText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
  },
  
  // Loading State
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: '#8B5CF6',
  },

  // Empty State
  emptyStateContainer: {
    paddingVertical: 80,
    paddingHorizontal: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateIconContainer: {
    marginBottom: 24,
    opacity: 0.5,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
  
  // Categories
  categoriesSection: {
    marginBottom: 30,
  },
  sectionHeader: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  categoriesScroll: {
    paddingHorizontal: 16,
  },
  categoryCard: {
    marginHorizontal: 8,
    alignItems: 'center',
  },
  categoryGradient: {
    width: 95,
    height: 95,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  categoryShine: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
  },
  selectedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
  },
  
  // Stations
  stationsSection: {
    paddingHorizontal: 20,
  },
  searchResultStationCard: {
    marginHorizontal: 20,
  },
  stationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  stationGlassTop: {
    height: 140,
    position: 'relative',
    overflow: 'hidden',
  },
  glassPattern: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0.3,
  },
  glassCircle: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  badgesRow: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  closedBadge: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10B981',
    marginLeft: 6,
  },
  closedText: {
    color: '#EF4444',
  },
  discountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBBF24',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  discountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stationIconContainer: {
    position: 'absolute',
    bottom: -20,
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  stationInfo: {
    padding: 20,
    paddingTop: 28,
  },
  stationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  stationName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
  },
  favoriteButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FF',
    padding: 14,
    borderRadius: 16,
    marginBottom: 16,
  },
  metric: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metricIcon: {
    marginRight: 6,
  },
  metricText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  metricSubtext: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    marginLeft: 2,
  },
  metricDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 8,
  },
  popularContainer: {
    marginBottom: 0,
  },
  popularHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  popularTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginLeft: 8,
  },
  popularTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  popularChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  popularChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  bottomPadding: {
    height: 40,
  },

  // Location Modal Styles
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1E293B',
  },
  modalClose: {
    fontSize: 28,
    color: '#94A3B8',
    fontWeight: '300',
  },
  modalSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FF',
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
  },
  modalSearchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
    color: '#1E293B',
    fontWeight: '500',
  },
  locationList: {
    maxHeight: 400,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  locationIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  locationDetails: {
    flex: 1,
  },
  locationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 2,
  },
  locationState: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  locationDistance: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  emptyLocationState: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyLocationText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: '#94A3B8',
  },

  // Product Search Results - Separate Station Cards
  searchResultsSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  productResultGroup: {
    marginBottom: 24,
  },
  productStationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  productStationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  productStationLeft: {
    flexDirection: 'row',
    flex: 1,
  },
  productImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#F8F9FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  productEmoji: {
    fontSize: 28,
  },
  productStationInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  stationDetailsSection: {
    gap: 12,
  },
  stationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  stationColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  stationNameText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  productStationMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FF',
    padding: 12,
    borderRadius: 14,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metricItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginLeft: 6,
  },
  productStationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceStockSection: {
    gap: 8,
  },
  stationPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: '#8B5CF6',
  },
  stockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  stockText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  detailsButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8B5CF6',
  },
  directionButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },

  // Current Location Button
  currentLocationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    marginHorizontal: 20,
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E9D5FF',
  },
  currentLocationIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  currentLocationInfo: {
    flex: 1,
  },
  currentLocationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  currentLocationSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  modalDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    marginHorizontal: 12,
    letterSpacing: 0.5,
  },

  // Search Suggestions Styles
  suggestionsContainer: {
    marginHorizontal: 20,
    marginTop: -10,
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 10,
    overflow: 'hidden',
  },
  suggestionSection: {
    paddingVertical: 8,
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F8F9FF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  suggestionHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
    marginLeft: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F8F9FF',
  },
  suggestionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F8F9FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  suggestionEmoji: {
    fontSize: 22,
  },
  suggestionContent: {
    flex: 1,
  },
  suggestionName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 4,
  },
  suggestionCategory: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  suggestionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  suggestionMetaText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginLeft: 4,
  },
  suggestionMetaDivider: {
    fontSize: 12,
    color: '#CBD5E1',
    marginHorizontal: 6,
  },
  openNowText: {
    color: '#10B981',
    fontWeight: '600',
  },
  resultHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  backButtonText: {
    fontSize: 24,
    color: '#8B5CF6',
    fontWeight: '600',
  },
});



// onboarding screen 

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const OnboardingScreen = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const scrollViewRef = useRef(null);

  const slides = [
    {
      title: "Discover Products Nearby",
      description: "Browse vapes, drinks, snacks, and more from gas stations in your area. Everything you need in one place.",
      gradient: ['#7C3AED', '#6D28D9'],
      accentColor: '#7C3AED',
      illustration: 'search',
    },
    {
      title: "Real-Time Inventory",
      description: "Check live stock availability before you visit. Save time by knowing exactly what's available.",
      gradient: ['#EC4899', '#DB2777'],
      accentColor: '#EC4899',
      illustration: 'location',
    },
    {
      title: "Shop Smarter, Save More",
      description: "Make informed decisions with real-time pricing and availability. One trip, everything done.",
      gradient: ['#10B981', '#059669'],
      accentColor: '#10B981',
      illustration: 'time',
    },
  ];

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      const nextIndex = currentSlide + 1;
      setCurrentSlide(nextIndex);
      scrollViewRef.current?.scrollTo({
        x: nextIndex * width,
        animated: true,
      });
    }
  };

  const skipToEnd = () => {
    setCurrentSlide(slides.length - 1);
    scrollViewRef.current?.scrollTo({
      x: (slides.length - 1) * width,
      animated: true,
    });
  };

  const handleScroll = (event) => {
    const slideIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentSlide(slideIndex);
  };

  const Illustration1 = () => (
    <View style={styles.illustrationContainer}>
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />
      <View style={[styles.circle, styles.circle3]} />
      
      <View style={styles.mainIconContainer}>
        <LinearGradient
          colors={['#7C3AED', '#6D28D9']}
          style={styles.mainIconCircle}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.mainIconText}>🛍️</Text>
        </LinearGradient>
      </View>

      <View style={[styles.productCard, styles.productCard1]}>
        <View style={[styles.productCardInner, { backgroundColor: '#DBEAFE' }]}>
          <Text style={styles.productIcon}>🥤</Text>
        </View>
      </View>

      <View style={[styles.productCard, styles.productCard2]}>
        <View style={[styles.productCardInner, { backgroundColor: '#FEF3C7' }]}>
          <Text style={styles.productIcon}>🍫</Text>
        </View>
      </View>

      <View style={[styles.productCard, styles.productCard3]}>
        <View style={[styles.productCardInner, { backgroundColor: '#FCE7F3' }]}>
          <Text style={styles.productIcon}>💨</Text>
        </View>
      </View>
    </View>
  );

  const Illustration2 = () => (
    <View style={styles.illustrationContainer}>
      <View style={[styles.radarCircle, styles.radar1]} />
      <View style={[styles.radarCircle, styles.radar2]} />
      <View style={[styles.radarCircle, styles.radar3]} />

      <LinearGradient
        colors={['#EC4899', '#DB2777']}
        style={styles.locationIcon}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.locationIconText}>📍</Text>
      </LinearGradient>

      <View style={[styles.stationCard, styles.stationCard1]}>
        <View style={styles.stationCardContent}>
          <View style={styles.stationHeader}>
            <View style={[styles.stationDot, { backgroundColor: '#EC4899' }]} />
            <Text style={styles.stationName}>Shell</Text>
          </View>
          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>Open Now</Text>
          </View>
          <Text style={styles.distance}>0.5 mi away</Text>
        </View>
      </View>

      <View style={[styles.stationCard, styles.stationCard2]}>
        <View style={styles.stationCardContent}>
          <View style={styles.stationHeader}>
            <View style={[styles.stationDot, { backgroundColor: '#EC4899' }]} />
            <Text style={styles.stationName}>BP Station</Text>
          </View>
          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>In Stock</Text>
          </View>
          <Text style={styles.distance}>0.8 mi away</Text>
        </View>
      </View>
    </View>
  );

  const Illustration3 = () => (
    <View style={styles.illustrationContainer}>
      <View style={[styles.circle, styles.circle4]} />
      <View style={[styles.circle, styles.circle5]} />
      <View style={[styles.circle, styles.circle6]} />

      <LinearGradient
        colors={['#10B981', '#059669']}
        style={styles.mainIconCircle}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.mainIconText}>⚡</Text>
      </LinearGradient>

      <View style={[styles.benefitCard, styles.benefit1]}>
        <Text style={styles.benefitIcon}>⏱️</Text>
        <Text style={styles.benefitText}>Save Time</Text>
      </View>

      <View style={[styles.benefitCard, styles.benefit2]}>
        <Text style={styles.benefitIcon}>⛽</Text>
        <Text style={styles.benefitText}>Save Fuel</Text>
      </View>

      <View style={[styles.benefitCard, styles.benefit3]}>
        <Text style={styles.benefitIcon}>🎯</Text>
        <Text style={styles.benefitText}>One Trip</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      <View style={styles.header}>
        <View style={styles.pagination}>
          {slides.map((_, index) => (
            <View key={index}>
              {index === currentSlide ? (
                <LinearGradient
                  colors={slides[currentSlide].gradient}
                  style={styles.indicatorActive}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                />
              ) : (
                <View style={styles.indicator} />
              )}
            </View>
          ))}
        </View>
        {currentSlide < slides.length - 1 && (
          <TouchableOpacity onPress={skipToEnd} style={styles.skipBtn}>
            <Text style={[styles.skipBtnText, { color: slides[currentSlide].accentColor }]}>
              Skip
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {slides.map((slide, index) => (
          <View key={index} style={styles.slide}>
            <View style={styles.illustrationWrapper}>
              {index === 0 && <Illustration1 />}
              {index === 1 && <Illustration2 />}
              {index === 2 && <Illustration3 />}
            </View>
            
            <View style={styles.textContent}>
              <Text style={styles.slideTitle}>{slide.title}</Text>
              <Text style={styles.slideDescription}>{slide.description}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          onPress={currentSlide === slides.length - 1 ? () => console.log('Get Started') : nextSlide}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={slides[currentSlide].gradient}
            style={styles.ctaButton}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.ctaButtonText}>
              {currentSlide === slides.length - 1 ? "Get Started" : "Continue"}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
  },
  pagination: {
    flexDirection: 'row',
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
  },
  indicatorActive: {
    width: 32,
    height: 8,
    borderRadius: 4,
  },
  skipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  skipBtnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  slide: {
    width: width,
    flex: 1,
  },
  illustrationWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  illustrationContainer: {
    width: 300,
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  circle: {
    position: 'absolute',
    borderRadius: 9999,
  },
  circle1: {
    width: 180,
    height: 180,
    backgroundColor: '#F3E8FF',
    top: 20,
    left: 10,
  },
  circle2: {
    width: 140,
    height: 140,
    backgroundColor: '#E9D5FF',
    top: 40,
    right: 20,
  },
  circle3: {
    width: 120,
    height: 120,
    backgroundColor: '#DDD6FE',
    bottom: 30,
    left: 30,
  },
  circle4: {
    width: 200,
    height: 200,
    backgroundColor: '#D1FAE5',
    top: 20,
    left: 0,
  },
  circle5: {
    width: 160,
    height: 160,
    backgroundColor: '#A7F3D0',
    top: 40,
    right: 10,
  },
  circle6: {
    width: 140,
    height: 140,
    backgroundColor: '#6EE7B7',
    bottom: 40,
    left: 40,
  },
  mainIconContainer: {
    zIndex: 10,
  },
  mainIconCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  mainIconText: {
    fontSize: 52,
  },
  productCard: {
    position: 'absolute',
    zIndex: 5,
  },
  productCard1: {
    top: 50,
    left: 20,
  },
  productCard2: {
    top: 60,
    right: 20,
  },
  productCard3: {
    bottom: 50,
    left: 30,
  },
  productCardInner: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  productIcon: {
    fontSize: 32,
  },
  radarCircle: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 9999,
    top: '50%',
    left: '50%',
  },
  radar1: {
    width: 240,
    height: 240,
    borderColor: '#FBCFE8',
    marginLeft: -120,
    marginTop: -120,
    opacity: 0.3,
  },
  radar2: {
    width: 180,
    height: 180,
    borderColor: '#F9A8D4',
    marginLeft: -90,
    marginTop: -90,
    opacity: 0.5,
  },
  radar3: {
    width: 120,
    height: 120,
    borderColor: '#EC4899',
    marginLeft: -60,
    marginTop: -60,
    opacity: 0.7,
  },
  locationIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  locationIconText: {
    fontSize: 40,
  },
  stationCard: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    zIndex: 5,
  },
  stationCard1: {
    top: 30,
    right: 40,
  },
  stationCard2: {
    bottom: 40,
    left: 30,
  },
  stationCardContent: {
    padding: 14,
    minWidth: 130,
  },
  stationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  stationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stationName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D1FAE5',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 5,
    marginBottom: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#065F46',
  },
  distance: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  benefitCard: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    zIndex: 5,
  },
  benefit1: {
    top: 50,
    left: 20,
  },
  benefit2: {
    top: 70,
    right: 20,
  },
  benefit3: {
    bottom: 60,
    left: 30,
  },
  benefitIcon: {
    fontSize: 20,
  },
  benefitText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  textContent: {
    paddingHorizontal: 32,
    paddingBottom: 160,
    alignItems: 'center',
  },
  slideTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 14,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  slideDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '400',
    paddingHorizontal: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 44,
    backgroundColor: '#FFFFFF',
  },
  ctaButton: {
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

export default OnboardingScreen;


// store info 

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


// Bottom navigation screen

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Image,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const BottomNavigation = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [scaleAnims] = useState({
    home: new Animated.Value(1),
    favorites: new Animated.Value(1),
    profile: new Animated.Value(1),
  });

  const tabs = [
    { id: 'home', icon: 'home-outline', activeIcon: 'home', label: 'Home' },
    { id: 'favorites', icon: 'heart-outline', activeIcon: 'heart', label: 'Scan' },
    { id: 'profile', icon: 'person-outline', activeIcon: 'person', label: 'Profile' },
  ];

  const handleTabPress = (tabId) => {
    setActiveTab(tabId);
    
    // Animate button press
    Animated.sequence([
      Animated.timing(scaleAnims[tabId], {
        toValue: 0.85,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnims[tabId], {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        {/* Glassmorphic Background */}
        <View style={styles.backgroundShape}>
          <View style={styles.gradientOverlay} />
        </View>
        
        {/* Navigation Items */}
        <View style={styles.navContent}>
          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.id;
            const isCenterButton = tab.id === 'favorites';

            if (isCenterButton) {
              return (
                <View key={tab.id} style={styles.centerButtonWrapper}>
                  <TouchableOpacity
                    style={styles.scanButton}
                    onPress={() => handleTabPress(tab.id)}
                    activeOpacity={0.9}
                  >
                    {/* Animated glow rings */}
                    <View style={[styles.glowRing, styles.glowRingOuter]} />
                    <View style={[styles.glowRing, styles.glowRingMiddle]} />
                    
                    {/* Main button with gradient */}
                    <Animated.View style={[
                      styles.scanButtonOuter,
                      { transform: [{ scale: scaleAnims[tab.id] }] }
                    ]}>
                      <View style={styles.scanButtonGradient}>
                        <View style={styles.scanButtonInner}>
                          <Image
                            source={{ uri: 'https://res.cloudinary.com/djmoafb0i/image/upload/v1763801943/adipelli-logo-removebg-preview_fipxm8.png' }}
                            style={styles.logoImage}
                            resizeMode="contain"
                          />
                          {/* Sparkle effect overlay */}
                          {isActive && (
                            <View style={styles.sparkleOverlay}>
                              <View style={[styles.sparkle, styles.sparkle1]} />
                              <View style={[styles.sparkle, styles.sparkle2]} />
                            </View>
                          )}
                        </View>
                      </View>
                    </Animated.View>
                    
                    {/* Active indicator */}
                    {isActive && (
                      <View style={styles.centerActiveIndicator}>
                        <View style={styles.centerActiveDot} />
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              );
            }

            return (
              <TouchableOpacity
                key={tab.id}
                style={styles.tabButton}
                onPress={() => handleTabPress(tab.id)}
                activeOpacity={0.7}
              >
                <Animated.View style={[
                  styles.tabContent,
                  { transform: [{ scale: scaleAnims[tab.id] }] }
                ]}>
                  {/* Icon with modern container */}
                  <View style={styles.iconContainer}>
                    {/* Background effect - only visible when active */}
                    {isActive && <View style={styles.iconGlow} />}
                    
                    <Ionicons
                      name={isActive ? tab.activeIcon : tab.icon}
                      size={26}
                      color={isActive ? '#7C3AED' : '#6B7280'}
                    />
                    
                    {/* Animated indicator dot - only visible when active */}
                    {isActive && (
                      <View style={styles.activeIndicatorDot} />
                    )}
                  </View>
                </Animated.View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 999,
  },
  container: {
    height: Platform.OS === 'ios' ? 88 : 90,
    backgroundColor: 'transparent',
  },
  backgroundShape: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 20,
    overflow: 'hidden',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  navContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 20 : 25,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    position: 'relative',
  },
  iconGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 28,
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
  },
  activeIndicatorDot: {
    position: 'absolute',
    bottom: 10,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#7C3AED',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  centerButtonWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanButton: {
    position: 'absolute',
    top: -42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowRing: {
    position: 'absolute',
    borderRadius: 50,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
  },
  glowRingOuter: {
    width: 100,
    height: 100,
    top: -13,
    opacity: 0.4,
  },
  glowRingMiddle: {
    width: 90,
    height: 90,
    top: -8,
    opacity: 0.6,
  },
  scanButtonOuter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: {
      width: 0,
      height: 16,
    },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 22,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  scanButtonGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    padding: 3,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
  },
  scanButtonInner: {
    width: '100%',
    height: '100%',
    borderRadius: 37,
    backgroundColor: '#FEFBFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(124, 58, 237, 0.2)',
    overflow: 'hidden',
    position: 'relative',
  },
  logoImage: {
    width: 120,
    height: 120,
  },
  sparkleOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  sparkle: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#7C3AED',
    opacity: 0.6,
  },
  sparkle1: {
    top: 12,
    right: 16,
  },
  sparkle2: {
    bottom: 16,
    left: 14,
  },
  centerActiveIndicator: {
    position: 'absolute',
    bottom: -12,
    alignItems: 'center',
  },
  centerActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7C3AED',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
});

export default BottomNavigation;


// Profile screen

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  StatusBar,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const ProfileScreen = () => {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const menuItems = [
    { icon: 'bell', label: 'Notifications', hasToggle: true },
    { icon: 'shield', label: 'Privacy & Security', badge: null },
    { icon: 'gift', label: 'Rewards & Offers', badge: '2 New' },
    { icon: 'help-circle', label: 'Help Center', badge: null },
    { icon: 'star', label: 'Rate Us', badge: null },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Purple Header Background */}
      <LinearGradient
        colors={['#7C3AED', '#8B5CF6']}
        style={styles.headerBg}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn}>
            <Feather name="arrow-left" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.headerIconBtn}>
              <Feather name="bell" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerIconBtn}>
              <Feather name="user" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollView}
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileCardInner}>
            {/* Decorative Elements */}
            <View style={styles.decorCircle1} />
            <View style={styles.decorCircle2} />
            
            <View style={styles.avatarSection}>
              <View style={styles.avatarWrapper}>
                <Image
                  source={{ uri: 'https://i.pravatar.cc/150?img=32' }}
                  style={styles.avatar}
                />
                <View style={styles.onlineIndicator} />
                <TouchableOpacity style={styles.cameraBtn}>
                  <Feather name="camera" size={12} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.userName}>Radhika Sharma</Text>
            <Text style={styles.userPhone}>+91 98765 43210</Text>
            
            <View style={styles.memberBadge}>
              <Ionicons name="diamond" size={14} color="#FCD34D" />
              <Text style={styles.memberText}>Gold Member</Text>
            </View>
          </View>
        </View>

        {/* Promo Banner */}
        <TouchableOpacity style={styles.promoBanner}>
          <LinearGradient
            colors={['#FEF3C7', '#FDE68A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.promoGradient}
          >
            <View style={styles.promoContent}>
              <View style={styles.promoIconBg}>
                <Ionicons name="gift" size={24} color="#F59E0B" />
              </View>
              <View style={styles.promoText}>
                <Text style={styles.promoTitle}>Invite Friends & Earn</Text>
                <Text style={styles.promoSubtitle}>Get ₹50 for each referral</Text>
              </View>
              <Feather name="chevron-right" size={20} color="#F59E0B" />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Menu Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.menuCard}>
            {menuItems.map((item, index) => (
              <TouchableOpacity 
                key={index} 
                style={[
                  styles.menuItem,
                  index === menuItems.length - 1 && styles.menuItemLast
                ]}
                activeOpacity={0.7}
              >
                <View style={styles.menuLeft}>
                  <View style={styles.menuIconBg}>
                    <Feather name={item.icon} size={18} color="#8B5CF6" />
                  </View>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                </View>
                <View style={styles.menuRight}>
                  {item.badge && (
                    <View style={styles.menuBadge}>
                      <Text style={styles.menuBadgeText}>{item.badge}</Text>
                    </View>
                  )}
                  {item.hasToggle ? (
                    <TouchableOpacity 
                      style={[styles.toggle, notificationsEnabled && styles.toggleActive]}
                      onPress={() => setNotificationsEnabled(!notificationsEnabled)}
                    >
                      <View style={[styles.toggleKnob, notificationsEnabled && styles.toggleKnobActive]} />
                    </TouchableOpacity>
                  ) : (
                    <Feather name="chevron-right" size={18} color="#D1D5DB" />
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.8}>
          <LinearGradient
            colors={['#FEE2E2', '#FECACA']}
            style={styles.logoutGradient}
          >
            <Feather name="log-out" size={18} color="#EF4444" />
            <Text style={styles.logoutText}>Log Out</Text>
          </LinearGradient>
        </TouchableOpacity>

        <Text style={styles.version}>v1.0.0 • Made with 💜</Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  headerBg: {
    paddingTop: 50,
    paddingBottom: 60,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
    marginTop: -40,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
  profileCardInner: {
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  decorCircle1: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#F3E8FF',
    top: -50,
    right: -50,
    opacity: 0.6,
  },
  decorCircle2: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FCE7F3',
    bottom: -30,
    left: -30,
    opacity: 0.5,
  },
  avatarSection: {
    marginBottom: 15,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#8B5CF6',
  },
  onlineIndicator: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#10B981',
    borderWidth: 3,
    borderColor: '#fff',
  },
  cameraBtn: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EC4899',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  userPhone: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 14,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  memberText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  section: {
    marginTop: 25,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 14,
  },
  promoBanner: {
    marginTop: 20,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  promoGradient: {
    padding: 18,
  },
  promoContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoIconBg: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  promoText: {
    flex: 1,
  },
  promoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#92400E',
  },
  promoSubtitle: {
    fontSize: 13,
    color: '#B45309',
    marginTop: 2,
  },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  menuIconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#374151',
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  menuBadge: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  menuBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E5E7EB',
    padding: 3,
    justifyContent: 'center',
  },
  toggleActive: {
    backgroundColor: '#8B5CF6',
  },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  toggleKnobActive: {
    alignSelf: 'flex-end',
  },
  logoutBtn: {
    marginTop: 25,
    borderRadius: 16,
    overflow: 'hidden',
  },
  logoutGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 10,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#EF4444',
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 25,
  },
});

export default ProfileScreen;


// empty profile page

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';

const LoginProfileScreen = () => {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Purple Header Background */}
      <LinearGradient
        colors={['#7C3AED', '#8B5CF6']}
        style={styles.headerBg}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn}>
            <Feather name="arrow-left" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.headerIconBtn}>
              <Feather name="bell" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerIconBtn}>
              <Feather name="user" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Content */}
      <View style={styles.content}>
        {/* Icon */}
        <View style={styles.iconWrapper}>
          <LinearGradient
            colors={['#8B5CF6', '#A78BFA', '#C4B5FD']}
            style={styles.iconGradient}
          >
            <Feather name="user" size={44} color="#fff" />
          </LinearGradient>
        </View>

        {/* Message */}
        <Text style={styles.title}>Welcome! 👋</Text>
        <Text style={styles.message}>
          Login to access your profile and enjoy personalized experience
        </Text>

        {/* Login Button */}
        <TouchableOpacity style={styles.loginBtn} activeOpacity={0.9}>
          <LinearGradient
            colors={['#7C3AED', '#8B5CF6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.loginGradient}
          >
            <Feather name="log-in" size={20} color="#fff" />
            <Text style={styles.loginText}>Login</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Skip */}
        <TouchableOpacity style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  headerBg: {
    paddingTop: 50,
    paddingBottom: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    marginTop: -50,
  },
  iconWrapper: {
    marginBottom: 30,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 15,
  },
  iconGradient: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 12,
  },
  message: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 40,
  },
  loginBtn: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 10,
  },
  loginGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  loginText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  skipBtn: {
    marginTop: 24,
    paddingVertical: 10,
  },
  skipText: {
    fontSize: 15,
    color: '#9CA3AF',
    fontWeight: '500',
  },
});

export default LoginProfileScreen;


// Auth screens 

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Dimensions,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const StaticDecoration = () => {
  const circles = [
    { size: 120, top: -20, left: -40, opacity: 0.08 },
    { size: 180, top: 80, right: -60, opacity: 0.06 },
    { size: 90, top: 200, left: 30, opacity: 0.05 },
    { size: 150, bottom: 50, right: 20, opacity: 0.07 },
    { size: 100, bottom: -30, left: -30, opacity: 0.06 },
  ];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {circles.map((circle, index) => (
        <View
          key={index}
          style={[
            styles.decorCircle,
            {
              width: circle.size,
              height: circle.size,
              borderRadius: circle.size / 2,
              top: circle.top,
              left: circle.left,
              right: circle.right,
              bottom: circle.bottom,
              opacity: circle.opacity,
            },
          ]}
        />
      ))}
    </View>
  );
};

const AuthScreens = () => {
  const [screen, setScreen] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const otpRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  const handleOtpChange = (value, index) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);
      
      if (value && index < 3) {
        otpRefs[index + 1].current?.focus();
      }
    }
  };

  const handleOtpKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  // Login Screen
  const renderLoginScreen = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.flex1}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientHeader}
        >
          <StaticDecoration />
          <View style={styles.headerContent}>
            <View style={styles.logoCircle}>
              <View style={styles.logoInner}>
                <Ionicons name="flash" size={40} color="#8B5CF6" />
              </View>
            </View>
            <Text style={styles.headerTitle}>Welcome Back</Text>
            <Text style={styles.headerSubtitle}>Sign in to continue</Text>
          </View>
        </LinearGradient>

        <View style={styles.formContainer}>
          <View style={styles.formCard}>
            <View style={[styles.inputWrapper, emailFocused && styles.inputFocused]}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="mail-outline" size={20} color={emailFocused ? '#8B5CF6' : '#94a3b8'} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#94a3b8"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={[styles.inputWrapper, passwordFocused && styles.inputFocused]}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="lock-closed-outline" size={20} color={passwordFocused ? '#8B5CF6' : '#94a3b8'} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#94a3b8"
                value={password}
                onChangeText={setPassword}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity 
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
              >
                <Ionicons
                  name={showPassword ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color="#94a3b8"
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              onPress={() => setScreen('forgot')}
              style={styles.forgotButton}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => console.log('Login')}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                <Text style={styles.primaryButtonText}>Sign In</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity style={styles.googleButton} activeOpacity={0.9}>
              <Image
                source={{ uri: 'https://cdn-icons-png.flaticon.com/512/300/300221.png' }}
                style={styles.googleLogo}
              />
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => setScreen('signup')}>
                <Text style={styles.linkText}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Sign Up Screen
  const renderSignUpScreen = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.flex1}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientHeader}
        >
          <StaticDecoration />
          <View style={styles.headerContent}>
            <View style={styles.logoCircle}>
              <View style={styles.logoInner}>
                <Ionicons name="person-add" size={40} color="#8B5CF6" />
              </View>
            </View>
            <Text style={styles.headerTitle}>Create Account</Text>
            <Text style={styles.headerSubtitle}>Join us today</Text>
          </View>
        </LinearGradient>

        <View style={styles.formContainer}>
          <View style={styles.formCard}>
            <View style={[styles.inputWrapper, nameFocused && styles.inputFocused]}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="person-outline" size={20} color={nameFocused ? '#8B5CF6' : '#94a3b8'} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="#94a3b8"
                value={name}
                onChangeText={setName}
                onFocus={() => setNameFocused(true)}
                onBlur={() => setNameFocused(false)}
                autoCapitalize="words"
              />
            </View>

            <View style={[styles.inputWrapper, emailFocused && styles.inputFocused]}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="mail-outline" size={20} color={emailFocused ? '#8B5CF6' : '#94a3b8'} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#94a3b8"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={[styles.inputWrapper, passwordFocused && styles.inputFocused]}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="lock-closed-outline" size={20} color={passwordFocused ? '#8B5CF6' : '#94a3b8'} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#94a3b8"
                value={password}
                onChangeText={setPassword}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity 
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
              >
                <Ionicons
                  name={showPassword ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color="#94a3b8"
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => setScreen('otp')}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                <Text style={styles.primaryButtonText}>Create Account</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity style={styles.googleButton} activeOpacity={0.9}>
              <Image
                source={{ uri: 'https://cdn-icons-png.flaticon.com/512/300/300221.png' }}
                style={styles.googleLogo}
              />
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => setScreen('login')}>
                <Text style={styles.linkText}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Forgot Password Screen
  const renderForgotScreen = () => (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        <StaticDecoration />
        <TouchableOpacity
          style={styles.backButtonHeader}
          onPress={() => setScreen('login')}
        >
          <Ionicons name="arrow-back" size={22} color="#8B5CF6" />
        </TouchableOpacity>
        
        <View style={styles.headerContent}>
          <View style={styles.logoCircle}>
            <View style={styles.logoInner}>
              <Ionicons name="key" size={40} color="#8B5CF6" />
            </View>
          </View>
          <Text style={styles.headerTitle}>Reset Password</Text>
          <Text style={styles.headerSubtitle}>Enter your email to reset</Text>
        </View>
      </LinearGradient>

      <View style={styles.formContainer}>
        <View style={styles.formCard}>
          <View style={[styles.inputWrapper, emailFocused && styles.inputFocused]}>
            <View style={styles.inputIconContainer}>
              <Ionicons name="mail-outline" size={20} color={emailFocused ? '#8B5CF6' : '#94a3b8'} />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="#94a3b8"
              value={email}
              onChangeText={setEmail}
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setScreen('otp')}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Text style={styles.primaryButtonText}>Send Code</Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Remember password? </Text>
            <TouchableOpacity onPress={() => setScreen('login')}>
              <Text style={styles.linkText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  // OTP Screen
  const renderOTPScreen = () => (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        <StaticDecoration />
        <TouchableOpacity
          style={styles.backButtonHeader}
          onPress={() => setScreen('forgot')}
        >
          <Ionicons name="arrow-back" size={22} color="#8B5CF6" />
        </TouchableOpacity>
        
        <View style={styles.headerContent}>
          <View style={styles.logoCircle}>
            <View style={styles.logoInner}>
              <Ionicons name="shield-checkmark" size={40} color="#8B5CF6" />
            </View>
          </View>
          <Text style={styles.headerTitle}>Verification</Text>
          <Text style={styles.headerSubtitle}>Code sent to</Text>
          <Text style={styles.emailHighlight}>{email || 'your email'}</Text>
        </View>
      </LinearGradient>

      <View style={styles.formContainer}>
        <View style={styles.formCard}>
          <View style={styles.otpContainer}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={otpRefs[index]}
                style={[styles.otpInput, digit && styles.otpInputFilled]}
                value={digit}
                onChangeText={(value) => handleOtpChange(value, index)}
                onKeyPress={(e) => handleOtpKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
              />
            ))}
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setScreen('login')}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Text style={styles.primaryButtonText}>Verify</Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Didn't receive code? </Text>
            <TouchableOpacity>
              <Text style={styles.linkText}>Resend</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />
      
      {screen === 'login' && renderLoginScreen()}
      {screen === 'signup' && renderSignUpScreen()}
      {screen === 'forgot' && renderForgotScreen()}
      {screen === 'otp' && renderOTPScreen()}

      {/* Demo Navigation */}
      <View style={styles.navBar}>
        {['login', 'signup', 'forgot', 'otp'].map((item) => (
          <TouchableOpacity
            key={item}
            onPress={() => setScreen(item)}
            style={[styles.navItem, screen === item && styles.navItemActive]}
          >
            <View style={[styles.navDot, screen === item && styles.navDotActive]} />
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    flexGrow: 1,
  },
  gradientHeader: {
    paddingTop: 60,
    paddingBottom: 80,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  decorCircle: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
  headerContent: {
    alignItems: 'center',
    zIndex: 1,
  },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  emailHighlight: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
    marginTop: 6,
  },
  backButtonHeader: {
    position: 'absolute',
    top: 60,
    left: 24,
    zIndex: 10,
    width: 40,
    height: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  formContainer: {
    paddingHorizontal: 24,
    marginTop: -50,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    height: 54,
    paddingHorizontal: 4,
  },
  inputFocused: {
    borderColor: '#8B5CF6',
    backgroundColor: '#FFFFFF',
  },
  inputIconContainer: {
    width: 46,
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0f172a',
    fontWeight: '500',
  },
  eyeIcon: {
    width: 46,
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
  forgotButton: {
    alignSelf: 'flex-end',
    marginBottom: 20,
    marginTop: 2,
  },
  forgotText: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '600',
  },
  primaryButton: {
    marginBottom: 20,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  gradientButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  dividerText: {
    color: '#94a3b8',
    fontSize: 12,
    marginHorizontal: 16,
    fontWeight: '600',
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    marginBottom: 20,
    gap: 10,
  },
  googleLogo: {
    width: 20,
    height: 20,
  },
  googleButtonText: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  footerText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '500',
  },
  linkText: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '600',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 28,
    gap: 10,
  },
  otpInput: {
    flex: 1,
    height: 62,
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    color: '#0f172a',
  },
  otpInputFilled: {
    borderColor: '#8B5CF6',
    backgroundColor: '#FFFFFF',
  },
  navBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingVertical: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
    gap: 12,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  navItemActive: {
    backgroundColor: '#f3e8ff',
  },
  navDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#cbd5e1',
  },
  navDotActive: {
    backgroundColor: '#8B5CF6',
    width: 24,
    height: 8,
    borderRadius: 4,
  },
});

export default AuthScreens;



// prodcut details screen 


import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const ProductDetailsScreen = () => {
  const product = {
    name: 'Wireless Headphones Pro',
    price: 149.99,
    originalPrice: 199.99,
    rating: 4.8,
    reviews: 234,
    category: 'Electronics',
    inStock: true,
    stockCount: 20,
    sku: 'WHP-2024-001',
    brand: 'AudioTech',
    description: 'Premium wireless headphones with active noise cancellation, superior sound quality, and up to 30 hours of battery life. Perfect for music lovers and professionals seeking the ultimate audio experience.',
    size: 'Medium',
    color: 'Matte Black',
    specifications: [
      { label: 'Battery Life', value: '30 hours', icon: 'battery-charging' },
      { label: 'Weight', value: '250g', icon: 'scale-outline' },
      { label: 'Warranty', value: '2 years', icon: 'shield-checkmark' },
      { label: 'Range', value: '10 meters', icon: 'wifi' }
    ],
    features: [
      'Active Noise Cancellation',
      'Premium Sound Quality',
      'Long Battery Life',
      'Comfortable Design',
      'Bluetooth 5.0',
      'Fast Charging'
    ]
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />
      
      {/* Header - Purple Background */}
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Product Details</Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>
      </LinearGradient>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Store Info Card */}
        <View style={styles.storeCard}>
          <LinearGradient
            colors={['rgba(139, 92, 246, 0.08)', 'rgba(167, 139, 250, 0.04)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.storeGradient}
          >
            <View style={styles.storeContent}>
              <View>
                <Text style={styles.storeName}>TechStore Downtown</Text>
                <View style={styles.storeMetrics}>
                  <View style={styles.metricItem}>
                    <Feather name="map-pin" size={12} color="#8B5CF6" />
                    <Text style={styles.metricText}>0.5 mi away</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricItem}>
                    <Feather name="clock" size={12} color="#8B5CF6" />
                    <Text style={styles.metricText}>5 min drive</Text>
                  </View>
                </View>
              </View>
              <View style={styles.statusContainer}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Open</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Hero Product Image */}
        <View style={styles.heroSection}>
          <LinearGradient
            colors={['#8B5CF6', '#A78BFA', '#C4B5FD']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroGradient}
          >
            <View style={styles.heroInner}>
              <View style={styles.floatingBadge}>
                <View style={styles.badgeDot} />
                <Text style={styles.badgeText}>In Stock</Text>
              </View>
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>25% OFF</Text>
              </View>
              <MaterialCommunityIcons name="headphones" size={140} color="#FFFFFF" />
            </View>
          </LinearGradient>
        </View>

        {/* Product Info Section */}
        <View style={styles.infoSection}>
          {/* Category & SKU */}
          <View style={styles.topMeta}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{product.category}</Text>
            </View>
            <Text style={styles.skuText}>SKU: {product.sku}</Text>
          </View>
          
          {/* Product Title & Brand */}
          <View style={styles.titleSection}>
            <Text style={styles.productTitle}>{product.name}</Text>
            <Text style={styles.brandText}>by {product.brand}</Text>
          </View>
          
          {/* Rating Bar */}
          <View style={styles.ratingContainer}>
            <View style={styles.ratingBox}>
              <Ionicons name="star" size={16} color="#F59E0B" />
              <Text style={styles.ratingValue}>{product.rating}</Text>
            </View>
            <Text style={styles.ratingReviews}>({product.reviews} reviews)</Text>
            <View style={styles.stockBadge}>
              <Feather name="package" size={12} color="#059669" />
              <Text style={styles.stockText}>{product.stockCount} units</Text>
            </View>
          </View>

          {/* Price Card */}
          <LinearGradient
            colors={['#F9FAFB', '#FFFFFF']}
            style={styles.priceCard}
          >
            <View>
              <Text style={styles.priceLabel}>Price</Text>
              <View style={styles.priceRow}>
                <Text style={styles.priceValue}>${product.price}</Text>
                <Text style={styles.originalPrice}>${product.originalPrice}</Text>
              </View>
            </View>
            <View style={styles.savingsBox}>
              <Text style={styles.savingsText}>Save ${(product.originalPrice - product.price).toFixed(2)}</Text>
            </View>
          </LinearGradient>

          {/* Size & Color Info */}
          <View style={styles.infoRow}>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Size</Text>
              <Text style={styles.infoValue}>{product.size}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Color</Text>
              <Text style={styles.infoValue}>{product.color}</Text>
            </View>
          </View>

          {/* About Product */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About Product</Text>
            <View style={styles.descriptionBox}>
              <Text style={styles.description}>{product.description}</Text>
            </View>
          </View>

          {/* Specifications */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Specifications</Text>
            <View style={styles.specsGrid}>
              {product.specifications.map((spec, index) => (
                <View key={index} style={styles.specCard}>
                  <View style={styles.specIconBox}>
                    <Ionicons name={spec.icon} size={24} color="#8B5CF6" />
                  </View>
                  <Text style={styles.specValue}>{spec.value}</Text>
                  <Text style={styles.specLabel}>{spec.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Key Features */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Key Features</Text>
            <View style={styles.featuresContainer}>
              {product.features.map((feature, index) => (
                <View key={index} style={styles.featureItem}>
                  <View style={styles.featureIcon}>
                    <Feather name="check" size={14} color="#FFFFFF" />
                  </View>
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 24,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  headerSpacer: {
    width: 44,
  },
  storeCard: {
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.15)',
  },
  storeGradient: {
    padding: 16,
  },
  storeContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storeName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  storeMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    marginLeft: 4,
  },
  metricDivider: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  heroSection: {
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  heroGradient: {
    padding: 40,
  },
  heroInner: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  floatingBadge: {
    position: 'absolute',
    top: -15,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  discountBadge: {
    position: 'absolute',
    top: -15,
    left: 0,
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  discountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  infoSection: {
    paddingHorizontal: 20,
  },
  topMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryBadge: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  skuText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  titleSection: {
    marginBottom: 12,
  },
  productTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  brandText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  ratingValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400E',
    marginLeft: 4,
  },
  ratingReviews: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
    marginRight: 8,
  },
  stockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  stockText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#059669',
    marginLeft: 4,
  },
  priceCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  priceLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priceValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#8B5CF6',
    letterSpacing: -1,
  },
  originalPrice: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  savingsBox: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  savingsText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#059669',
  },
  infoRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  infoCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 14,
    letterSpacing: -0.3,
  },
  descriptionBox: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  description: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 22,
    fontWeight: '400',
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  specCard: {
    width: (width - 52) / 2,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  specIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  specValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  specLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
    textAlign: 'center',
  },
  featuresContainer: {
    gap: 10,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  featureIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  featureText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  bottomSpacer: {
    height: 20,
  },
});

export default ProductDetailsScreen;