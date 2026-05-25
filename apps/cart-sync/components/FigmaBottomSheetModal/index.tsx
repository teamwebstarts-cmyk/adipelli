import React from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FigmaPrimaryButtonFill } from '../FigmaPrimaryButtonFill';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../../screens/constants/modalSheetLayout';

/** Shared bottom sheet — matches Checkout Summary reorder / confirm sheet (Figma 101:7173). */

const FIGMA_W = 428;

const P = {
  overlay: 'rgba(0,0,0,0.35)',
  sheetBottom: '#f3fff5',
  sheetTop: '#ffffff',
  title: '#070606',
  body: '#2a2929',
  handle: '#d9d9d9',
  outlineBorder: 'rgba(8,59,48,0.17)',
  green: '#083b30',
  danger: '#f51414',
  dangerBorder: 'rgba(245,20,20,0.35)',
};

const ASSETS = {
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

export type FigmaSheetAction = {
  label: string;
  onPress?: () => void;
  variant?: 'outline' | 'primary' | 'danger';
  accessibilityLabel?: string;
};

export type FigmaBottomSheetModalProps = {
  visible: boolean;
  onRequestClose: () => void;
  title?: string;
  message?: string;
  /** Renders after the drag handle and before title (e.g. warning icon). */
  leading?: React.ReactNode;
  children?: React.ReactNode;
  actions?: FigmaSheetAction[];
  /** When true, no action button row is rendered (use custom CTAs in children). */
  hideActions?: boolean;
  minHeight?: number;
  dismissOnBackdrop?: boolean;
  sheetStyle?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

export default function FigmaBottomSheetModal({
  visible,
  onRequestClose,
  title,
  message,
  leading,
  children,
  actions,
  hideActions = false,
  minHeight,
  dismissOnBackdrop = true,
  sheetStyle,
  contentContainerStyle,
}: FigmaBottomSheetModalProps) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const sheetMinH = minHeight ?? u(260.56, sx);
  const btnH = u(55, sx);
  const resolvedActions =
    actions && actions.length > 0
      ? actions
      : [{ label: 'OK', variant: 'primary' as const, onPress: onRequestClose }];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onRequestClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={dismissOnBackdrop ? onRequestClose : undefined}
          accessibilityLabel="Dismiss"
        />
        <View style={styles.sheetWrap}>
          <LinearGradient
            colors={[P.sheetBottom, P.sheetTop]}
            locations={[0, 0.87]}
            style={[
              styles.sheet,
              {
                width: sheetW,
                minHeight: sheetMinH,
                borderTopLeftRadius: u(20, sx),
                borderTopRightRadius: u(20, sx),
                paddingHorizontal: u(MODAL_SHEET_INNER_PAD_PT, sx),
                paddingTop: u(12, sx),
                paddingBottom: Math.max(insets.bottom, u(12, sx)),
              },
              sheetStyle,
            ]}
          >
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { width: u(60, sx), height: u(5, sx), borderRadius: u(100, sx) }]} />
            </View>

            <View style={[{ width: '100%', alignItems: 'center' }, contentContainerStyle]}>
              {leading}

              {title ? (
                <Text
                  style={[
                    styles.title,
                    {
                      fontSize: u(22, sx),
                      lineHeight: u(33, sx),
                      marginTop: u(18, sx),
                    },
                  ]}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  {title}
                </Text>
              ) : null}

              {message ? (
                <Text
                  style={[
                    styles.body,
                    {
                      fontSize: u(14, sx),
                      lineHeight: u(21, sx),
                      marginTop: title ? u(10, sx) : u(18, sx),
                      paddingHorizontal: u(8, sx),
                    },
                  ]}
                >
                  {message}
                </Text>
              ) : null}

              {children}

              {!hideActions ? (
              <View
                style={[
                  styles.btnRow,
                  {
                    marginTop: u(28, sx),
                    gap: u(10, sx),
                    flexWrap: resolvedActions.length > 2 ? 'wrap' : 'nowrap',
                  },
                ]}
              >
                {resolvedActions.map((action, index) => {
                  const variant = action.variant ?? (index === resolvedActions.length - 1 ? 'primary' : 'outline');
                  const labelStyle = {
                    fontSize: u(16, sx),
                    lineHeight: u(23, sx),
                    letterSpacing: u(1, sx),
                  };
                  const shellStyle = {
                    flex: resolvedActions.length <= 2 ? 1 : 1,
                    flexBasis: resolvedActions.length > 2 ? '48%' as const : undefined,
                    minWidth: 0,
                    width: resolvedActions.length === 1 ? '100%' as const : undefined,
                    maxWidth:
                      resolvedActions.length === 2 ? u(180, sx) : undefined,
                    height: btnH,
                    borderRadius: u(10, sx),
                  };

                  if (variant === 'primary') {
                    return (
                      <Pressable
                        key={`${action.label}-${index}`}
                        accessibilityRole="button"
                        accessibilityLabel={action.accessibilityLabel ?? action.label}
                        onPress={() => {
                          action.onPress?.();
                        }}
                        style={({ pressed }) => [
                          styles.btnPrimaryShell,
                          shellStyle,
                          { overflow: 'hidden', opacity: pressed ? 0.92 : 1 },
                        ]}
                      >
                        <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                        <Text style={[styles.btnPrimaryLabel, labelStyle]}>{action.label}</Text>
                      </Pressable>
                    );
                  }

                  const isDanger = variant === 'danger';
                  return (
                    <Pressable
                      key={`${action.label}-${index}`}
                      accessibilityRole="button"
                      accessibilityLabel={action.accessibilityLabel ?? action.label}
                      onPress={() => {
                        action.onPress?.();
                      }}
                      style={({ pressed }) => [
                        styles.btnOutline,
                        shellStyle,
                        {
                          borderColor: isDanger ? P.dangerBorder : P.outlineBorder,
                          opacity: pressed ? 0.9 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.btnOutlineLabel,
                          labelStyle,
                          isDanger ? { color: P.danger } : null,
                        ]}
                      >
                        {action.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              ) : null}
            </View>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: P.overlay,
  },
  sheetWrap: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    alignSelf: 'center',
    alignItems: 'center',
  },
  handleWrap: {
    alignItems: 'center',
    width: '100%',
  },
  handle: {
    backgroundColor: P.handle,
  },
  title: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.title,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  body: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#1d1d1d',
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  btnOutline: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnOutlineLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.green,
    textTransform: 'uppercase',
  },
  btnPrimaryShell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
});
