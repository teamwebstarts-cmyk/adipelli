import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Alert,
    Dimensions,
    StatusBar,
    Image
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { session } from '../../services/sessionManager';
import { apiWithAuth as api, categoryService } from '../../services';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ICategory } from "@adipeli/shared-types/src/category";

const { width } = Dimensions.get('window');

// Define local interface with image
interface CategoryWithImage extends ICategory {
    image?: string;
}

export default function InterestSelectionScreen() {
    const navigation = useNavigation<any>();
    const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
    const [categories, setCategories] = useState<CategoryWithImage[]>([]);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            const data = await categoryService.find();
            setCategories(data as unknown as CategoryWithImage[]);
        } catch (error) {
            console.error("Failed to fetch categories", error);
            // Fallback or retry? for now just log
        } finally {
            setFetching(false);
        }
    };

    const toggleInterest = (interestName: string) => {
        if (selectedInterests.includes(interestName)) {
            setSelectedInterests(selectedInterests.filter(i => i !== interestName));
        } else {
            setSelectedInterests([...selectedInterests, interestName]);
        }
    };

    const handleContinue = async () => {
        if (selectedInterests.length === 0) {
            Alert.alert("Select Interests", "Please select at least one interest to continue.");
            return;
        }

        setLoading(true);
        try {
            const user = await session.getUser();
            if (user) {
                // Update interests and mark onboarding as completed
                await api.put(`/users/${user._id}`, {
                    interests: selectedInterests,
                    onboardingCompleted: true
                });

                // Sync session to get latest onboarding status
                await session.hasActiveSession(true);

                // Navigate to Home (AppTabs)
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'AppTabs' }],
                });
            } else {
                Alert.alert("Error", "User session not found.");
            }

        } catch (error) {
            console.error("Failed to update interests", error);
            Alert.alert("Error", "Failed to save interests. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />

            {/* Header with Gradient */}
            <LinearGradient
                colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.header}
            >
                <SafeAreaView edges={['top']} style={{ flex: 1 }}>
                    <View style={styles.headerContent}>
                        <View style={styles.headerTop}>
                            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                                <Ionicons name="arrow-back" size={24} color="#8B5CF6" />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.headerTitle}>Pick your interests</Text>
                        <Text style={styles.headerSubtitle}>
                            Select topics you want to see more of.
                        </Text>
                    </View>
                </SafeAreaView>
            </LinearGradient>

            <View style={styles.mainContainer}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {fetching ? (
                        <View style={{ padding: 40, alignItems: 'center' }}>
                            <ActivityIndicator size="large" color="#8B5CF6" />
                            <Text style={{ marginTop: 10, color: '#64748B' }}>Loading topics...</Text>
                        </View>
                    ) : (
                        <View style={styles.contentContainer}>
                            {/* Store Categories Section */}
                            {categories.some(c => c.type === 'store') && (
                                <View style={styles.section}>
                                    <Text style={styles.sectionTitle}>Store Interests</Text>
                                    <View style={styles.grid}>
                                        {categories.filter(c => c.type === 'store').map((category) => (
                                            <TouchableOpacity
                                                key={category._id}
                                                style={[
                                                    styles.card,
                                                    selectedInterests.includes(category.name) && styles.selectedCard
                                                ]}
                                                onPress={() => toggleInterest(category.name)}
                                                activeOpacity={0.7}
                                            >
                                                <View style={[
                                                    styles.iconContainer,
                                                    selectedInterests.includes(category.name) && styles.selectedIconContainer
                                                ]}>
                                                    {category.image ? (
                                                        <Image
                                                            source={{ uri: category.image }}
                                                            style={[
                                                                styles.categoryImage,
                                                                selectedInterests.includes(category.name) && { tintColor: '#FFFFFF' }
                                                            ]}
                                                        />
                                                    ) : (
                                                        <Ionicons
                                                            name="pricetag" // Default icon if no image
                                                            size={24}
                                                            color={selectedInterests.includes(category.name) ? '#FFF' : '#8B5CF6'}
                                                        />
                                                    )}
                                                </View>
                                                <Text style={[
                                                    styles.cardText,
                                                    selectedInterests.includes(category.name) && styles.selectedCardText
                                                ]} numberOfLines={1}>
                                                    {category.name}
                                                </Text>

                                                {selectedInterests.includes(category.name) && (
                                                    <View style={styles.checkBadge}>
                                                        <Ionicons name="checkmark" size={12} color="#FFF" />
                                                    </View>
                                                )}
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            )}

                            {/* Product Categories Section */}
                            {categories.some(c => c.type !== 'store') && (
                                <View style={styles.section}>
                                    <Text style={styles.sectionTitle}>Product Interests</Text>
                                    <View style={styles.grid}>
                                        {categories.filter(c => c.type !== 'store').map((category) => (
                                            <TouchableOpacity
                                                key={category._id}
                                                style={[
                                                    styles.card,
                                                    selectedInterests.includes(category.name) && styles.selectedCard
                                                ]}
                                                onPress={() => toggleInterest(category.name)}
                                                activeOpacity={0.7}
                                            >
                                                <View style={[
                                                    styles.iconContainer,
                                                    selectedInterests.includes(category.name) && styles.selectedIconContainer
                                                ]}>
                                                    {category.image ? (
                                                        <Image
                                                            source={{ uri: category.image }}
                                                            style={[
                                                                styles.categoryImage,
                                                                selectedInterests.includes(category.name) && { tintColor: '#FFFFFF' }
                                                            ]}
                                                        />
                                                    ) : (
                                                        <Ionicons
                                                            name="pricetag" // Default icon if no image
                                                            size={24}
                                                            color={selectedInterests.includes(category.name) ? '#FFF' : '#8B5CF6'}
                                                        />
                                                    )}
                                                </View>
                                                <Text style={[
                                                    styles.cardText,
                                                    selectedInterests.includes(category.name) && styles.selectedCardText
                                                ]} numberOfLines={1}>
                                                    {category.name}
                                                </Text>

                                                {selectedInterests.includes(category.name) && (
                                                    <View style={styles.checkBadge}>
                                                        <Ionicons name="checkmark" size={12} color="#FFF" />
                                                    </View>
                                                )}
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            )}
                        </View>
                    )}
                </ScrollView>

                <View style={styles.footer}>
                    <TouchableOpacity
                        style={[styles.primaryButton, loading && styles.buttonDisabled]}
                        onPress={handleContinue}
                        disabled={loading}
                    >
                        <LinearGradient
                            colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.gradientButton}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFF" />
                            ) : (
                                <Text style={styles.primaryButtonText}>Continue</Text>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        height: 180,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        paddingHorizontal: 24,
    },
    headerContent: {
        flex: 1,
        paddingBottom: 20,
    },
    headerTop: {
        flexDirection: 'row',
        marginBottom: 10,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    headerTitle: {
        fontSize: 30,
        fontWeight: '800',
        color: '#FFFFFF',
        marginBottom: 6,
    },
    headerSubtitle: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.9)',
    },
    mainContainer: {
        flex: 1,
        marginTop: -30,
        marginHorizontal: 16,
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 5,
        marginBottom: 20,
        overflow: 'hidden',
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 100, // Space for footer
    },
    contentContainer: {
        flex: 1,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 16,
        marginLeft: 4,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 12,
    },
    card: {
        width: '47%',
        backgroundColor: '#F8FAFC',
        borderRadius: 20,
        padding: 16,
        marginBottom: 0, // Handled by gap
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#E2E8F0',
        position: 'relative',
    },
    selectedCard: {
        borderColor: '#8B5CF6',
        backgroundColor: '#F3E8FF',
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    selectedIconContainer: {
        backgroundColor: '#8B5CF6',
    },
    categoryImage: {
        width: 24,
        height: 24,
        resizeMode: 'contain',
    },
    cardText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#475569',
        textAlign: 'center',
    },
    selectedCardText: {
        color: '#7C3AED',
        fontWeight: '700',
    },
    checkBadge: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#8B5CF6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    primaryButton: {
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: "#8B5CF6",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    gradientButton: {
        paddingVertical: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryButtonText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold',
        letterSpacing: 0.5,
    },
});
