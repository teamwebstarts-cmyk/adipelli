import React from 'react';
import FigmaBottomSheetModal from '../../components/FigmaBottomSheetModal';

type Props = {
  visible: boolean;
  message: string;
  onRequestClose: () => void;
  onOk: () => void;
};

export default function PurchaseSavedModal({ visible, onRequestClose, message, onOk }: Props) {
  const handleOk = () => {
    onOk();
    onRequestClose();
  };

  return (
    <FigmaBottomSheetModal
      visible={visible}
      onRequestClose={onRequestClose}
      title="Purchase Saved"
      message={message}
      actions={[
        {
          label: 'OK',
          variant: 'primary',
          accessibilityLabel: 'OK, continue',
          onPress: handleOk,
        },
      ]}
    />
  );
}
