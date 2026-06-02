import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';

/**
 * AsyncStorage persister for React Query.
 * Saves the dehydrated query cache to AsyncStorage when queries settle,
 * and rehydrates on app startup — so cold starts show cached data instantly.
 *
 * throttleTime: write to storage at most once per second to avoid I/O thrash.
 */
export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'cart-sync-rq-cache-v1',
  throttleTime: 1000,
});
