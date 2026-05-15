import React from 'react';
import FigmaBottomSheetModal, { type FigmaSheetAction } from './FigmaBottomSheetModal';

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
  const actions: FigmaSheetAction[] =
    type === 'confirm'
      ? [
          {
            label: cancelText.toUpperCase(),
            variant: 'outline',
            onPress: onClose,
          },
          {
            label: confirmText.toUpperCase(),
            variant: 'primary',
            onPress: () => {
              onConfirm?.();
              onClose();
            },
          },
        ]
      : [
          {
            label: 'OK',
            variant: type === 'error' ? 'danger' : 'primary',
            onPress: onClose,
          },
        ];

  return (
    <FigmaBottomSheetModal
      visible={visible}
      onRequestClose={onClose}
      title={title}
      message={message}
      actions={actions}
    />
  );
};

export default CustomAlert;
