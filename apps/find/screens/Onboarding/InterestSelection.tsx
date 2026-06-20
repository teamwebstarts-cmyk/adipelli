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
    Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { session } from '../../services/sessionManager';
import { apiWithAuth as api, categoryService } from '../../services';
import { filterCategoriesForUser } from '../../services/ageRestriction';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ICategory } from "@adipeli/shared-types/src/category";
import { FIGMA_COLORS, FIGMA_SHADOWS, FIGMA_RADII, FIGMA_LAYOUT } from '../../theme/figmaTheme';
import { FIGMA_FONT } from '../../theme/fonts';
import { useFigmaScale } from '../../hooks/useFigmaScale';
import { AUTH_ASSETS } from '../Auth/authAssets';
import { PRODUCT_CARD_LAYOUT, PRODUCT_CARD_SHADOW } from '../../components/product/productCardAssets';
import BackArrowIcon from '../../assets/icons/auth/sign-in/icon-back-arrow.svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Constants
const COLORS = {
    PRIMARY: '#fe5200',
    PRIMARY_MID: '#ff732e',
    PRIMARY_LIGHT: '#ff945e',
    PRIMARY_BG: 'rgba(254, 82, 0, 0.05)',
    PRIMARY_BG_DARK: 'rgba(254, 82, 0, 0.15)',
    TEXT_PRIMARY: '#111827',
    TEXT_SECONDARY: '#4B5563',
    TEXT_MUTED: '#9CA3AF',
    BORDER: '#E5E7EB',
    BORDER_LIGHT: '#F3F4F6',
    BACKGROUND: '#F8FAFC',
    CARD_BG: '#FFFFFF',
    DISABLED: '#D1D5DB',
    WHITE: '#FFFFFF',
    ERROR: '#EF4444',
    ERROR_BG: '#FEF2F2',
    GOLD: '#F59E0B',
} as const;

const SPACING = {
    XS: 6,
    SM: 10,
    MD: 14,
    LG: 18,
    XL: 22,
    XXL: 28,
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

interface InterestSectionProps {
    title: string;
    icon: string;
    accentColor: string;
    categories: CategoryWithImage[];
    selectedInterests: string[];
    onToggleInterest: (name: string) => void;
}

// Category Card — 3-column compact grid
const CategoryCard: React.FC<CategoryCardProps> = ({ category, isSelected, onPress }) => (
    <TouchableOpacity
        style={[styles.card, isSelected && styles.selectedCard]}
        onPress={() => onPress(category.name)}
        activeOpacity={0.75}
    >
        {isSelected && (
            <View style={styles.checkBadge}>
                <MaterialIcons name="check" size={10} color={COLORS.WHITE} />
            </View>
        )}
        <View style={[styles.iconContainer, isSelected && styles.selectedIconContainer]}>
            {category.image ? (
                <Image
                    source={{ uri: category.image }}
                    style={[styles.categoryImage, isSelected && styles.selectedCategoryImage]}
                    resizeMode="contain"
                />
            ) : (
                <MaterialIcons
                    name="category"
                    size={22}
                    color={isSelected ? COLORS.WHITE : COLORS.PRIMARY}
                />
            )}
        </View>
        <Text style={[styles.cardText, isSelected && styles.selectedCardText]} numberOfLines={2}>
            {category.name}
        </Text>
    </TouchableOpacity>
);

// Section with accent bar
const InterestSection: React.FC<InterestSectionProps> = ({
    title,
    icon,
    accentColor,
    categories,
    selectedInterests,
    onToggleInterest,
}) => {
    if (categories.length === 0) return null;

    const selectedInSection = categories.filter(c => selectedInterests.includes(c.name)).length;

    return (
        <View style={styles.section}>
            <View style={styles.sectionHeader}>
                <View style={[styles.sectionAccent, { backgroundColor: accentColor }]} />
                <View style={[styles.sectionIconCircle, { backgroundColor: accentColor + '18' }]}>
                    <MaterialIcons name={icon as any} size={16} color={accentColor} />
                </View>
                <Text style={styles.sectionTitle}>{title}</Text>
                {selectedInSection > 0 && (
                    <View style={[styles.sectionBadge, { backgroundColor: accentColor }]}>
                        <Text style={styles.sectionBadgeText}>{selectedInSection}</Text>
                    </View>
                )}
            </View>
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

// Selection counter pill
const SelectionPill: React.FC<{ count: number }> = ({ count }) => {
    if (count === 0) return null;
    return (
        <View style={styles.selectionPill}>
            <MaterialIcons name="favorite" size={12} color={COLORS.WHITE} />
            <Text style={styles.selectionPillText}>{count} selected</Text>
        </View>
    );
};

// Main Component
export default function InterestSelectionScreen() {
    const { u, sx } = useFigmaScale();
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
            if (mounted) {
                setUser(u);
                if (u?.interests && Array.isArray(u.interests)) {
                    setSelectedInterests(u.interests);
                }
            }
        });
        return () => { mounted = false; };
    }, []);

    useEffect(() => { fetchCategories(); }, []);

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
            const currentUser = await session.getUser();
            if (!currentUser) {
                Alert.alert("Error", "User session not found. Please sign in again.");
                return;
            }

            await api.put(`/users/${currentUser._id}`, {
                interests: selectedInterests,
                onboardingCompleted: true,
            });

            await session.refreshUser();
            await session.hasActiveSession(true);
            // New users land directly on AppTabs. We removed the
            // custom "Let Fyngo access your device" pre-prompt screen
            // entirely — location, camera, and photo-library
            // permissions are now requested on demand by the screens
            // that need them, using the default OS dialog. Asking
            // before the user has even reached the home screen felt
            // intrusive and was triggering the Android "device will
            // need user location accuracy" prompt on unrelated routes.
            navigation.reset({ index: 0, routes: [{ name: 'AppTabs' }] });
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
    const canContinue = selectedInterests.length > 0 && !loading;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

            <LinearGradient
                colors={[COLORS.PRIMARY, COLORS.PRIMARY_MID, COLORS.PRIMARY_LIGHT]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.header}
            >
                {/* Decorative circles */}
                <View style={styles.decorCircle1} />
                <View style={styles.decorCircle2} />
                <View style={styles.decorCircle3} />

                <SafeAreaView edges={['top']} style={styles.safeAreaContent}>
                    {/* Top row */}
                    <View style={styles.headerTopRow}>
                        <TouchableOpacity
                            onPress={() => navigation.goBack()}
                            style={{
                                width: u(35),
                                height: u(35),
                                borderRadius: u(10),
                                borderWidth: 1,
                                borderColor: '#ffe6d5',
                                backgroundColor: '#ffffff',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                            activeOpacity={0.7}
                        >
                            <BackArrowIcon width={u(12)} height={u(19.5)} />
                        </TouchableOpacity>

                        <SelectionPill count={selectedInterests.length} />
                    </View>

                    {/* Title block */}
                    <View style={styles.headerBody}>
                        <LinearGradient
                            colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.12)']}
                            style={styles.headerIconRing}
                        >
                            <MaterialIcons name="auto-awesome" size={30} color={COLORS.WHITE} />
                        </LinearGradient>

                        <Text style={styles.headerLabel}>PERSONALIZE YOUR FEED</Text>
                        <Text style={styles.headerTitle}>Pick Your Interests</Text>
                    </View>
                </SafeAreaView>
            </LinearGradient>

            {/* Content card */}
            <View style={styles.contentCard}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {fetching ? (
                        <View style={styles.centeredState}>
                            <View style={styles.stateIconCircle}>
                                <ActivityIndicator size="large" color={COLORS.PRIMARY} />
                            </View>
                            <Text style={styles.stateTitle}>Loading topics…</Text>
                            <Text style={styles.stateSubtitle}>Finding the best categories for you</Text>
                        </View>
                    ) : error ? (
                        <View style={styles.centeredState}>
                            <View style={[styles.stateIconCircle, styles.errorCircle]}>
                                <MaterialIcons name="wifi-off" size={32} color={COLORS.ERROR} />
                            </View>
                            <Text style={[styles.stateTitle, { color: COLORS.ERROR }]}>Connection issue</Text>
                            <Text style={styles.stateSubtitle}>{error}</Text>
                            <TouchableOpacity style={styles.retryBtn} onPress={fetchCategories} activeOpacity={0.85}>
                                <LinearGradient
                                    colors={[COLORS.PRIMARY, COLORS.PRIMARY_LIGHT]}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.retryBtnGradient}
                                >
                                    <MaterialIcons name="refresh" size={18} color={COLORS.WHITE} />
                                    <Text style={styles.retryBtnText}>Try Again</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    ) : !hasCategories ? (
                        <View style={styles.centeredState}>
                            <View style={styles.stateIconCircle}>
                                <MaterialIcons name="category" size={32} color={COLORS.TEXT_MUTED} />
                            </View>
                            <Text style={styles.stateTitle}>No categories yet</Text>
                            <Text style={styles.stateSubtitle}>Please check back later or contact support.</Text>
                        </View>
                    ) : (
                        <>
                            {storeCategories.length > 0 && (
                                <InterestSection
                                    title="Store Interests"
                                    icon="store"
                                    accentColor={COLORS.PRIMARY}
                                    categories={storeCategories}
                                    selectedInterests={selectedInterests}
                                    onToggleInterest={toggleInterest}
                                />
                            )}
                            {productCategories.length > 0 && (
                                <InterestSection
                                    title="Product Interests"
                                    icon="shopping-bag"
                                    accentColor={COLORS.PRIMARY}
                                    categories={productCategories}
                                    selectedInterests={selectedInterests}
                                    onToggleInterest={toggleInterest}
                                />
                            )}
                            <View style={styles.bottomPad} />
                        </>
                    )}
                </ScrollView>
            </View>

            {/* Footer CTA */}
            <SafeAreaView edges={['bottom']} style={styles.footer}>
                {selectedInterests.length === 0 && (
                    <Text style={styles.footerHint}>Tap topics above to get started</Text>
                )}
                <TouchableOpacity
                    style={[styles.ctaButton, !canContinue && styles.ctaButtonDisabled]}
                    onPress={handleContinue}
                    disabled={!canContinue}
                    activeOpacity={0.88}
                >
                    <LinearGradient
                        colors={canContinue
                            ? [COLORS.PRIMARY, COLORS.PRIMARY_MID, COLORS.PRIMARY_LIGHT]
                            : [COLORS.DISABLED, COLORS.DISABLED]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.ctaGradient}
                    >
                        {loading ? (
                            <ActivityIndicator color={COLORS.WHITE} size="small" />
                        ) : (
                            <>
                                {selectedInterests.length > 0 && (
                                    <View style={styles.ctaCountBubble}>
                                        <Text style={styles.ctaCountText}>{selectedInterests.length}</Text>
                                    </View>
                                )}
                                <Text style={styles.ctaText}>
                                    {selectedInterests.length > 0 ? 'Continue' : 'Select at least one'}
                                </Text>
                                {selectedInterests.length > 0 && (
                                    <MaterialIcons name="arrow-forward" size={20} color={COLORS.WHITE} />
                                )}
                            </>
                        )}
                    </LinearGradient>
                </TouchableOpacity>
            </SafeAreaView>
        </View>
    );
}

// paddingHorizontal (22*2=44) + 2 gaps between 3 columns (10*2=20)
const CARD_WIDTH = (SCREEN_WIDTH - 44 - 20) / 3;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.BACKGROUND,
    },

    // ─── Header ─────────────────────────────────────────────
    header: {
        paddingBottom: 40,
        overflow: 'hidden',
    },
    decorCircle1: {
        position: 'absolute',
        width: 220,
        height: 220,
        borderRadius: 110,
        backgroundColor: 'rgba(255,255,255,0.06)',
        top: -60,
        right: -60,
    },
    decorCircle2: {
        position: 'absolute',
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: 'rgba(255,255,255,0.05)',
        bottom: 10,
        left: -40,
    },
    decorCircle3: {
        position: 'absolute',
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255,255,255,0.07)',
        top: 60,
        left: SCREEN_WIDTH * 0.4,
    },
    safeAreaContent: {
        paddingHorizontal: SPACING.XL,
        paddingTop: SPACING.SM,
    },
    headerTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: SPACING.LG,
    },
    backButton: {
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
    },
    selectionPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(255,255,255,0.22)',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    selectionPillText: {
        color: COLORS.WHITE,
        fontSize: 12,
        fontFamily: FIGMA_FONT.semibold,
    },
    headerBody: {
        alignItems: 'center',
        paddingHorizontal: SPACING.LG,
    },
    headerIconRing: {
        width: 68,
        height: 68,
        borderRadius: 34,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.MD,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    headerLabel: {
        fontSize: 10,
        fontFamily: FIGMA_FONT.semibold,
        color: 'rgba(255,255,255,0.7)',
        letterSpacing: 2,
        marginBottom: 6,
    },
    headerTitle: {
        fontSize: 30,
        fontFamily: FIGMA_FONT.semibold,
        color: COLORS.WHITE,
        textAlign: 'center',
        letterSpacing: -0.5,
        marginBottom: SPACING.SM,
    },
    headerSubtitle: {
        fontSize: 14,
        fontFamily: FIGMA_FONT.regular,
        color: 'rgba(255,255,255,0.85)',
        textAlign: 'center',
        lineHeight: 21,
        paddingHorizontal: SPACING.MD,
    },

    // ─── Content Card ────────────────────────────────────────
    contentCard: {
        flex: 1,
        marginTop: -20,
        backgroundColor: COLORS.BACKGROUND,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 8,
        overflow: 'hidden',
    },
    scrollContent: {
        paddingHorizontal: SPACING.XL,
        paddingTop: SPACING.XL,
        paddingBottom: 110,
    },

    // ─── States ──────────────────────────────────────────────
    centeredState: {
        alignItems: 'center',
        paddingVertical: 60,
        gap: 10,
    },
    stateIconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: COLORS.BORDER_LIGHT,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6,
    },
    errorCircle: {
        backgroundColor: COLORS.ERROR_BG,
    },
    stateTitle: {
        fontSize: 18,
        fontFamily: FIGMA_FONT.semibold,
        color: COLORS.TEXT_PRIMARY,
    },
    stateSubtitle: {
        fontSize: 14,
        fontFamily: FIGMA_FONT.regular,
        color: COLORS.TEXT_MUTED,
        textAlign: 'center',
        lineHeight: 20,
        paddingHorizontal: SPACING.XXL,
    },
    retryBtn: {
        borderRadius: 14,
        overflow: 'hidden',
        marginTop: SPACING.MD,
        shadowColor: COLORS.PRIMARY,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    retryBtnGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: SPACING.XL,
        paddingVertical: 14,
    },
    retryBtnText: {
        color: COLORS.WHITE,
        fontSize: 15,
        fontFamily: FIGMA_FONT.semibold,
    },

    // ─── Section ─────────────────────────────────────────────
    section: {
        marginBottom: SPACING.XL,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: SPACING.MD,
        gap: 8,
    },
    sectionAccent: {
        width: 4,
        height: 20,
        borderRadius: 2,
    },
    sectionIconCircle: {
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sectionTitle: {
        flex: 1,
        fontSize: 17,
        fontFamily: FIGMA_FONT.semibold,
        color: COLORS.TEXT_PRIMARY,
        letterSpacing: -0.2,
    },
    sectionBadge: {
        minWidth: 22,
        height: 22,
        borderRadius: 11,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 6,
    },
    sectionBadgeText: {
        color: COLORS.WHITE,
        fontSize: 11,
        fontFamily: FIGMA_FONT.semibold,
    },

    // ─── Grid & Cards ─────────────────────────────────────────
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.SM,
    },
    card: {
        width: CARD_WIDTH,
        backgroundColor: COLORS.CARD_BG,
        borderRadius: PRODUCT_CARD_LAYOUT.radius,
        paddingVertical: 14,
        paddingHorizontal: 8,
        alignItems: 'center',
        borderWidth: PRODUCT_CARD_LAYOUT.borderWidth,
        borderColor: PRODUCT_CARD_LAYOUT.borderColor,
        position: 'relative',
        ...PRODUCT_CARD_SHADOW,
        minHeight: 110,
    },
    selectedCard: {
        borderColor: COLORS.PRIMARY,
        borderWidth: 2,
        backgroundColor: COLORS.WHITE,
        shadowColor: COLORS.PRIMARY,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 15,
        elevation: 4,
    },
    checkBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: COLORS.PRIMARY,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: COLORS.PRIMARY,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 3,
        elevation: 3,
    },
    iconContainer: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: COLORS.PRIMARY_BG,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        borderWidth: 1,
        borderColor: COLORS.PRIMARY_BG_DARK,
    },
    selectedIconContainer: {
        backgroundColor: COLORS.PRIMARY,
        borderColor: COLORS.PRIMARY_MID,
        shadowColor: COLORS.PRIMARY,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 4,
    },
    categoryImage: {
        width: 24,
        height: 24,
    },
    selectedCategoryImage: {
        tintColor: COLORS.WHITE,
    },
    cardText: {
        fontSize: 12,
        fontFamily: FIGMA_FONT.regular,
        color: COLORS.TEXT_SECONDARY,
        textAlign: 'center',
        lineHeight: 16,
    },
    selectedCardText: {
        color: COLORS.PRIMARY,
        fontFamily: FIGMA_FONT.semibold,
    },
    bottomPad: {
        height: 20,
    },

    // ─── Footer ──────────────────────────────────────────────
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: SPACING.XL,
        paddingTop: SPACING.SM,
        paddingBottom: SPACING.LG,
        backgroundColor: COLORS.BACKGROUND,
        borderTopWidth: 1,
        borderTopColor: COLORS.BORDER_LIGHT,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 10,
        alignItems: 'center',
        gap: 8,
    },
    footerHint: {
        fontSize: 13,
        color: COLORS.TEXT_MUTED,
        fontFamily: FIGMA_FONT.medium,
    },
    ctaButton: {
        width: '100%',
        height: FIGMA_LAYOUT.primaryButtonHeight,
        borderRadius: FIGMA_RADII.primaryButton,
        overflow: 'hidden',
        ...FIGMA_SHADOWS.primaryButtonGlow,
    },
    ctaButtonDisabled: {
        shadowOpacity: 0,
        elevation: 0,
    },
    ctaGradient: {
        height: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    ctaCountBubble: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    ctaCountText: {
        color: COLORS.WHITE,
        fontSize: 13,
        fontFamily: FIGMA_FONT.semibold,
    },
    ctaText: {
        color: COLORS.WHITE,
        fontSize: 17,
        fontFamily: FIGMA_FONT.semibold,
        letterSpacing: 0.2,
    },
});
