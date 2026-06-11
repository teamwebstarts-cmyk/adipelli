import React, { useEffect, useState, useRef } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Dimensions,
    Platform,
    Easing,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export type AlertType = 'success' | 'error' | 'warning' | 'info' | 'confirm';

interface CustomAlertProps {
    visible: boolean;
    title: string;
    message: string;
    type?: AlertType;
    onClose: () => void;
    onConfirm?: () => void;
    confirmText?: string;
    cancelText?: string;
}

const { width } = Dimensions.get('window');

const CustomAlert: React.FC<CustomAlertProps> = ({
    visible,
    title,
    message,
    type = 'info',
    onClose,
    onConfirm,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
}) => {
    const [showModal, setShowModal] = useState(visible);
    const scaleValue = useRef(new Animated.Value(0)).current;
    const opacityValue = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            setShowModal(true);
            Animated.parallel([
                Animated.spring(scaleValue, {
                    toValue: 1,
                    useNativeDriver: true,
                    damping: 12,
                    mass: 0.8,
                    stiffness: 150,
                }),
                Animated.timing(opacityValue, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(scaleValue, {
                    toValue: 0.8,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityValue, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start(() => setShowModal(false));
        }
    }, [visible]);

    if (!showModal) return null;

    const getIconConfig = () => {
        switch (type) {
            case 'success':
                return {
                    name: 'checkmark-circle',
                    colors: ['#34D399', '#10B981'] as const,
                    iconColor: '#FFFFFF'
                };
            case 'error':
                return {
                    name: 'alert-circle',
                    colors: ['#F87171', '#EF4444'] as const,
                    iconColor: '#FFFFFF'
                };
            case 'warning':
                return {
                    name: 'warning',
                    colors: ['#FBBF24', '#F59E0B'] as const,
                    iconColor: '#FFFFFF'
                };
            case 'confirm':
                return {
                    name: 'help',
                    colors: ['#15803d', '#166534'] as const,
                    iconColor: '#FFFFFF'
                };
            default:
                return {
                    name: 'information',
                    colors: ['#60A5FA', '#3B82F6'] as const,
                    iconColor: '#FFFFFF'
                };
        }
    };

    const iconConfig = getIconConfig();

    const renderButtons = () => {
        if (type === 'confirm') {
            return (
                <View style={styles.buttonContainer}>
                    <TouchableOpacity
                        style={[styles.button, styles.cancelButton]}
                        onPress={onClose}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.cancelButtonText}>{cancelText}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.button, styles.confirmButtonWrapper]}
                        onPress={() => {
                            if (onConfirm) {
                                onConfirm();
                                // Don't call onClose - let the callback handle closing (e.g. performUpdateContact)
                            } else {
                                onClose();
                            }
                        }}
                        activeOpacity={0.9}
                    >
                        <LinearGradient
                            colors={['#166534', '#15803d']}
                            style={styles.gradientButton}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                        >
                            <Text style={styles.confirmButtonText}>{confirmText}</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            );
        }

        return (
            <TouchableOpacity
                style={styles.singleButton}
                onPress={onClose}
                activeOpacity={0.9}
            >
                <LinearGradient
                    colors={
                        type === 'error' ? ['#EF4444', '#DC2626'] :
                            type === 'success' ? ['#10B981', '#059669'] :
                                ['#166534', '#15803d']
                    }
                    style={styles.gradientButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                    <Text style={styles.confirmButtonText}>OK</Text>
                </LinearGradient>
            </TouchableOpacity>
        );
    };

    return (
        <Modal
            transparent
            visible={showModal}
            animationType="none"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />

                <Animated.View
                    style={[
                        styles.alertContainer,
                        {
                            transform: [{ scale: scaleValue }],
                            opacity: opacityValue,
                        },
                    ]}
                >
                    {/* Decorative Top Gradient Border */}
                    <LinearGradient
                        colors={iconConfig.colors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.topBorder}
                    />

                    <View style={styles.contentContainer}>
                        <LinearGradient
                            colors={iconConfig.colors}
                            style={styles.iconContainer}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                        >
                            <Ionicons name={iconConfig.name as any} size={36} color={iconConfig.iconColor} />
                        </LinearGradient>

                        <Text style={styles.title}>{title}</Text>
                        <Text style={styles.message}>{message}</Text>

                        {renderButtons()}
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    alertContainer: {
        width: Math.min(width - 60, 360),
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        overflow: 'hidden',
        elevation: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
    },
    topBorder: {
        height: 6,
        width: '100%',
    },
    contentContainer: {
        padding: 24,
        alignItems: 'center',
    },
    iconContainer: {
        width: 72,
        height: 72,
        borderRadius: 36,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
    },
    title: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1F2937',
        marginBottom: 10,
        textAlign: 'center',
        letterSpacing: 0.5,
    },
    message: {
        fontSize: 15,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 28,
        lineHeight: 22,
        fontWeight: '500',
    },
    buttonContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        gap: 16,
    },
    singleButton: {
        width: '100%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 5,
    },
    button: {
        flex: 1,
        height: 50,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    confirmButtonWrapper: {
        shadowColor: '#15803d',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    cancelButton: {
        backgroundColor: '#F3F4F6',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    gradientButton: {
        width: '100%',
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 16,
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#4B5563',
    },
    confirmButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFFFFF',
        letterSpacing: 0.5,
    },
});

export default CustomAlert;
