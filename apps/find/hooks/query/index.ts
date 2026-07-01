/**
 * Public surface of the Find app's query layer.
 *
 * Import as:
 *   import { useQuery, useMutation, queryClient, queryKeys, queryTTL } from "@/hooks/query";
 *   (or relative path — see your tsconfig)
 */

export { useQuery, usePrefetch } from "./useQuery";
export { useMutation, queryClient } from "./useMutation";
export { fetchWithCache, invalidateQuery, invalidateQueryPrefix } from "./fetchWithCache";
export { queryKeys, queryTTL, queryGC } from "./queryKeys";
export {
  useToggleFavoriteStore,
  useToggleFavoriteProduct,
  type ProductToggleInput,
  useAddToCart,
  useRemoveFromCart,
  useModifyCartLine,
  type AddToCartVars,
  type AddToCartResult,
  type RemoveFromCartVars,
  type ModifyCartLineVars,
} from "./mutations";
export type {
  QueryKey,
  QueryStatus,
  CacheEntry,
  UseQueryOptions,
  UseQueryResult,
  UseMutationOptions,
  UseMutationResult,
} from "./types";
