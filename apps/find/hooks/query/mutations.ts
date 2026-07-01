/**
 * Optimistic mutation hooks for the Favorite service.
 *
 * Why optimistic?
 *  - Tapping a heart should feel instant. The user has already made the
 *    decision; the network round-trip is overhead. We apply the change to
 *    the local cache synchronously and roll back on error.
 *  - The heart icon state lives in `queryKeys.storeFavorite(storeId)` and
 *    in the "favorites:products" list cache.
 *
 * Pattern (canonical optimistic flow):
 *  1. `onMutate`: snapshot current cache, apply the new value.
 *  2. `onError`: restore the snapshot.
 *  3. `onSettled`: invalidate the parent prefix so the next read fetches
 *     fresh data and converges to server ground truth.
 *
 * Usage:
 *   const toggle = useToggleFavoriteStore();
 *   toggle.mutate(storeId);
 *   // (optional) toggle.isLoading / toggle.isError
 */

import { favoriteService, cartService } from "../../services";
import {
  queryClient,
  queryKeys,
  useMutation,
  invalidateQuery,
  invalidateQueryPrefix,
  type UseMutationResult,
} from "./index";
import { isFavoriteToggleProductId, normalizeFavoriteProductId } from "../../utils/favoriteProductId";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ToggleResult = {
  status: "added" | "removed";
  stationId?: string;
  productId?: string;
};

// ---------------------------------------------------------------------------
// Cache helpers
// ---------------------------------------------------------------------------

function setStoreFavorite(storeId: string, isFavorite: boolean): void {
  queryClient.setData(queryKeys.storeFavorite(storeId), { isFavorite });
}

function readStoreFavorite(storeId: string): boolean | undefined {
  const data = queryClient.getData<{ isFavorite?: boolean }>(
    queryKeys.storeFavorite(storeId),
  );
  return data?.isFavorite;
}

function favoriteRowMatches(
  row: { productId?: string; _id?: string; id?: string },
  productKey: string,
): boolean {
  const key = String(productKey);
  return [row.productId, row._id, row.id].some((v) => v != null && String(v) === key);
}

function setProductFavorited(productId: string, isFavorite: boolean): void {
  // The product-favorite state lives inside the "favorites:products" list
  // cache. We rewrite the list by toggling membership for this productId.
  const list = queryClient.getData<unknown>(queryKeys.favoriteProducts());
  if (Array.isArray(list)) {
    const rows = list as Array<{ productId?: string; id?: string; _id?: string }>;
    const present = rows.some((r) => favoriteRowMatches(r, productId));
    if (isFavorite && !present) {
      queryClient.setData(queryKeys.favoriteProducts(), [
        ...rows,
        { productId },
      ]);
    } else if (!isFavorite && present) {
      queryClient.setData(
        queryKeys.favoriteProducts(),
        rows.filter((r) => !favoriteRowMatches(r, productId)),
      );
    }
    return;
  }
  if (list && typeof list === "object") {
    const obj = list as { products?: Array<{ productId?: string; id?: string; _id?: string }> };
    if (Array.isArray(obj.products)) {
      const present = obj.products.some((p) => favoriteRowMatches(p, productId));
      const nextProducts = isFavorite && !present
        ? [...obj.products, { productId }]
        : !isFavorite && present
          ? obj.products.filter((p) => !favoriteRowMatches(p, productId))
          : obj.products;
      queryClient.setData(queryKeys.favoriteProducts(), {
        ...obj,
        products: nextProducts,
      });
    }
  }
}

function readProductFavorited(productId: string): boolean | undefined {
  const list = queryClient.getData<unknown>(queryKeys.favoriteProducts());
  if (Array.isArray(list)) {
    return (list as Array<{ productId?: string; id?: string; _id?: string }>).some((r) =>
      favoriteRowMatches(r, productId),
    );
  }
  if (list && typeof list === "object") {
    const obj = list as { products?: Array<{ productId?: string; id?: string; _id?: string }> };
    if (Array.isArray(obj.products)) {
      return obj.products.some((p) => favoriteRowMatches(p, productId));
    }
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// useToggleFavoriteStore
// ---------------------------------------------------------------------------

type StoreToggleContext = {
  storeId: string;
  previous: boolean | undefined;
};

export function useToggleFavoriteStore(): UseMutationResult<ToggleResult, string> {
  return useMutation<ToggleResult, string, StoreToggleContext>({
    mutationFn: (storeId: string) => favoriteService.toggle(storeId),
    onMutate: (storeId) => {
      const previous = readStoreFavorite(storeId);
      // Optimistic flip — assume the toggle succeeded.
      setStoreFavorite(storeId, previous === true ? false : true);
      return { storeId, previous };
    },
    onError: (_err, _storeId, context) => {
      if (context && context.previous !== undefined) {
        setStoreFavorite(context.storeId, context.previous);
      }
    },
    onSettled: (_data, _err, storeId) => {
      // Converge to server ground truth. The storeFavorite entry is the
      // heart icon for the store detail screen; favoriteStores is the
      // "list of all favorited stores" cache used by the Favorites screen
      // and the DealsHub For-You filter.
      queryClient.invalidateKey(queryKeys.storeFavorite(storeId));
      queryClient.invalidateKey(queryKeys.favoriteStores());
    },
  });
}

// ---------------------------------------------------------------------------
// useToggleFavoriteProduct
// ---------------------------------------------------------------------------

type ProductToggleContext = {
  productId: string;
  previous: boolean | undefined;
  favorited: boolean;
};

export type ProductToggleInput = {
  productId: string;
  /** Target favorite state after toggle (not the previous state). */
  favorited: boolean;
};

function ensureFavoritesListLoaded(): void {
  if (queryClient.getData<unknown>(queryKeys.favoriteProducts()) === undefined) {
    queryClient.setData(queryKeys.favoriteProducts(), []);
  }
}

export function useToggleFavoriteProduct(): UseMutationResult<ToggleResult, ProductToggleInput> {
  return useMutation<ToggleResult, ProductToggleInput, ProductToggleContext>({
    mutationFn: ({ productId }) => {
      const normalized = normalizeFavoriteProductId(productId);
      if (!normalized || !isFavoriteToggleProductId(normalized)) {
        return Promise.reject(new Error("Invalid product ID"));
      }
      return favoriteService.toggleProduct(normalized);
    },
    onMutate: ({ productId, favorited }) => {
      ensureFavoritesListLoaded();
      const previous = readProductFavorited(productId);
      setProductFavorited(productId, favorited);
      return { productId, previous, favorited };
    },
    onError: (_err, { productId, favorited }, context) => {
      if (!context) return;
      if (context.previous !== undefined) {
        setProductFavorited(productId, context.previous);
      } else {
        setProductFavorited(productId, !favorited);
      }
    },
    onSettled: async (data, err, { favorited }) => {
      if (err || !favorited || data?.status !== 'added') return;
      // ponytail: after add, pull enriched rows so Favorites (and cache) get
      // full product cards — stub { productId } rows are not displayable.
      try {
        await queryClient.runQuery(
          queryKeys.favoriteProducts(),
          () => favoriteService.listProducts(),
          { staleTime: 5 * 60_000, force: true },
        );
      } catch {
        /* Favorites screen refetches on focus as fallback */
      }
    },
  });
}

// ---------------------------------------------------------------------------
// Cart mutations
// ---------------------------------------------------------------------------
//
// The cart's authoritative server shape is not always an array — it can
// be `{ lines: [...] }`, `{ items: [...] }`, or a bare list. The optimistic
// helpers below normalize those three shapes into a single internal
// "cart lines" representation, mutate it in-place, and write the result
// back to `queryKeys.cart()` (the `["cart"]` slot).
//
// Why this is non-invasive:
//   - The screens still read whatever the cart service returns (the
//     `ICart` interface). The shape is preserved on rollback.
//   - All three helpers (add/remove/modify) follow the canonical optimistic
//     flow: snapshot → apply → onError rollback → onSettled invalidate.

/** A loose line in the cart — fields are best-effort. */
type CartLineLike = {
  _id?: string;
  id?: string;
  inventoryId?: string;
  productId?: string;
  qty?: number;
  quantity?: number;
  [k: string]: unknown;
};

type CartSnapshot = unknown | undefined;

/**
 * Read the cached cart value, or `undefined` if absent. The cart
 * cache is stored under `queryKeys.cart()`.
 */
function readCart(): CartSnapshot {
  return queryClient.getData<unknown>(queryKeys.cart());
}

/**
 * Replace the cached cart value. Wraps `setData` so callers don't
 * have to import the queryClient.
 */
function writeCart(next: unknown): void {
  queryClient.setData(queryKeys.cart(), next);
}

/** Extract the array of cart lines from any known cart shape. */
function linesOf(cart: unknown): CartLineLike[] | null {
  if (Array.isArray(cart)) return cart as CartLineLike[];
  if (cart && typeof cart === "object") {
    const obj = cart as { lines?: unknown; items?: unknown; cartLines?: unknown };
    if (Array.isArray(obj.lines)) return obj.lines as CartLineLike[];
    if (Array.isArray(obj.items)) return obj.items as CartLineLike[];
    if (Array.isArray(obj.cartLines)) return obj.cartLines as CartLineLike[];
  }
  return null;
}

function lineId(line: CartLineLike): string | undefined {
  return line._id ?? line.id;
}

/** True when the given line's id matches `cartLineId`. */
function matchesId(line: CartLineLike, cartLineId: string): boolean {
  return lineId(line) === cartLineId;
}

// ---------------------------------------------------------------------------
// useAddToCart
// ---------------------------------------------------------------------------

export type AddToCartVars = { inventoryId: string; qty: number };
export type AddToCartResult = { inventoryId: string; qty: number };

type AddToCartContext = {
  previous: CartSnapshot;
};

export function useAddToCart(): UseMutationResult<AddToCartResult, AddToCartVars> {
  return useMutation<AddToCartResult, AddToCartVars, AddToCartContext>({
    mutationFn: (vars: AddToCartVars) =>
      cartService.add({ inventoryId: vars.inventoryId, qty: vars.qty }) as unknown as Promise<AddToCartResult>,
    onMutate: (vars) => {
      // Cancel any in-flight reads so the optimistic value isn't
      // overwritten before we return.
      queryClient.cancel(queryKeys.cart());

      const previous = readCart();
      const lines = linesOf(previous);
      if (lines) {
        // Try to merge with an existing line for the same inventory.
        const idx = lines.findIndex(
          (l) => l.inventoryId === vars.inventoryId || l.productId === vars.inventoryId,
        );
        let nextLines: CartLineLike[];
        if (idx >= 0) {
          nextLines = lines.map((l, i) => {
            if (i !== idx) return l;
            const current = Number(l.qty ?? l.quantity ?? 0);
            return { ...l, qty: current + vars.qty, quantity: current + vars.qty };
          });
        } else {
          const placeholder: CartLineLike = {
            _id: `pending-${vars.inventoryId}-${Date.now()}`,
            inventoryId: vars.inventoryId,
            qty: vars.qty,
            quantity: vars.qty,
          };
          nextLines = [...lines, placeholder];
        }
        writeCart(applyLinesShape(previous, nextLines));
      }
      // If the cart cache is empty/unknown, leave it alone — the next
      // read will refetch and converge.
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context) writeCart(context.previous);
    },
    onSettled: () => {
      // Converge to ground truth. Both the exact key and the prefix
      // are invalidated so any sub-keys (cartById) also refetch.
      invalidateQuery(queryKeys.cart());
      invalidateQueryPrefix(["cart"]);
    },
  });
}

// ---------------------------------------------------------------------------
// useRemoveFromCart
// ---------------------------------------------------------------------------

export type RemoveFromCartVars = { cartLineId: string };

type RemoveFromCartContext = {
  previous: CartSnapshot;
};

export function useRemoveFromCart(): UseMutationResult<{ cartLineId: string }, RemoveFromCartVars> {
  return useMutation<{ cartLineId: string }, RemoveFromCartVars, RemoveFromCartContext>({
    mutationFn: (vars: RemoveFromCartVars) =>
      cartService.delete(vars.cartLineId) as unknown as Promise<{ cartLineId: string }>,
    onMutate: (vars) => {
      queryClient.cancel(queryKeys.cart());
      const previous = readCart();
      const lines = linesOf(previous);
      if (lines) {
        const nextLines = lines.filter((l) => !matchesId(l, vars.cartLineId));
        writeCart(applyLinesShape(previous, nextLines));
      }
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context) writeCart(context.previous);
    },
    onSettled: () => {
      invalidateQuery(queryKeys.cart());
      invalidateQueryPrefix(["cart"]);
    },
  });
}

// ---------------------------------------------------------------------------
// useModifyCartLine
// ---------------------------------------------------------------------------

export type ModifyCartLineVars = { cartLineId: string; qty: number };

type ModifyCartLineContext = {
  previous: CartSnapshot;
};

export function useModifyCartLine(): UseMutationResult<{ cartLineId: string; qty: number }, ModifyCartLineVars> {
  return useMutation<{ cartLineId: string; qty: number }, ModifyCartLineVars, ModifyCartLineContext>({
    mutationFn: (vars: ModifyCartLineVars) =>
      cartService.modify(vars.cartLineId, { qty: vars.qty }) as unknown as Promise<{
        cartLineId: string;
        qty: number;
      }>,
    onMutate: (vars) => {
      queryClient.cancel(queryKeys.cart());
      const previous = readCart();
      const lines = linesOf(previous);
      if (lines) {
        const nextLines = lines.map((l) => {
          if (!matchesId(l, vars.cartLineId)) return l;
          return { ...l, qty: vars.qty, quantity: vars.qty };
        });
        writeCart(applyLinesShape(previous, nextLines));
      }
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context) writeCart(context.previous);
    },
    onSettled: () => {
      invalidateQuery(queryKeys.cart());
      invalidateQueryPrefix(["cart"]);
    },
  });
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Write the new lines back into the same shape the cart cache was
 * already in. If the original value is `undefined` or some other
 * unexpected shape, we coerce to `{ lines: next }` so the cache slot
 * has a stable structure.
 */
function applyLinesShape(
  previous: CartSnapshot,
  nextLines: CartLineLike[],
): unknown {
  if (Array.isArray(previous)) return nextLines;
  if (previous && typeof previous === "object") {
    const obj = previous as { lines?: unknown; items?: unknown; cartLines?: unknown };
    if (Array.isArray(obj.lines)) return { ...obj, lines: nextLines };
    if (Array.isArray(obj.items)) return { ...obj, items: nextLines };
    if (Array.isArray(obj.cartLines)) return { ...obj, cartLines: nextLines };
    return { ...obj, lines: nextLines };
  }
  return { lines: nextLines };
}
