import React from 'react';
import FigmaBottomSheetModal from '../../components/FigmaBottomSheetModal';

type Props = {
  visible: boolean;
  onRequestClose: () => void;
  /** Called when user taps YES (after optional future API). */
  onConfirm?: () => void;
};

export default function ReorderConfirmModal({ visible, onRequestClose, onConfirm }: Props) {
  const handleConfirm = () => {
    onConfirm?.();
    onRequestClose();
  };

  return (
    <FigmaBottomSheetModal
      visible={visible}
      onRequestClose={onRequestClose}
      title="Confirm Order"
      message="Are you sure you want to reorder?"
      actions={[
        {
          label: 'NO',
          variant: 'outline',
          accessibilityLabel: 'No, cancel reorder',
          onPress: onRequestClose,
        },
        {
          label: 'YES',
          variant: 'primary',
          accessibilityLabel: 'Yes, confirm reorder',
          onPress: handleConfirm,
        },
      ]}
    />
  );
}
