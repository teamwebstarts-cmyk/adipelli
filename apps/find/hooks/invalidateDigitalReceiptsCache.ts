import { invalidateQuery, queryKeys } from '@/hooks/query';

/** Bust Saved Receipts list after a rewards scan saves a new purchase. */
export function invalidateDigitalReceiptsCache(): void {
  invalidateQuery(queryKeys.digitalReceipts());
}
