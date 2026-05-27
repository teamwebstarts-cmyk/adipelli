import type { ComponentType } from 'react';
import type { SvgProps } from 'react-native-svg';

import ToastIconError from '../assets/images/toast/toast-icon-error.svg';
import ToastIconSuccess from '../assets/images/toast/toast-icon-success.svg';
import ToastIconWarning from '../assets/images/toast/toast-icon-warning.svg';
import ToastIconInfo from '../assets/images/toast/toast-icon-info.svg';
import ToastClose from '../assets/images/toast/toast-close.svg';
import type { FigmaToastVariant } from '../constants/figmaToastTheme';

const TOAST_ICON_MAP: Record<FigmaToastVariant, ComponentType<SvgProps>> = {
  error: ToastIconError,
  success: ToastIconSuccess,
  warning: ToastIconWarning,
  info: ToastIconInfo,
};

export function FigmaToastTypeIcon({
  type,
  size,
}: {
  type: FigmaToastVariant;
  size: number;
}) {
  const Icon = TOAST_ICON_MAP[type];
  return <Icon width={size} height={size} />;
}

export function FigmaToastCloseIcon({ size }: { size: number }) {
  return <ToastClose width={size} height={size} />;
}
