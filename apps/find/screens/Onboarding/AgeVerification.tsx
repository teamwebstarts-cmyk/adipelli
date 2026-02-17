import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    FlatList,
    Alert,
    Animated,
    Vibration,
    Platform,
    useWindowDimensions,
    BackHandler,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { session } from '../../services/sessionManager';
import { apiWithAuth as api } from '../../services';

const ITEM_HEIGHT = 80;
const CONTAINER_HEIGHT = 400;

// Theme Colors
const PURPLE_PRIMARY = '#7C3AED';
const PURPLE_SECONDARY = '#8B5CF6';
const PURPLE_LIGHT_TINT = 'rgba(124, 58, 237, 0.18)';
const PURPLE_MEDIUM_TINT = 'rgba(124, 58, 237, 0.25)';
const PURPLE_ULTRA_LIGHT = 'rgba(124, 58, 237, 0.05)';
const BACKGROUND_GRADIENT = ['#FAFAFA', '#FFFFFF', '#F8F9FF'];

export default function AgeVerificationScreen() {
    const navigation = useNavigation<any>();
    const { width } = useWindowDimensions();
    const [selectedAge, setSelectedAge] = useState(19);
    const [blocked, setBlocked] = useState(false);

    // Create animated value for scroll position
    const scrollY = useRef(new Animated.Value(0)).current;

    const ages = Array.from({ length: 100 }, (_, i) => i + 1); // 1 to 100
    const flatListRef = useRef<FlatList>(null);

    // Initial index (Age 19 is at index 18)
    const initialIndex = 18;

    // Set initial animated value immediately
    useEffect(() => {
        scrollY.setValue(initialIndex * ITEM_HEIGHT);
    }, []);

    // Handle Android Hardware Back Button
    useFocusEffect(
        useCallback(() => {
            const onBackPress = () => {
                if (navigation.canGoBack()) {
                    navigation.goBack();
                    return true;
                }
                return true;
            };

            const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);

            return () => subscription.remove();
        }, [navigation])
    );

    const handleScroll = Animated.event(
        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
        {
            useNativeDriver: true,
            listener: (event: any) => {
                const offsetY = event.nativeEvent.contentOffset.y;
                const index = Math.round(offsetY / ITEM_HEIGHT);
                if (index >= 0 && index < ages.length) {
                    const newAge = ages[index];
                    if (newAge !== selectedAge) {
                        setSelectedAge(newAge);
                        if (Platform.OS === 'ios') {
                            Vibration.vibrate([0, 1]);
                        }
                    }
                }
            }
        }
    );

    const handleMomentumScrollEnd = (event: any) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        const index = Math.round(offsetY / ITEM_HEIGHT);
        if (index >= 0 && index < ages.length) {
            const newAge = ages[index];
            setSelectedAge(newAge);
        }
    };

    const handleContinue = async () => {
        if (selectedAge < 18) {
            setBlocked(true);
            return;
        }

        // Show warning for 18+ before proceeding
        Alert.alert(
            'Age confirmation',
            'You must be 18 years or older to use this platform. By continuing, you confirm that the age you provided is accurate and that you meet this requirement. Providing false information may result in account restriction.',
            [
                { text: 'Go back', style: 'cancel', onPress: () => {} },
                {
                    text: 'I confirm I am 18+',
                    onPress: confirmAgeAndContinue,
                },
            ]
        );
    };

    const confirmAgeAndContinue = async () => {
        try {
            const user = await session.getUser();
            if (user) {
                await api.put(`/users/${user._id}`, { age: selectedAge });
                navigation.navigate('InterestSelection');
            } else {
                Alert.alert("Error", "User session not found.");
            }
        } catch (error) {
            console.error("Failed to update age", error);
            Alert.alert("Error", "Failed to save age. Please try again.");
        }
    };

    const scrollToIndexFailed = (info: { index: number; highestMeasuredFrameIndex: number; averageItemLength: number }) => {
        const wait = new Promise(resolve => setTimeout(resolve, 100));
        wait.then(() => {
            flatListRef.current?.scrollToIndex({ index: info.index, animated: false });
        });
    };

    if (blocked) {
        return (
            <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => {
                            setBlocked(false);
                            if (navigation.canGoBack()) {
                                navigation.goBack();
                            }
                        }}
                        style={styles.iconButton}
                        activeOpacity={0.7}
                    >
                        <View style={styles.backButtonContainer}>
                            <MaterialIcons name="chevron-left" size={28} color="#1A1A1A" />
                        </View>
                    </TouchableOpacity>
                </View>
                
                <View style={styles.blockedContent}>
                    <View style={styles.errorIconContainer}>
                        <View style={styles.errorIconCircle}>
                            <MaterialIcons name="block" size={48} color="#FF6B6B" />
                        </View>
                    </View>
                    
                    <Text style={styles.blockedTitle}>Access restricted</Text>
                    
                    <View style={styles.blockedMessageContainer}>
                        <MaterialIcons name="info-outline" size={20} color="#666666" style={styles.infoIcon} />
                        <Text style={styles.blockedSubtitle}>
                            You must be 18 years or older to use this platform. Users under 18 cannot create an account or access the app. We're committed to responsible access and a safe environment for all users.
                        </Text>
                    </View>
                    
                    <TouchableOpacity
                        style={styles.blockedButton}
                        onPress={() => {
                            setBlocked(false);
                            if (navigation.canGoBack()) {
                                navigation.goBack();
                            } else {
                                console.warn("Cannot go back: History empty.");
                            }
                        }}
                        activeOpacity={0.8}
                    >
                        <MaterialIcons name="arrow-back" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                        <Text style={styles.blockedButtonText}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        )
    }

    const renderItem = ({ item, index }: { item: number; index: number }) => {
        const inputRange = [
            (index - 2) * ITEM_HEIGHT,
            (index - 1) * ITEM_HEIGHT,
            index * ITEM_HEIGHT,
            (index + 1) * ITEM_HEIGHT,
            (index + 2) * ITEM_HEIGHT
        ];

        const scale = scrollY.interpolate({
            inputRange,
            outputRange: [0.75, 0.85, 1.15, 0.85, 0.75],
            extrapolate: 'clamp',
        });

        const opacity = scrollY.interpolate({
            inputRange,
            outputRange: [0.3, 0.5, 1, 0.5, 0.3],
            extrapolate: 'clamp',
        });

        const color = scrollY.interpolate({
            inputRange,
            // Darker grey for inactive, Purple for active
            outputRange: ['#BBBBBB', '#888888', PURPLE_PRIMARY, '#888888', '#BBBBBB'],
            extrapolate: 'clamp',
        });

        return (
            <Animated.View style={[
                styles.itemContainer,
                { height: ITEM_HEIGHT, transform: [{ scale }], opacity }
            ]}>
                <Animated.Text style={[styles.ageText, { color }]}>
                    {item}
                </Animated.Text>
            </Animated.View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => {
                            if (navigation.canGoBack()) {
                                navigation.goBack();
                            }
                        }}
                        style={[styles.iconButton, { opacity: navigation.canGoBack() ? 1 : 0 }]}
                        disabled={!navigation.canGoBack()}
                        activeOpacity={0.7}
                    >
                        <View style={styles.backButtonContainer}>
                            <MaterialIcons name="chevron-left" size={28} color="#1A1A1A" />
                        </View>
                    </TouchableOpacity>
                </View>

                <View style={styles.content}>
                    <View style={styles.titleContainer}>
                        <View style={styles.iconWrapper}>
                            <MaterialIcons name="cake" size={32} color={PURPLE_PRIMARY} />
                        </View>
                        <Text style={styles.title}>Please tell us your{'\n'}current age</Text>
                        <Text style={styles.subtitle}>
                            This helps us provide you with the best experience
                        </Text>
                    </View>

                    <View style={styles.pickerWrapper}>
                        <View style={styles.pickerContainer}>
                            {/* Top Fade Gradient */}
                            <LinearGradient
                                colors={['rgba(255, 255, 255, 1)', 'rgba(255, 255, 255, 0)']}
                                style={styles.fadeGradientTop}
                                pointerEvents="none"
                            />

                            <Animated.FlatList
                                ref={flatListRef}
                                data={ages}
                                renderItem={renderItem}
                                keyExtractor={(item) => item.toString()}
                                showsVerticalScrollIndicator={false}
                                snapToInterval={ITEM_HEIGHT}
                                snapToAlignment="start"
                                decelerationRate="fast"
                                onScroll={handleScroll}
                                onMomentumScrollEnd={handleMomentumScrollEnd}
                                initialScrollIndex={initialIndex}
                                getItemLayout={(_, index) => (
                                    { length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index }
                                )}
                                onScrollToIndexFailed={scrollToIndexFailed}
                                contentContainerStyle={styles.flatListContent}
                                style={styles.flatList}
                                initialNumToRender={20}
                                maxToRenderPerBatch={10}
                                windowSize={10}
                            />

                            {/* Bottom Fade Gradient */}
                            <LinearGradient
                                colors={['rgba(255, 255, 255, 0)', 'rgba(255, 255, 255, 1)']}
                                style={styles.fadeGradientBottom}
                                pointerEvents="none"
                            />
                        </View>
                    </View>

                    <View style={styles.footer}>
                        <TouchableOpacity 
                            activeOpacity={0.85} 
                            style={styles.button} 
                            onPress={handleContinue}
                        >
                            <LinearGradient
                                colors={[PURPLE_PRIMARY, PURPLE_SECONDARY]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.buttonGradient}
                            >
                                <Text style={styles.buttonText}>Continue</Text>
                                <MaterialIcons name="arrow-forward" size={22} color="#FFFFFF" style={{ marginLeft: 8 }} />
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </View>
            </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 8,
        zIndex: 10,
        height: 56,
    },
    iconButton: {
        padding: 8,
    },
    backButtonContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    content: {
        flex: 1,
        width: '100%',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 120, // Space for footer button
    },
    titleContainer: {
        alignItems: 'center',
        marginBottom: 40,
        width: '100%',
    },
    iconWrapper: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: PURPLE_ULTRA_LIGHT,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 32,
        fontWeight: '800',
        color: '#1A1A1A',
        textAlign: 'center',
        marginBottom: 12,
        lineHeight: 40,
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: 15,
        color: '#666666',
        textAlign: 'center',
        lineHeight: 22,
        paddingHorizontal: 20,
        fontWeight: '400',
    },
    pickerWrapper: {
        width: '100%',
        alignItems: 'center',
        marginBottom: 24,
    },
    pickerContainer: {
        height: CONTAINER_HEIGHT,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    flatList: {
        width: '100%',
    },
    flatListContent: {
        paddingVertical: (CONTAINER_HEIGHT - ITEM_HEIGHT) / 2,
        alignItems: 'center',
    },
    fadeGradientTop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 100,
        zIndex: 1,
        pointerEvents: 'none',
    },
    fadeGradientBottom: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 100,
        zIndex: 1,
        pointerEvents: 'none',
    },
    itemContainer: {
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    ageText: {
        fontSize: 52,
        fontWeight: '800',
        textAlign: 'center',
        textAlignVertical: 'center',
        includeFontPadding: false,
        lineHeight: ITEM_HEIGHT,
        height: ITEM_HEIGHT,
        letterSpacing: -1,
    },
    footer: {
        position: 'absolute',
        bottom: 40,
        left: 24,
        right: 24,
        alignItems: 'stretch',
    },
    button: {
        borderRadius: 30,
        width: '100%',
        overflow: 'hidden',
        shadowColor: PURPLE_PRIMARY,
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 12,
    },
    buttonGradient: {
        paddingVertical: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    buttonSecondary: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1.5,
        borderColor: '#E5E5E5',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    errorIconContainer: {
        alignItems: 'center',
        marginBottom: 32,
    },
    errorIconCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(255, 107, 107, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: 'rgba(255, 107, 107, 0.2)',
    },
    blockedContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
        paddingTop: 20,
        paddingBottom: 40,
    },
    blockedTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: '#1A1A1A',
        textAlign: 'center',
        marginBottom: 24,
        letterSpacing: -0.5,
    },
    blockedMessageContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: '#F8F9FA',
        borderRadius: 16,
        padding: 20,
        marginBottom: 32,
        width: '100%',
    },
    infoIcon: {
        marginRight: 12,
        marginTop: 2,
    },
    blockedSubtitle: {
        fontSize: 15,
        color: '#666666',
        textAlign: 'left',
        lineHeight: 22,
        flex: 1,
        fontWeight: '400',
    },
    blockedButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: PURPLE_PRIMARY,
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 30,
        width: '100%',
        shadowColor: PURPLE_PRIMARY,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    blockedButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});
