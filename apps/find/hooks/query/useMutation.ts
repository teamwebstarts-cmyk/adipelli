/**
 * useMutation — the Find app's optimistic-mutation hook.
 *
 * Mirrors the TanStack Query v5 `useMutation` API:
 *  - `onMutate`: snapshot the cache and apply the optimistic update.
 *  - `onError`: roll back to the snapshot.
 *  - `onSettled`: invalidate any related read queries so the next
 *    read fetches fresh and converges to ground truth.
 *
 * Usage:
 *
 *   const toggleFavorite = useMutation({
 *     mutationFn: (storeId) => favoriteService.toggle(storeId),
 *     onMutate: async (storeId) => {
 *       await queryClient.cancelQueries({ queryKey: ["favorites"] });
 *       const previous = queryClient.getData<MyFavorites>(["favorites","list"]);
 *       queryClient.setData<MyFavorites>(["favorites","list"], (prev) => ({
 *         ...prev, storeIds: toggle(prev.storeIds, storeId),
 *       }));
 *       return { previous };
 *     },
 *     onError: (_e, _v, ctx) => {
 *       if (ctx?.previous) queryClient.setData(["favorites","list"], ctx.previous);
 *     },
 *     onSettled: () => {
 *       queryClient.invalidate(["favorites"]);
 *     },
 *   });
 *
 *   <HeartButton onPress={() => toggleFavorite.mutate(storeId)} />
 */

import { useCallback, useEffect, useRef, useState } from "react";

import { queryClient } from "./queryClient";
import type { UseMutationOptions, UseMutationResult } from "./types";

export function useMutation<TData, TVariables, TContext>(options: UseMutationOptions<TData, TVariables, TContext>): UseMutationResult<TData, TVariables> {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<unknown>(undefined);
  const [data, setData] = useState<TData | undefined>(undefined);

  // Keep latest options in a ref so mutate() can be called from
  // anywhere (event handlers, effects) without a stale closure.
  const optionsRef = useRef(options);
  const mutateGenerationRef = useRef(0);
  useEffect(() => {
    optionsRef.current = options;
  });

  const mutate = useCallback(async (variables: TVariables): Promise<TData | undefined> => {
    const opts = optionsRef.current;
    const generation = ++mutateGenerationRef.current;
    setIsLoading(true);
    setIsError(false);
    setIsSuccess(false);
    setError(undefined);

    let context: TContext | undefined;
    try {
      if (opts.onMutate) {
        context = await opts.onMutate(variables);
      }
      const result = await Promise.resolve(opts.mutationFn(variables));
      if (generation !== mutateGenerationRef.current) return undefined;
      setData(result);
      setIsSuccess(true);
      if (opts.onSuccess) {
        await opts.onSuccess(result, variables, context);
      }
      if (opts.onSettled) {
        await opts.onSettled(result, undefined, variables, context);
      }
      return result;
    } catch (err) {
      if (generation !== mutateGenerationRef.current) throw err;
      setError(err);
      setIsError(true);
      try {
        if (opts.onError) {
          await opts.onError(err, variables, context);
        }
      } catch (callbackErr) {
        if (__DEV__) console.warn("[useMutation] onError callback threw:", callbackErr);
      }
      try {
        if (opts.onSettled) {
          await opts.onSettled(undefined, err, variables, context);
        }
      } catch (callbackErr) {
        if (__DEV__) console.warn("[useMutation] onSettled callback threw:", callbackErr);
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    mutateGenerationRef.current += 1;
    setIsLoading(false);
    setIsError(false);
    setIsSuccess(false);
    setError(undefined);
    setData(undefined);
  }, []);

  return { mutate, isLoading, isError, isSuccess, error, data, reset };
}

// Re-export the cache primitives so consumers don't need to import
// queryClient directly for the common cases.
export { queryClient };
