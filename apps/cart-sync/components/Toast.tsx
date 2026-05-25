import React from 'react';
import FigmaToast, { type FigmaToastType } from './FigmaToast';

export type ToastType = FigmaToastType;

interface ToastProps {
  visible: boolean;
  message: string;
  title?: string;
  type?: ToastType;
  duration?: number;
  onHide: () => void;
}

const Toast: React.FC<ToastProps> = (props) => <FigmaToast {...props} />;

export default Toast;
