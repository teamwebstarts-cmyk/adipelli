import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  Animated,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export interface SessionConflictInfo {
  existingSession?: {
    device?: {
      ip?: string;
      userAgent?: string;
      deviceId?: string;
      deviceName?: string;
      devicePlatform?: string;
      deviceModel?: string;
      deviceOS?: string;
    };
    deviceId?: string;
    createdAt?: string;
    expireAt?: string;
    lastSeenAt?: string;
  };
  userId?: string;
  description?: string;
}

interface SessionConflictDialogProps {
  visible: boolean;
  sessionInfo: SessionConflictInfo | null;
  onContinueHere: () => void;
  onStayLoggedIn: () => void;
  isLoading?: boolean;
}

const SessionConflictDialog: React.FC<SessionConflictDialogProps> = ({
  visible,
  sessionInfo,
  onContinueHere,
  onStayLoggedIn,
  isLoading = false,
}) => {
  const [scaleAnim] = useState(new Animated.Value(0.8));
  const [fadeAnim] = useState(new Animated.Value(0));

  React.useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0.8);
      fadeAnim.setValue(0);
    }
  }, [visible]);

  // Parse device info for display
  const getDeviceInfo = () => {
    if (!sessionInfo?.existingSession) {
      return null;
    }

    const session = sessionInfo.existingSession;
    const device = session.device;
    const deviceId = device?.deviceId || session.deviceId;
    
    // Use the deviceName from custom headers, or fallback to parsing userAgent
    let deviceName = device?.deviceName || '';
    
    if (!deviceName && device?.devicePlatform) {
      // Fallback: use platform info
      const platform = device.devicePlatform;
      if (platform === 'ios') deviceName = 'iPhone/iPad';
      else if (platform === 'android') deviceName = 'Android Device';
      else if (platform === 'web') deviceName = 'Web Browser';
      else deviceName = platform;
      
      if (device.deviceOS) {
        deviceName += ` (${device.deviceOS})`;
      }
    }
    
    if (!deviceName && device?.userAgent) {
      // Fallback: try to parse the user agent
      const userAgent = device.userAgent;
      if (userAgent.includes('iPhone')) deviceName = 'iPhone';
      else if (userAgent.includes('iPad')) deviceName = 'iPad';
      else if (userAgent.includes('Android')) deviceName = 'Android Device';
      else if (userAgent.includes('Windows')) deviceName = 'Windows PC';
      else if (userAgent.includes('Mac')) deviceName = 'Mac';
      else if (userAgent.includes('Linux')) deviceName = 'Linux Device';
    }
    
    // Final fallback
    if (!deviceName) {
      deviceName = 'Another Device';
    }

    // Format the last seen time
    let lastSeen = '';
    const lastSeenDate = session.lastSeenAt || session.createdAt;
    if (lastSeenDate) {
      try {
        const date = new Date(lastSeenDate);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 1) {
          lastSeen = 'Just now';
        } else if (diffMins < 60) {
          lastSeen = `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        } else if (diffHours < 24) {
          lastSeen = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        } else {
          lastSeen = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
        }
      } catch (e) {
        lastSeen = '';
      }
    }

    return { deviceName, lastSeen, deviceId };
  };

  const deviceInfo = getDeviceInfo();

  return (
    <Modal transparent visible={visible} animationType="none">
      <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
        <Animated.View
          style={[
            styles.dialogContainer,
            { transform: [{ scale: scaleAnim }] },
          ]}
        >
          {/* Header Icon */}
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={['#F59E0B', '#D97706']}
              style={styles.iconGradient}
            >
              <Ionicons name="warning" size={32} color="#FFFFFF" />
            </LinearGradient>
          </View>

          {/* Title */}
          <Text style={styles.title}>Already Logged In</Text>

          {/* Description */}
          <Text style={styles.description}>
            {sessionInfo?.description || 
              'Your account is currently logged in on another device.'}
          </Text>

          {/* Device Info Card */}
          {deviceInfo && (
            <View style={styles.deviceCard}>
              <View style={styles.deviceIconContainer}>
                <Ionicons name="phone-portrait-outline" size={24} color="#15803d" />
              </View>
              <View style={styles.deviceInfo}>
                <Text style={styles.deviceName}>{deviceInfo.deviceName}</Text>
                {deviceInfo.lastSeen && (
                  <Text style={styles.lastSeen}>Last active: {deviceInfo.lastSeen}</Text>
                )}
              </View>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            {/* Stay Logged In (Cancel) Button */}
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onStayLoggedIn}
              disabled={isLoading}
            >
              <Text style={styles.cancelButtonText}>Keep Other Session</Text>
            </TouchableOpacity>

            {/* Continue Here (Force Login) Button */}
            <TouchableOpacity
              style={[styles.primaryButton, isLoading && styles.buttonDisabled]}
              onPress={onContinueHere}
              disabled={isLoading}
            >
              <LinearGradient
                colors={['#15803d', '#166534']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryButtonGradient}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="log-in-outline" size={18} color="#FFFFFF" style={styles.buttonIcon} />
                    <Text style={styles.primaryButtonText}>Login Here</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Helper Text */}
          <Text style={styles.helperText}>
            Choosing "Login Here" will end your session on the other device.
          </Text>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialogContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: width - 48,
    maxWidth: 380,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  iconContainer: {
    marginBottom: 16,
  },
  iconGradient: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  deviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    marginBottom: 24,
  },
  deviceIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#dcfce7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  lastSeen: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  buttonContainer: {
    width: '100%',
    gap: 12,
  },
  cancelButton: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  primaryButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  primaryButtonGradient: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: 8,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  helperText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 16,
    paddingHorizontal: 8,
  },
});

export default SessionConflictDialog;
