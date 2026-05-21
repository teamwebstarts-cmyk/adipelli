import React from 'react';
import FigmaBottomSheetModal from '../../components/FigmaBottomSheetModal';

type Props = {
  visible: boolean;
  onRequestClose: () => void;
  onConfirm?: () => void;
  isDeleting?: boolean;
};

/** Figma 438:17954 — delete account confirm sheet (same pattern as reorder / logout). */
export default function DeleteAccountConfirmModal({
  visible,
  onRequestClose,
  onConfirm,
  isDeleting = false,
}: Props) {
  const handleConfirm = () => {
    if (isDeleting) return;
    onConfirm?.();
  };

  return (
    <FigmaBottomSheetModal
      visible={visible}
      onRequestClose={onRequestClose}
      title="Delete Account"
      message="Are you sure you want to delete your account? This action cannot be undone."
      dismissOnBackdrop={!isDeleting}
      actions={[
        {
          label: 'NO',
          variant: 'outline',
          accessibilityLabel: 'No, cancel delete account',
          onPress: onRequestClose,
        },
        {
          label: 'YES',
          variant: 'primary',
          accessibilityLabel: 'Yes, delete account',
          onPress: handleConfirm,
        },
      ]}
    />
  );
}
