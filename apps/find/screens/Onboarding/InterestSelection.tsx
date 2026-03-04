import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Alert,
    StatusBar,
    Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { session } from '../../services/sessionManager';
import { apiWithAuth as api, categoryService } from '../../services';
import { filterCategoriesForUser } from '../../services/ageRestriction';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ICategory } from "@adipeli/shared-types/src/category";

// Constants
const COLORS = {
    PRIMARY: '#7C3AED',
    PRIMARY_LIGHT: '#8B5CF6',
    PRIMARY_LIGHTER: '#9F7AEA',
    PRIMARY_BG: '#F5F3FF',
    TEXT_PRIMARY: '#1A1A1A',
    TEXT_SECONDARY: '#525252',
    TEXT_MUTED: '#64748B',
    BORDER: '#E5E5E5',
    BORDER_LIGHT: '#F0F0F0',
    BACKGROUND: '#FFFFFF',
    BACKGROUND_LIGHT: '#FAFAFA',
    DISABLED: '#D1D5DB',
    DISABLED_DARK: '#9CA3AF',
    WHITE: '#FFFFFF',
    ERROR: '#EF4444',
} as const;

const SPACING = {
    XS: 8,
    SM: 12,
    MD: 16,
    LG: 20,
    XL: 24,
    XXL: 32,
} as const;

// Types
interface CategoryWithImage extends ICategory {
    image?: string;
}

interface CategoryCardProps {
    category: CategoryWithImage;
    isSelected: boolean;
    onPress: (name: string) => void;
}

interface SectionHeaderProps {
    icon: string;
    title: string;
}

interface InterestSectionProps {
    title: string;
    icon: string;
    categories: CategoryWithImage[];
    selectedInterests: string[];
    onToggleInterest: (name: string) => void;
}

// Reusable Components
const SectionHeader: React.FC<SectionHeaderProps> = ({ icon, title }) => (
    <View style={styles.sectionHeader}>
        <MaterialIcons name={icon as any} size={20} color={COLORS.PRIMARY} style={styles.sectionIcon} />
        <Text style={styles.sectionTitle}>{title}</Text>
    </View>
);

const CategoryCard: React.FC<CategoryCardProps> = ({ category, isSelected, onPress }) => (
    <TouchableOpacity
        style={[styles.card, isSelected && styles.selectedCard]}
        onPress={() => onPress(category.name)}
        activeOpacity={0.8}
    >
        <View style={[styles.iconContainer, isSelected && styles.selectedIconContainer]}>
            {category.image ? (
                <Image
                    source={{ uri: category.image }}
                    style={[
                        styles.categoryImage,
                        isSelected && styles.selectedCategoryImage
                    ]}
                    resizeMode="contain"
                />
            ) : (
                <MaterialIcons
                    name="category"
                    size={26}
                    color={isSelected ? COLORS.WHITE : COLORS.PRIMARY}
                />
            )}
        </View>
        <Text
            style={[styles.cardText, isSelected && styles.selectedCardText]}
            numberOfLines={2}
        >
            {category.name}
        </Text>
        {isSelected && (
            <View style={styles.checkBadge}>
                <MaterialIcons name="check" size={16} color={COLORS.WHITE} />
            </View>
        )}
    </TouchableOpacity>
);

const InterestSection: React.FC<InterestSectionProps> = ({
    title,
    icon,
    categories,
    selectedInterests,
    onToggleInterest,
}) => {
    if (categories.length === 0) return null;

    return (
        <View style={styles.section}>
            <SectionHeader icon={icon} title={title} />
            <View style={styles.grid}>
                {categories.map((category) => (
                    <CategoryCard
                        key={category._id}
                        category={category}
                        isSelected={selectedInterests.includes(category.name)}
                        onPress={onToggleInterest}
                    />
                ))}
            </View>
        </View>
    );
};

// Main Component
export default function InterestSelectionScreen() {
    const navigation = useNavigation<any>();
    const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
    const [categories, setCategories] = useState<CategoryWithImage[]>([]);
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;
        session.getUser().then((u) => {
            if (mounted) setUser(u);
        });
        return () => { mounted = false; };
    }, []);

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = useCallback(async () => {
        try {
            setFetching(true);
            setError(null);
            const data = await categoryService.find();
            setCategories(data as unknown as CategoryWithImage[]);
        } catch (err) {
            console.error("Failed to fetch categories", err);
            setError("Failed to load categories. Please try again.");
        } finally {
            setFetching(false);
        }
    }, []);

    const toggleInterest = useCallback((interestName: string) => {
        setSelectedInterests((prev) =>
            prev.includes(interestName)
                ? prev.filter((i) => i !== interestName)
                : [...prev, interestName]
        );
    }, []);

    const handleContinue = useCallback(async () => {
        if (selectedInterests.length === 0) {
            Alert.alert(
                "Select Interests",
                "Please select at least one interest to continue.",
                [{ text: "OK" }]
            );
            return;
        }

        setLoading(true);
        try {
            const user = await session.getUser();
            if (!user) {
                Alert.alert("Error", "User session not found. Please sign in again.");
                return;
            }

            await api.put(`/users/${user._id}`, {
                interests: selectedInterests,
                onboardingCompleted: true,
            });

            await session.hasActiveSession(true);

            navigation.reset({
                index: 0,
                routes: [{ name: 'AppTabs' }],
            });
        } catch (err) {
            console.error("Failed to update interests", err);
            Alert.alert(
                "Error",
                "Failed to save interests. Please check your connection and try again.",
                [{ text: "OK" }]
            );
        } finally {
            setLoading(false);
        }
    }, [selectedInterests, navigation]);

    const filteredCategories = filterCategoriesForUser(categories, user);
    const storeCategories = filteredCategories.filter((c) => c.type === 'store');
    const productCategories = filteredCategories.filter((c) => c.type !== 'store');
    const hasCategories = filteredCategories.length > 0;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />

            {/* Header with Gradient - matches Auth theme */}
            <LinearGradient
                colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.header}
            >
                <SafeAreaView edges={['top']} style={styles.safeAreaContent}>
                    <View style={styles.headerContent}>
                        <View style={styles.headerTop}>
                            <TouchableOpacity
                                onPress={() => navigation.goBack()}
                                style={styles.backButton}
                                activeOpacity={0.7}
                            >
                                <MaterialIcons name="chevron-left" size={28} color={COLORS.WHITE} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.headerIconWrapper}>
                            <MaterialIcons name="favorite" size={32} color={COLORS.WHITE} />
                        </View>
                        <Text style={styles.headerTitle}>Pick Your Interests</Text>
                        <Text style={styles.headerSubtitle}>
                            Select topics you want to see more of. You can change this later.
                        </Text>
                    </View>
                </SafeAreaView>
            </LinearGradient>

            <View style={styles.mainContainer}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {fetching ? (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color={COLORS.PRIMARY} />
                            <Text style={styles.loadingText}>Loading topics...</Text>
                        </View>
                    ) : error ? (
                        <View style={styles.errorContainer}>
                            <MaterialIcons name="error-outline" size={48} color={COLORS.ERROR} />
                            <Text style={styles.errorText}>{error}</Text>
                            <TouchableOpacity
                                style={styles.retryButton}
                                onPress={fetchCategories}
                                activeOpacity={0.9}
                            >
                                <LinearGradient
                                    colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.retryButtonGradient}
                                >
                                    <Text style={styles.retryButtonText}>Try Again</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    ) : !hasCategories ? (
                        <View style={styles.emptyContainer}>
                            <MaterialIcons name="inbox" size={48} color={COLORS.TEXT_MUTED} />
                            <Text style={styles.emptyText}>No categories available</Text>
                            <Text style={styles.emptySubtext}>
                                Please check back later or contact support.
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.contentContainer}>
                            <View style={styles.firstSection}>
                                <InterestSection
                                    title="Store Interests"
                                    icon="store"
                                    categories={storeCategories}
                                    selectedInterests={selectedInterests}
                                    onToggleInterest={toggleInterest}
                                />
                            </View>
                            <View style={styles.secondSection}>
                                <InterestSection
                                    title="Product Interests"
                                    icon="shopping-bag"
                                    categories={productCategories}
                                    selectedInterests={selectedInterests}
                                    onToggleInterest={toggleInterest}
                                />
                            </View>
                        </View>
                    )}
                </ScrollView>

                <SafeAreaView edges={['bottom']} style={styles.footer}>
                    <TouchableOpacity
                        style={[styles.primaryButton, (loading || selectedInterests.length === 0) && styles.buttonDisabled]}
                        onPress={handleContinue}
                        disabled={loading || selectedInterests.length === 0}
                        activeOpacity={0.9}
                    >
                        <LinearGradient
                            colors={
                                selectedInterests.length > 0
                                    ? ['#8B5CF6', '#7C3AED', '#6D28D9']
                                    : [COLORS.DISABLED, COLORS.DISABLED_DARK]
                            }
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.gradientButton}
                        >
                            {loading ? (
                                <ActivityIndicator color={COLORS.WHITE} />
                            ) : (
                                <>
                                    <Text style={styles.primaryButtonText}>
                                        {selectedInterests.length > 0
                                            ? `Continue (${selectedInterests.length})`
                                            : 'Select at least one interest'}
                                    </Text>
                                    {selectedInterests.length > 0 && (
                                        <MaterialIcons
                                            name="arrow-forward"
                                            size={20}
                                            color={COLORS.WHITE}
                                            style={styles.buttonIcon}
                                        />
                                    )}
                                </>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </SafeAreaView>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.BACKGROUND,
    },
    header: {
        minHeight: 240,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        paddingBottom: SPACING.XL * 2,
    },
    safeAreaContent: {
        flex: 1,
        paddingHorizontal: SPACING.XL,
        paddingTop: SPACING.SM,
    },
    headerContent: {
        flex: 1,
        justifyContent: 'center',
    },
    headerTop: {
        flexDirection: 'row',
        marginBottom: SPACING.MD,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    headerIconWrapper: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.MD,
        alignSelf: 'center',
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: '800',
        color: COLORS.WHITE,
        marginBottom: SPACING.SM,
        marginTop: SPACING.XS,
        textAlign: 'center',
        letterSpacing: -0.5,
    },
    headerSubtitle: {
        fontSize: 15,
        color: 'rgba(255, 255, 255, 0.95)',
        textAlign: 'center',
        lineHeight: 22,
        paddingHorizontal: SPACING.MD,
        marginBottom: SPACING.XL,
    },
    mainContainer: {
        flex: 1,
        marginTop: SPACING.XL,
        marginHorizontal: SPACING.LG,
        backgroundColor: COLORS.BACKGROUND,
        borderRadius: 28,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 8,
        overflow: 'hidden',
    },
    scrollContent: {
        padding: SPACING.XL,
        paddingBottom: 240,
    },
    loadingContainer: {
        padding: 60,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        marginTop: SPACING.MD,
        color: COLORS.TEXT_MUTED,
        fontSize: 15,
        fontWeight: '500',
    },
    errorContainer: {
        padding: SPACING.XXL * 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    errorText: {
        marginTop: SPACING.MD,
        marginBottom: SPACING.LG,
        color: COLORS.ERROR,
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
    },
    retryButton: {
        borderRadius: 18,
        overflow: 'hidden',
        marginTop: SPACING.MD,
        shadowColor: '#8B5CF6',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 10,
    },
    retryButtonGradient: {
        paddingHorizontal: SPACING.XL,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    retryButtonText: {
        color: COLORS.WHITE,
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    emptyContainer: {
        padding: SPACING.XXL * 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        marginTop: SPACING.MD,
        color: COLORS.TEXT_PRIMARY,
        fontSize: 18,
        fontWeight: '600',
        textAlign: 'center',
    },
    emptySubtext: {
        marginTop: SPACING.SM,
        color: COLORS.TEXT_MUTED,
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
    },
    contentContainer: {
        flex: 1,
    },
    section: {
        marginBottom: SPACING.SM,
    },
    firstSection: {
        marginTop: SPACING.MD,
        marginBottom: SPACING.XS,
    },
    secondSection: {
        marginTop: 0,
        marginBottom: SPACING.XXL,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: SPACING.LG,
    },
    sectionIcon: {
        marginRight: SPACING.SM,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.TEXT_PRIMARY,
        letterSpacing: -0.3,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    card: {
        width: '47%',
        backgroundColor: COLORS.BACKGROUND_LIGHT,
        borderRadius: 24,
        padding: 18,
        marginBottom: SPACING.MD,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: COLORS.BORDER,
        position: 'relative',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
        minHeight: 140,
    },
    selectedCard: {
        borderColor: COLORS.PRIMARY,
        backgroundColor: COLORS.PRIMARY_BG,
        shadowColor: COLORS.PRIMARY,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 6,
    },
    iconContainer: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: COLORS.WHITE,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.SM,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 3,
        borderWidth: 1,
        borderColor: COLORS.BORDER_LIGHT,
    },
    selectedIconContainer: {
        backgroundColor: COLORS.PRIMARY,
        borderColor: COLORS.PRIMARY,
        shadowColor: COLORS.PRIMARY,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    categoryImage: {
        width: 28,
        height: 28,
        resizeMode: 'contain',
    },
    selectedCategoryImage: {
        tintColor: COLORS.WHITE,
    },
    cardText: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.TEXT_SECONDARY,
        textAlign: 'center',
        lineHeight: 20,
        width: '100%',
    },
    selectedCardText: {
        color: COLORS.PRIMARY,
        fontWeight: '700',
    },
    checkBadge: {
        position: 'absolute',
        top: 12,
        right: 12,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: COLORS.PRIMARY,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: COLORS.PRIMARY,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 4,
        elevation: 4,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: SPACING.LG,
        paddingTop: SPACING.MD,
        paddingBottom: SPACING.XL,
        backgroundColor: COLORS.BACKGROUND,
        borderTopWidth: 1,
        borderTopColor: COLORS.BORDER_LIGHT,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 8,
    },
    primaryButton: {
        borderRadius: 18,
        overflow: 'hidden',
        shadowColor: '#8B5CF6',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 10,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    gradientButton: {
        paddingVertical: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryButtonText: {
        color: COLORS.WHITE,
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    buttonIcon: {
        marginLeft: SPACING.XS,
    },
});
