import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  BackHandler,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import FigmaBottomSheetModal from '../FigmaBottomSheetModal';
import SessionConflictWarningIcon from '../../assets/images/auth/session-conflict-warning-icon.svg';
import { AUTH_FIGMA, PrimaryCta, fieldShadow, figmaAuthStyles } from '../../screens/Auth/authFigmaUi';

const FIGMA_W = 428;

const P = {
  green: '#083b30',
  deviceBorder: '#04c129',
  deviceIconBg: 'rgba(4,193,41,0.06)',
  deviceName: '#1b1b1b',
  lastSeen: '#9f9e9e',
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
        lastSeen = 'just now';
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
    'You Are Already Logged In On Another Device. Choose An Option To Continue.';

  const iconSize = u(74.981, sx);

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
          <SessionConflictWarningIcon width={iconSize} height={iconSize} />
        </View>
      }
      hideActions
      contentContainerStyle={{ alignItems: 'stretch' }}
    >
      {deviceInfo ? (
        <View
          style={[
            styles.deviceCard,
            fieldShadow(),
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
            <Ionicons name="phone-portrait-outline" size={u(24, sx)} color={P.green} />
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
        <Text
          style={[
            figmaAuthStyles.forgotLink,
            styles.keepSessionText,
            { fontSize: u(16, sx), lineHeight: u(20, sx), color: AUTH_FIGMA.link },
          ]}
        >
          Keep other Session
        </Text>
      </Pressable>

      <View style={[{ width: '100%' }, fieldShadow(), { borderRadius: u(10, sx) }]}>
        <PrimaryCta
          sx={sx}
          label="SIGN IN HERE"
          onPress={onContinueHere}
          loading={isLoading}
          disabled={isLoading}
        />
      </View>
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
    textAlign: 'center',
  },
});

export default SessionConflictDialog;
