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
import { session } from '../../services/sessionManager';
import { apiWithAuth as api } from '../../services';

const ITEM_HEIGHT = 80;
const CONTAINER_HEIGHT = 400;

// Theme Colors
const PURPLE_PRIMARY = '#7C3AED';
const PURPLE_LIGHT_TINT = 'rgba(124, 58, 237, 0.08)';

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
            <SafeAreaView style={styles.container}>
                <View style={[styles.content, { justifyContent: 'center', alignItems: 'center' }]}>
                    <MaterialIcons name="error-outline" size={80} color="#FF6B6B" />
                    <Text style={[styles.title, { marginTop: 20, color: '#FF6B6B' }]}>Access Denied</Text>
                    <Text style={[styles.subtitle, { textAlign: 'center', marginTop: 10, paddingHorizontal: 20 }]}>
                        You must be 18 years or older to use this platform.
                    </Text>
                    <TouchableOpacity
                        style={[styles.button, { marginTop: 40, backgroundColor: '#F5F5F5', position: 'relative', bottom: 0 }]}
                        onPress={() => {
                            setBlocked(false);
                            if (navigation.canGoBack()) {
                                navigation.goBack();
                            } else {
                                console.warn("Cannot go back: History empty.");
                                // Unblock to allow re-selection instead of dead end
                            }
                        }}
                    >
                        <Text style={[styles.buttonText, { color: '#333' }]}>Go Back</Text>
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
            outputRange: [0.6, 0.7, 1.2, 0.7, 0.6],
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
                { height: ITEM_HEIGHT, width, transform: [{ scale }], opacity }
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
                >
                    <MaterialIcons name="chevron-left" size={32} color="#1A1A1A" />
                </TouchableOpacity>
            </View>

            <View style={styles.content}>
                <Text style={styles.title}>Please tell us your{'\n'}current age</Text>

                <View style={[styles.pickerContainer, { width }]}>
                    {/* Highlight Box */}
                    <View style={[styles.highlightOverlay, { width: width * 0.9 }]} pointerEvents="none" />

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
                        contentContainerStyle={{
                            paddingVertical: (CONTAINER_HEIGHT - ITEM_HEIGHT) / 2
                        }}
                        initialNumToRender={20}
                        maxToRenderPerBatch={10}
                        windowSize={10}
                    />
                </View>

                <View style={styles.footer}>
                    <TouchableOpacity activeOpacity={0.8} style={styles.button} onPress={handleContinue}>
                        <Text style={styles.buttonText}>Continue →</Text>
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
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        zIndex: 10,
        height: 50,
    },
    iconButton: {
        padding: 5,
    },
    content: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    title: {
        fontSize: 30,
        fontWeight: '800',
        color: '#1A1A1A',
        textAlign: 'center',
        marginBottom: 40,
        lineHeight: 38,
        letterSpacing: 0.5,
    },
    pickerContainer: {
        height: CONTAINER_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        position: 'relative',
    },
    highlightOverlay: {
        position: 'absolute',
        height: ITEM_HEIGHT + 10,
        backgroundColor: PURPLE_LIGHT_TINT,
        borderRadius: 24,
        top: (CONTAINER_HEIGHT - (ITEM_HEIGHT + 10)) / 2,
    },
    itemContainer: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    ageText: {
        fontSize: 48,
        fontWeight: '800',
        textAlign: 'center',
        textAlignVertical: 'center',
        includeFontPadding: false,
        lineHeight: ITEM_HEIGHT,
        height: ITEM_HEIGHT,
    },
    footer: {
        width: '100%',
        position: 'absolute',
        bottom: 30,
        paddingHorizontal: 20,
    },
    button: {
        backgroundColor: PURPLE_PRIMARY,
        paddingVertical: 18,
        borderRadius: 30,
        width: '100%',
        alignItems: 'center',
        shadowColor: PURPLE_PRIMARY,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        lineHeight: 24,
    }
});
