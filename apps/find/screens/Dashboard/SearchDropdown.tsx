import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    Dimensions,
    Image,
    Platform,
    ActivityIndicator,
    Animated,
} from 'react-native';
import { BlurView } from 'expo-blur';
import {
    Clock,
    MapPin,
    Package,
    ArrowUpLeft,
    Store,
    X,
    Search,
} from 'lucide-react-native';
import { StationSuggestion, ProductSuggestion } from '../../services/search';
import { resolveImageUrl } from '../../services/utils';

const { width, height } = Dimensions.get('window');

interface SearchDropdownProps {
    visible: boolean;
    history: any[]; // Adjust type if you have a HistoryItem type
    stations: StationSuggestion[];
    products: ProductSuggestion[];
    onSelectStation: (station: StationSuggestion) => void;
    onSelectProduct: (product: ProductSuggestion) => void;
    onSelectHistory: (term: string) => void;
    onClose: () => void;
    searchText: string;
    loading?: boolean;
}

export const SearchDropdown = ({
    visible,
    history,
    stations,
    products,
    onSelectStation,
    onSelectProduct,
    onSelectHistory,
    onClose,
    searchText,
    loading = false,
}: SearchDropdownProps) => {
    const fadeAnim = React.useRef(new Animated.Value(0)).current;

    React.useEffect(() => {
        if (visible) {
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }).start();
        } else {
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 150,
                useNativeDriver: true,
            }).start();
        }
    }, [visible]);

    // Remove the early return that checks !fadeAnim since Animated.Value is always truthy
    if (!visible && !fadeAnim) return null;

    const hasResults = history.length > 0 || stations.length > 0 || products.length > 0;
    const showTypeToSearch = !hasResults && searchText.length === 0;

    return (
        <Animated.View style={[styles.container, { opacity: fadeAnim, pointerEvents: visible ? 'auto' : 'none' }]}>
            {/* Backdrop to close */}
            <TouchableOpacity
                style={styles.backdrop}
                activeOpacity={1}
                onPress={onClose}
            />

            <View style={styles.dropdown}>
                {/* Use BlurView on iOS, standard View on Android */}
                {Platform.OS === 'ios' ? (
                    <BlurView intensity={90} tint="light" style={styles.blurContainer}>
                        <DropdownContent
                            loading={loading}
                            history={history}
                            stations={stations}
                            products={products}
                            searchText={searchText}
                            showTypeToSearch={showTypeToSearch}
                            hasResults={hasResults}
                            onSelectHistory={onSelectHistory}
                            onSelectStation={onSelectStation}
                            onSelectProduct={onSelectProduct}
                        />
                    </BlurView>
                ) : (
                    <View style={styles.blurContainer}>
                        <DropdownContent
                            loading={loading}
                            history={history}
                            stations={stations}
                            products={products}
                            searchText={searchText}
                            showTypeToSearch={showTypeToSearch}
                            hasResults={hasResults}
                            onSelectHistory={onSelectHistory}
                            onSelectStation={onSelectStation}
                            onSelectProduct={onSelectProduct}
                        />
                    </View>
                )}
            </View>
        </Animated.View>
    );
};

// Extracted Content Component to avoid duplication
const DropdownContent = ({
    loading, history, stations, products, searchText, showTypeToSearch, hasResults,
    onSelectHistory, onSelectStation, onSelectProduct
}: any) => (
    <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
    >
        {/* Loading State */}
        {loading && (
            <View style={styles.loadingState}>
                <ActivityIndicator size="small" color="#7C3AED" />
                <Text style={styles.loadingText}>Searching...</Text>
            </View>
        )}

        {/* Case 1: Search Empty + No History */}
        {showTypeToSearch && (
            <View style={styles.emptyState}>
                <View style={[styles.iconBoxLarge, { backgroundColor: '#F1F5F9' }]}>
                    <Search size={32} color="#94A3B8" />
                </View>
                <Text style={styles.emptyTitle}>Let's find something!</Text>
                <Text style={styles.emptyText}>Type to search for stations, products, or stores nearby.</Text>
            </View>
        )}

        {/* Case 2: Search Not Empty + No Results (Only if not loading) */}
        {!hasResults && !showTypeToSearch && !loading && (
            <View style={styles.emptyState}>
                <View style={[styles.iconBoxLarge, { backgroundColor: '#FEF2F2' }]}>
                    <X size={32} color="#EF4444" />
                </View>
                <Text style={styles.emptyTitle}>No matches found</Text>
                <Text style={styles.emptyText}>Try checking for typos or using different keywords.</Text>
            </View>
        )}

        {/* History Section */}
        {history.length > 0 && (
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Recent Searches</Text>
                </View>
                {history.map((item: any, index: number) => (
                    <TouchableOpacity
                        key={`hist-${index}`}
                        style={styles.row}
                        onPress={() => onSelectHistory(item.term || item)}
                    >
                        <View style={[styles.iconBox, { backgroundColor: '#F8F9FA' }]}>
                            <Clock size={18} color="#64748B" />
                        </View>
                        <Text style={styles.rowText} numberOfLines={1}>
                            {item.term || item}
                        </Text>
                        <ArrowUpLeft size={16} color="#CBD5E1" />
                    </TouchableOpacity>
                ))}
            </View>
        )}

        {/* Stations Section */}
        {stations.length > 0 && (
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: '#7C3AED' }]}>Stores & Stations</Text>
                </View>
                {stations.map((station: any) => (
                    <TouchableOpacity
                        key={`st-${station.id}`}
                        style={styles.row}
                        onPress={() => onSelectStation(station)}
                    >
                        <View style={[styles.iconBox, { backgroundColor: '#F3E8FF' }, station.image && { padding: 0, overflow: 'hidden' }]}>
                            {(() => {
                                const imageUrl = station.image ? resolveImageUrl(station.image) : null;
                                const isValidImageUrl = imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('file'));
                                return isValidImageUrl ? (
                                    <Image
                                        source={{ uri: imageUrl }}
                                        style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                                    />
                                ) : (
                                    <Store size={20} color="#7C3AED" />
                                );
                            })()}
                        </View>
                        <View style={styles.rowContent}>
                            <Text style={styles.rowTitle}>{station.name}</Text>
                            <View style={styles.rowMeta}>
                                {station.distance && (
                                    <View style={styles.metaBadge}>
                                        <Text style={styles.metaText}>{station.distance}</Text>
                                    </View>
                                )}
                                <Text style={styles.rowSubtitle} numberOfLines={1}>
                                    {station.address || 'View details'}
                                </Text>
                            </View>
                        </View>
                    </TouchableOpacity>
                ))}
            </View>
        )}

        {/* Products Section */}
        {products.length > 0 && (
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: '#0EA5E9' }]}>Products</Text>
                </View>
                {products.map((product: any) => (
                    <TouchableOpacity
                        key={`prod-${product.id}`}
                        style={styles.row}
                        onPress={() => onSelectProduct(product)}
                    >
                        {/* Image or Fallback Icon */}
                        {product.image ? (
                            <Image
                                source={{ uri: product.image }}
                                style={styles.productImage}
                                resizeMode="cover"
                            />
                        ) : (
                            <View style={[styles.productImage, {
                                backgroundColor: '#E0F2FE',
                                justifyContent: 'center',
                                alignItems: 'center',
                                borderWidth: 0
                            }]}>
                                <Package size={20} color="#0EA5E9" />
                            </View>
                        )}

                        <View style={styles.rowContent}>
                            <Text style={styles.rowTitle}>{product.name}</Text>
                            <View style={styles.rowMeta}>
                                <View style={[styles.metaBadge, { backgroundColor: '#E0F2FE' }]}>
                                    <Text style={[styles.metaText, { color: '#0284C7' }]}>
                                        {product.category || 'Product'}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </TouchableOpacity>
                ))}
            </View>
        )}
    </ScrollView>
);

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: Platform.OS === 'android' ? 158 : 166, // Precise alignment below search bar
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1000,
        elevation: 20, // Critical for Android visibility check
    },
    backdrop: {
        position: 'absolute',
        top: 0, // Cover entire screen from the dropdown start downwards
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.2)', // Lighter backdrop
    },
    dropdown: {
        marginHorizontal: 20, // Match search bar margin
        marginTop: 4, // Small gap
        maxHeight: height * 0.6,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.85)' : '#FFFFFF', // Solid on Android for performance, Glass on iOS
        borderWidth: 1,
        borderColor: '#F1F5F9',
        ...Platform.select({
            ios: {
                shadowColor: '#64748B',
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.2,
                shadowRadius: 24,
            },
            android: {
                elevation: 12,
            },
        }),
    },
    blurContainer: {
        width: '100%',
        // flex: 1 caused 0 height on Android when parent has no fixed height
    },
    scrollContent: {
        paddingVertical: 12,
        paddingBottom: 24,
    },
    section: {
        marginTop: 4,
        marginBottom: 12,
    },
    sectionHeader: {
        paddingHorizontal: 20,
        marginBottom: 8,
        marginTop: 4,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    sectionTitle: {
        fontSize: 11,
        fontWeight: '800',
        color: '#94A3B8',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 16,
        // marginHorizontal: 8,
        // borderRadius: 12,
    },
    iconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    iconBoxLarge: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    productImage: {
        width: 36,
        height: 36,
        borderRadius: 8,
        marginRight: 14,
        backgroundColor: '#F1F5F9',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    rowContent: {
        flex: 1,
        justifyContent: 'center',
        gap: 2,
    },
    rowText: {
        flex: 1,
        fontSize: 15,
        color: '#334155',
        fontWeight: '500',
    },
    rowTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1E293B',
    },
    rowSubtitle: {
        fontSize: 12,
        color: '#94A3B8',
    },
    rowMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    metaBadge: {
        backgroundColor: '#F1F5F9',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        marginRight: 8,
    },
    metaText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#64748B',
    },
    emptyState: {
        padding: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 8,
        marginTop: 16,
    },
    emptyText: {
        textAlign: 'center',
        color: '#94A3B8',
        fontSize: 13,
        lineHeight: 20,
        paddingHorizontal: 20,
    },
    loadingState: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 24,
    },
    loadingText: {
        marginLeft: 10,
        color: '#7C3AED',
        fontSize: 14,
        fontWeight: '600',
    }
});
