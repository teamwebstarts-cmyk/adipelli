// FeedbackSystem.tsx
import React, { createContext, useContext, useState, useCallback } from 'react';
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

const { width } = Dimensions.get('window');

// ============================================
// Types & Interfaces
// ============================================

type FeedbackType = 'success' | 'error' | 'warning' | 'info' | 'loading';

interface ToastConfig {
  message: string;
  type: FeedbackType;
  duration?: number;
  action?: {
    label: string;
    onPress: () => void;
  };
}

interface AlertConfig {
  title: string;
  message: string;
  type: FeedbackType;
  buttons?: {
    text: string;
    onPress?: () => void;
    style?: 'default' | 'primary' | 'danger';
  }[];
}

interface LoadingConfig {
  message?: string;
  cancelable?: boolean;
}

interface FeedbackContextType {
  showToast: (config: ToastConfig) => void;
  showAlert: (config: AlertConfig) => void;
  showLoading: (config?: LoadingConfig) => void;
  hideLoading: () => void;
  
  // Quick methods
  success: (message: string) => void;
  error: (message: string) => void;
  warning: (message: string) => void;
  info: (message: string) => void;
}

// ============================================
// Context
// ============================================

const FeedbackContext = createContext<FeedbackContextType | null>(null);

export const useFeedback = () => {
  const context = useContext(FeedbackContext);
  if (!context) {
    throw new Error('useFeedback must be used within FeedbackProvider');
  }
  return context;
};

// ============================================
// Toast Component
// ============================================

const Toast: React.FC<{
  config: ToastConfig | null;
  onHide: () => void;
}> = ({ config, onHide }) => {
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(-100));

  React.useEffect(() => {
    if (config) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();

      const timer = setTimeout(() => {
        hideToast();
      }, config.duration || 3000);

      return () => clearTimeout(timer);
    }
  }, [config]);

  const hideToast = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => onHide());
  };

  if (!config) return null;

  const getIconAndColor = () => {
    switch (config.type) {
      case 'success':
        return { icon: '✓', color: '#10B981', bg: '#D1FAE5' };
      case 'error':
        return { icon: '✕', color: '#EF4444', bg: '#FEE2E2' };
      case 'warning':
        return { icon: '⚠', color: '#F59E0B', bg: '#FEF3C7' };
      case 'info':
        return { icon: 'ℹ', color: '#3B82F6', bg: '#DBEAFE' };
      default:
        return { icon: 'ℹ', color: '#15803d', bg: '#dcfce7' };
    }
  };

  const { icon, color, bg } = getIconAndColor();

  return (
    <Animated.View
      style={[
        styles.toastContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={[styles.toast, { borderLeftColor: color }]}>
        <View style={[styles.iconCircle, { backgroundColor: bg }]}>
          <Text style={[styles.iconText, { color }]}>{icon}</Text>
        </View>
        
        <View style={styles.toastContent}>
          <Text style={styles.toastMessage}>{config.message}</Text>
          {config.action && (
            <TouchableOpacity
              onPress={() => {
                config.action?.onPress();
                hideToast();
              }}
              style={styles.actionButton}
            >
              <Text style={[styles.actionText, { color }]}>
                {config.action.label}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity onPress={hideToast} style={styles.closeButton}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

// ============================================
// Alert Component
// ============================================

const Alert: React.FC<{
  config: AlertConfig | null;
  onClose: () => void;
}> = ({ config, onClose }) => {
  const [scaleAnim] = useState(new Animated.Value(0.8));
  const [fadeAnim] = useState(new Animated.Value(0));

  React.useEffect(() => {
    if (config) {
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
    }
  }, [config]);

  if (!config) return null;

  const getIconAndColor = () => {
    switch (config.type) {
      case 'success':
        return { icon: '✓', color: '#10B981', bg: '#D1FAE5' };
      case 'error':
        return { icon: '✕', color: '#EF4444', bg: '#FEE2E2' };
      case 'warning':
        return { icon: '⚠', color: '#F59E0B', bg: '#FEF3C7' };
      default:
        return { icon: 'ℹ', color: '#3B82F6', bg: '#DBEAFE' };
    }
  };

  const { icon, color, bg } = getIconAndColor();

  return (
    <Modal transparent visible={!!config} animationType="none">
      <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
        <Animated.View
          style={[
            styles.alertContainer,
            { transform: [{ scale: scaleAnim }] },
          ]}
        >
          <View style={[styles.alertIcon, { backgroundColor: bg }]}>
            <Text style={[styles.alertIconText, { color }]}>{icon}</Text>
          </View>

          <Text style={styles.alertTitle}>{config.title}</Text>
          <Text style={styles.alertMessage}>{config.message}</Text>

          <View style={styles.alertButtons}>
            {config.buttons?.map((button, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => {
                  button.onPress?.();
                  onClose();
                }}
                style={[
                  styles.alertButton,
                  button.style === 'primary' && styles.primaryButton,
                  button.style === 'danger' && styles.dangerButton,
                ]}
              >
                <Text
                  style={[
                    styles.alertButtonText,
                    button.style === 'primary' && styles.primaryButtonText,
                    button.style === 'danger' && styles.dangerButtonText,
                  ]}
                >
                  {button.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

// ============================================
// Loading Component
// ============================================

const Loading: React.FC<{
  config: LoadingConfig | null;
  onClose: () => void;
}> = ({ config, onClose }) => {
  const [fadeAnim] = useState(new Animated.Value(0));

  React.useEffect(() => {
    if (config) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [config]);

  if (!config) return null;

  return (
    <Modal transparent visible={!!config} animationType="none">
      <TouchableOpacity
        activeOpacity={1}
        onPress={config.cancelable ? onClose : undefined}
        style={styles.modalOverlay}
      >
        <Animated.View style={[styles.loadingContainer, { opacity: fadeAnim }]}>
          <ActivityIndicator size="large" color="#15803d" />
          {config.message && (
            <Text style={styles.loadingText}>{config.message}</Text>
          )}
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
};

// ============================================
// Provider Component
// ============================================

export const FeedbackProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toastConfig, setToastConfig] = useState<ToastConfig | null>(null);
  const [alertConfig, setAlertConfig] = useState<AlertConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState<LoadingConfig | null>(null);

  const showToast = useCallback((config: ToastConfig) => {
    setToastConfig(config);
  }, []);

  const showAlert = useCallback((config: AlertConfig) => {
    setAlertConfig(config);
  }, []);

  const showLoading = useCallback((config?: LoadingConfig) => {
    setLoadingConfig(config || {});
  }, []);

  const hideLoading = useCallback(() => {
    setLoadingConfig(null);
  }, []);

  // Quick methods
  const success = useCallback((message: string) => {
    showToast({ message, type: 'success' });
  }, []);

  const error = useCallback((message: string) => {
    showToast({ message, type: 'error', duration: 4000 });
  }, []);

  const warning = useCallback((message: string) => {
    showToast({ message, type: 'warning' });
  }, []);

  const info = useCallback((message: string) => {
    showToast({ message, type: 'info' });
  }, []);

  // Memoize value so context consumers don't re-render on every FeedbackProvider render.
  // All callbacks above have [] deps so they're stable — value is effectively created once.
  const value = React.useMemo<FeedbackContextType>(() => ({
    showToast,
    showAlert,
    showLoading,
    hideLoading,
    success,
    error,
    warning,
    info,
  }), [showToast, showAlert, showLoading, hideLoading, success, error, warning, info]);

  // Initialize global error handler and API error handler once (value is stable due to useMemo above).
  // interceptConsoleErrors is called only on first mount to avoid stacking console.error wrappers.
  React.useEffect(() => {
    import('../../utils/globalErrorHandler').then(({ initGlobalErrorHandler, interceptConsoleErrors }) => {
      initGlobalErrorHandler(value);
      interceptConsoleErrors();
    });
    import('../../utils/apiErrorHandler').then(({ initApiErrorHandler }) => {
      initApiErrorHandler(value);
    });
  }, [value]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <Toast config={toastConfig} onHide={() => setToastConfig(null)} />
      <Alert config={alertConfig} onClose={() => setAlertConfig(null)} />
      <Loading config={loadingConfig} onClose={() => setLoadingConfig(null)} />
    </FeedbackContext.Provider>
  );
};

// ============================================
// Styles
// ============================================

const styles = StyleSheet.create({
  // Toast Styles
  toastContainer: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    zIndex: 9999,
  },
  toast: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  toastContent: {
    flex: 1,
  },
  toastMessage: {
    fontSize: 15,
    color: '#1F2937',
    fontWeight: '500',
  },
  actionButton: {
    marginTop: 8,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  closeButton: {
    padding: 4,
    marginLeft: 8,
  },
  closeText: {
    fontSize: 18,
    color: '#9CA3AF',
  },

  // Alert Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  alertContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: width - 64,
    maxWidth: 400,
    alignItems: 'center',
  },
  alertIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  alertIconText: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  alertMessage: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  alertButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  alertButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#15803d',
  },
  dangerButton: {
    backgroundColor: '#EF4444',
  },
  alertButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4B5563',
  },
  primaryButtonText: {
    color: '#FFFFFF',
  },
  dangerButtonText: {
    color: '#FFFFFF',
  },

  // Loading Styles
  loadingContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    minWidth: 120,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 15,
    color: '#4B5563',
    fontWeight: '500',
  },
});

// ============================================
// API Error Handler Helper
// ============================================

export const handleApiError = (
  error: any,
  feedback: FeedbackContextType,
  customMessages?: { [key: number]: string }
) => {
  const statusCode = error?.response?.status;
  const defaultMessages: { [key: number]: string } = {
    400: 'Invalid request. Please check your input.',
    401: 'Unauthorized. Please login again.',
    403: 'You don\'t have permission for this action.',
    404: 'Requested resource not found.',
    500: 'Server error. Please try again later.',
    503: 'Service unavailable. Please try again later.',
  };

  const message =
    customMessages?.[statusCode] ||
    defaultMessages[statusCode] ||
    error?.message ||
    'Something went wrong. Please try again.';

  feedback.error(message);
};