import { DeviceEventEmitter } from 'react-native';

export type StoreReviewUpdatedPayload = {
  storeId: string;
  averageRating?: number;
  totalReviews?: number;
};

export const STORE_REVIEW_UPDATED_EVENT = 'store_review_updated';

export function emitStoreReviewUpdated(payload: StoreReviewUpdatedPayload): void {
  DeviceEventEmitter.emit(STORE_REVIEW_UPDATED_EVENT, payload);
}
