import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  BackHandler,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import FigmaBottomSheetModal from '../FigmaBottomSheetModal';
import { FigmaPrimaryButtonFill } from '../FigmaPrimaryButtonFill';

const FIGMA_W = 428;

const P = {
  green: '#083b30',
  greenLight: '#04c129',
  deviceBorder: '#04c129',
  deviceIconBg: 'rgba(4,193,41,0.06)',
  deviceName: '#1b1b1b',
  lastSeen: '#9f9e9e',
  warningRing: 'rgba(8,59,48,0.1)',
  warningYellow: '#ffc508',
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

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

function getDeviceInfo(sessionInfo: SessionConflictInfo | null) {
  if (!sessionInfo?.existingSession) {
    return null;
  }

  const session = sessionInfo.existingSession;
  const device = session.device;
  const deviceId = device?.deviceId || session.deviceId;

  let deviceName = device?.deviceName || '';

  if (!deviceName && device?.devicePlatform) {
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
    const userAgent = device.userAgent;
    if (userAgent.includes('iPhone')) deviceName = 'iPhone';
    else if (userAgent.includes('iPad')) deviceName = 'iPad';
    else if (userAgent.includes('Android')) deviceName = 'Android Device';
    else if (userAgent.includes('Windows')) deviceName = 'Windows PC';
    else if (userAgent.includes('Mac')) deviceName = 'Mac';
    else if (userAgent.includes('Linux')) deviceName = 'Linux Device';
  }

  if (!deviceName) {
    deviceName = 'Another Device';
  }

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
    } catch {
      lastSeen = '';
    }
  }

  return { deviceName, lastSeen, deviceId };
}

const SessionConflictDialog: React.FC<SessionConflictDialogProps> = ({
  visible,
  sessionInfo,
  onContinueHere,
  onStayLoggedIn,
  isLoading = false,
}) => {
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_W;
  const deviceInfo = getDeviceInfo(sessionInfo);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!isLoading) {
        onStayLoggedIn();
      }
      return true;
    });
    return () => sub.remove();
  }, [visible, isLoading, onStayLoggedIn]);

  const description =
    sessionInfo?.description ||
    'You are already logged in on another device. Choose an option to continue.';

  const outerIcon = u(74.981, sx);
  const innerIcon = u(57.84, sx);

  return (
    <FigmaBottomSheetModal
      visible={visible}
      onRequestClose={onStayLoggedIn}
      dismissOnBackdrop={!isLoading}
      title="Already Logged In"
      message={description}
      minHeight={u(485.216, sx)}
      leading={
        <View
          style={{
            alignItems: 'center',
            marginTop: u(8, sx),
            marginBottom: u(4, sx),
          }}
        >
          <View
            style={{
              width: outerIcon,
              height: outerIcon,
              borderRadius: outerIcon / 2,
              backgroundColor: P.warningRing,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: innerIcon,
                height: innerIcon,
                borderRadius: innerIcon / 2,
                backgroundColor: P.green,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="warning" size={u(28, sx)} color={P.warningYellow} />
            </View>
          </View>
        </View>
      }
      hideActions
      contentContainerStyle={{ alignItems: 'stretch' }}
    >
      {deviceInfo ? (
        <View
          style={[
            styles.deviceCard,
            {
              marginTop: u(20, sx),
              borderRadius: u(10, sx),
              paddingVertical: u(10, sx),
              paddingHorizontal: u(12, sx),
              minHeight: u(80.938, sx),
            },
          ]}
        >
          <View
            style={[
              styles.deviceIconWrap,
              {
                width: u(60, sx),
                height: u(60.94, sx),
                borderRadius: u(11, sx),
                marginRight: u(12, sx),
              },
            ]}
          >
            <Ionicons name="phone-portrait-outline" size={u(24, sx)} color={P.greenLight} />
          </View>
          <View style={styles.deviceTextCol}>
            <Text
              style={[
                styles.deviceName,
                { fontSize: u(16, sx), lineHeight: u(20, sx) },
              ]}
              numberOfLines={2}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              {deviceInfo.deviceName}
            </Text>
            {deviceInfo.lastSeen ? (
              <Text
                style={[
                  styles.lastSeen,
                  { fontSize: u(14, sx), lineHeight: u(25, sx), marginTop: u(2, sx) },
                ]}
              >
                Last active {deviceInfo.lastSeen}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      <Pressable
        onPress={onStayLoggedIn}
        disabled={isLoading}
        accessibilityRole="button"
        accessibilityLabel="Keep other session"
        style={({ pressed }) => [
          styles.keepSessionBtn,
          {
            marginTop: u(18, sx),
            opacity: pressed || isLoading ? 0.7 : 1,
          },
        ]}
      >
        <Text style={[styles.keepSessionText, { fontSize: u(16, sx), lineHeight: u(20, sx) }]}>
          Keep other Session
        </Text>
      </Pressable>

      <Pressable
        onPress={onContinueHere}
        disabled={isLoading}
        accessibilityRole="button"
        accessibilityLabel="Sign in here"
        style={({ pressed }) => [
          styles.primaryBtn,
          {
            marginTop: u(20, sx),
            height: u(55, sx),
            borderRadius: u(10, sx),
            opacity: pressed || isLoading ? 0.92 : 1,
          },
        ]}
      >
        <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
        {isLoading ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <Text style={[styles.primaryBtnLabel, { fontSize: u(16, sx), lineHeight: u(23, sx), letterSpacing: u(1, sx) }]}>
            SIGN IN HERE
          </Text>
        )}
      </Pressable>
    </FigmaBottomSheetModal>
  );
};

const styles = StyleSheet.create({
  deviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.deviceBorder,
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
    width: '100%',
  },
  deviceIconWrap: {
    backgroundColor: P.deviceIconBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceTextCol: {
    flex: 1,
    minWidth: 0,
  },
  deviceName: {
    fontFamily: 'Parkinsans_700Bold',
    color: P.deviceName,
  },
  lastSeen: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.lastSeen,
    letterSpacing: 0.28,
  },
  keepSessionBtn: {
    alignSelf: 'center',
  },
  keepSessionText: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.greenLight,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  primaryBtn: {
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
});

export default SessionConflictDialog;
