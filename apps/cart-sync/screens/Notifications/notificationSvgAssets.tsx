import type { ComponentType } from 'react';
import { View } from 'react-native';
import type { SvgProps } from 'react-native-svg';

import IconInventoryDocument from '../../assets/images/notifications/icon-inventory-document.svg';
import IconLowStock from '../../assets/images/notifications/icon-low-stock.svg';
import IconProductApproved from '../../assets/images/notifications/icon-product-approved.svg';
import IconProductReview from '../../assets/images/notifications/icon-product-review.svg';
import IconStoreApproved from '../../assets/images/notifications/icon-store-approved.svg';

export type NotificationIconKind =
  | 'inventory_document'
  | 'low_stock'
  | 'product_review'
  | 'store_approved'
  | 'product_approved';

const NOTIFICATION_ICON_MAP: Record<NotificationIconKind, ComponentType<SvgProps>> = {
  inventory_document: IconInventoryDocument,
  low_stock: IconLowStock,
  product_review: IconProductReview,
  store_approved: IconStoreApproved,
  product_approved: IconProductApproved,
};

export function NotificationTypeIcon({
  kind,
  size,
}: {
  kind: NotificationIconKind;
  size: number;
}) {
  const Icon = NOTIFICATION_ICON_MAP[kind];
  return (
    <View
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon width={size} height={size} />
    </View>
  );
}
