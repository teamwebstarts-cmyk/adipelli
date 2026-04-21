import type { ViewStyle } from 'react-native';
import { isSmallScreen, isShortScreen } from '../utils/responsive';

/**
 * Shared layout for “store pending approval” full-screen states (Dashboard, Cart, Inventory, Purchase History).
 * Keeps header size, scroll centering, and padding aligned across tabs.
 */
export const pendingApprovalHeaderStyle: ViewStyle = {
  paddingTop: 52,
  paddingBottom: 16,
  paddingHorizontal: isSmallScreen ? 16 : 20,
  borderBottomLeftRadius: 32,
  borderBottomRightRadius: 32,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.12,
  shadowRadius: 20,
  elevation: 10,
};

export const pendingApprovalScrollContent: ViewStyle = {
  flexGrow: 1,
  justifyContent: 'center',
  alignItems: 'center',
  paddingHorizontal: 24,
  paddingTop: isShortScreen ? 16 : 24,
  paddingBottom: isShortScreen ? 16 : 24,
};

/** Page background used for this state (matches Dashboard / Cart). */
export const pendingApprovalScreenBackground = '#F8FAFC';
