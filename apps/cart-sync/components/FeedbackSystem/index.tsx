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
import FigmaBottomSheetModal, { type FigmaSheetAction } from '../FigmaBottomSheetModal';
import FigmaToast from '../FigmaToast';
import {
  prepareToastPresentation,
  toastDurationForMessage,
} from '../../utils/toastPresentation';

const { width } = Dimensions.get('window');

// ============================================
// Types & Interfaces
// ============================================

type FeedbackType = 'success' | 'error' | 'warning' | 'info' | 'loading';

interface ToastConfig {
  message: string;
  title?: string;
  type: FeedbackType;
  duration?: number;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export interface AlertConfig {
  title: string;
  message: string;
  type: FeedbackType;
  buttons?: {
    text: string;
    onPress?: () => void;
    style?: 'default' | 'primary' | 'danger';
  }[];
  onDismiss?: () => void;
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
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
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

const FeedbackToast: React.FC<{
  config: ToastConfig | null;
  onHide: () => void;
}> = ({ config, onHide }) => {
  if (!config) return null;

  const toastType =
    config.type === 'loading' ? 'info' : config.type;

  return (
    <FigmaToast
      visible={!!config}
      title={config.title}
      message={config.message}
      type={toastType}
      duration={config.duration ?? 3000}
      onHide={onHide}
    />
  );
};

// ============================================
// Alert Component
// ============================================

const Alert: React.FC<{
  config: AlertConfig | null;
  onClose: () => void;
}> = ({ config, onClose }) => {
  if (!config) return null;

  const dismissAlert = (runOnDismiss = false) => {
    if (runOnDismiss) {
      config.onDismiss?.();
    }
    onClose();
  };

  const actions: FigmaSheetAction[] =
    config.buttons && config.buttons.length > 0
      ? config.buttons.map((button) => ({
        label: button.text.toUpperCase(),
        variant:
          button.style === 'danger'
            ? 'danger'
            : button.style === 'primary'
              ? 'primary'
              : 'outline',
        onPress: () => {
          const handler = button.onPress;
          onClose();
          // Defer so the sheet closes before camera / gallery opens.
          if (handler) {
            requestAnimationFrame(() => {
              void Promise.resolve(handler());
            });
          }
        },
      }))
      : [
        {
          label: 'OK',
          variant: config.type === 'error' ? 'danger' : 'primary',
          onPress: () => dismissAlert(false),
        },
      ];

  return (
    <FigmaBottomSheetModal
      visible={!!config}
      onRequestClose={() => dismissAlert(true)}
      title={config.title}
      message={config.message}
      actions={actions}
    />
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
    const toastType =
      config.type === 'loading' ? 'info' : config.type;
    const prepared = prepareToastPresentation(
      toastType,
      config.message,
      config.title,
    );
    setToastConfig({
      ...config,
      type: toastType,
      message: prepared.message,
      title: prepared.title,
      duration:
        config.duration ??
        toastDurationForMessage(toastType, prepared.message, prepared.title),
    });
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
  const success = useCallback((message: string, title?: string) => {
    showToast({ message, title, type: 'success' });
  }, [showToast]);

  const error = useCallback((message: string, title?: string) => {
    showToast({ message, title, type: 'error', duration: 4000 });
  }, [showToast]);

  const warning = useCallback((message: string, title?: string) => {
    showToast({ message, title, type: 'warning' });
  }, [showToast]);

  const info = useCallback((message: string, title?: string) => {
    showToast({ message, title, type: 'info' });
  }, [showToast]);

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
    import('../../utils/figmaAlert').then(({ initFigmaAlert }) => {
      initFigmaAlert(showAlert);
    });
    import('../../utils/globalErrorHandler').then(({ initGlobalErrorHandler, interceptConsoleErrors }) => {
      initGlobalErrorHandler(value);
      interceptConsoleErrors();
    });
    import('../../utils/apiErrorHandler').then(({ initApiErrorHandler }) => {
      initApiErrorHandler(value);
    });
  }, [value, showAlert]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <FeedbackToast config={toastConfig} onHide={() => setToastConfig(null)} />
      <Alert config={alertConfig} onClose={() => setAlertConfig(null)} />
      <Loading config={loadingConfig} onClose={() => setLoadingConfig(null)} />
    </FeedbackContext.Provider>
  );
};

// ============================================
// Styles
// ============================================

const styles = StyleSheet.create({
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