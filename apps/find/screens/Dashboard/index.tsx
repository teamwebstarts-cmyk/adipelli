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
