/**
 * `/products/*` and inventory lookup endpoints.
 */

import {
  MOCK_PRODUCTS,
  MOCK_PROMO_BY_PRODUCT_ID,
  MOCK_STORES,
  getProductById,
  getProductByUpc,
  type MockProduct,
} from "../data/catalog";
import { matchId, notFound, ok, type MockHandler, type MockRequest } from "../router";

/** Availability rows for a product: which nearby stores stock it, and at what price. */
function availabilityFor(product: MockProduct) {
  return product.storeIds.map((storeId, index) => {
    const store = MOCK_STORES.find((row) => row._id === storeId) ?? MOCK_STORES[0];
    const price = Number(((product.price ?? 2) * (1 + index * 0.04)).toFixed(2));
    return {
      inventoryId: `mock-inv-${product._id}-${store._id}`,
      stationId: store._id,
      stationName: store.name,
      address: store.location?.address,
      location: store.location,
      quantity: 24 + index * 13,
      sku: product.sku,
      status: "IN_STOCK",
      lastUpdatedAt: new Date(Date.now() - index * 3600_000).toISOString(),
      inStock: true,
      price,
      currency: "USD",
      distance: store._distanceText,
      time: store._durationText,
      _distanceMeters: store._distanceMeters,
      _durationSeconds: store._durationSeconds,
      color: ["#FF5C00", "#2E7D32", "#1565C0", "#6A1B9A"][index % 4],
      rating: store.rating,
      reviews: store.rating?.count ?? 0,
      discount: index === 0 ? "10% off" : null,
      popular: ["Bestseller"],
    };
  });
}

/** The compact shape the search + product-detail screens read. */
function productSummary(product: MockProduct) {
  return {
    _id: product._id,
    productId: product.productId,
    name: product.name,
    brand: product.brand,
    category: product.category,
    images: product.images,
    price: product.price,
    currency: product.currency,
    upc: product.upc,
    sizeOrVariant: product.sizeOrVariant,
    description: product.description,
    isPromotional: product.isPromotional,
  };
}

export const mockProductHandlers: MockHandler[] = [
  // GET /products
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "products") return null;
    const categoryId = request.params.categoryId;
    const filtered =
      typeof categoryId === "string" && categoryId
        ? MOCK_PRODUCTS.filter((product) => product.category === categoryId)
        : MOCK_PRODUCTS;
    return ok(filtered);
  },

  // POST /products/nearby-popular
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "products/nearby-popular") return null;
    const body = (request.body ?? {}) as { limit?: number };
    return ok(MOCK_PRODUCTS.slice(0, Math.max(1, Number(body.limit ?? 10))));
  },

  // POST /products → create
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "products") return null;
    return ok(MOCK_PRODUCTS[0]);
  },

  // GET /products/:id
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const productId = matchId(request.path, "products");
    if (!productId) return null;
    const product = getProductById(productId);
    if (!product) return notFound("Product not found");

    const promos = MOCK_PROMO_BY_PRODUCT_ID[product._id];
    return ok({
      ...product,
      promoProductId: promos?.promoProductId,
      promoBadgeLabel: promos?.badgeLabel,
      promoCoinReward: promos?.coinReward,
      availability: availabilityFor(product),
    });
  },

  // PATCH /products/:id, DELETE /products/:id
  (request: MockRequest) => {
    if (request.method !== "patch" && request.method !== "delete") return null;
    const productId = matchId(request.path, "products");
    if (!productId) return null;
    return ok({ success: true, _id: productId });
  },

  // GET /suggestions/inventory/by-product/:id
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const prefix = "suggestions/inventory/by-product";
    const productId = matchId(request.path, prefix);
    if (!productId) return null;
    const product = getProductById(productId);
    if (!product) return ok({ product: null, availability: [] });
    return ok({
      product: productSummary(product),
      availability: availabilityFor(product),
    });
  },

  // GET /suggestions/inventory/by-upc/:upc
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const prefix = "suggestions/inventory/by-upc";
    const upc = matchId(request.path, prefix);
    if (!upc) return null;
    const product = getProductByUpc(upc) ?? MOCK_PRODUCTS[0];
    return ok({
      product: productSummary(product),
      availability: availabilityFor(product),
    });
  },

  // GET /inventories (generic inventory list)
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "inventories") return null;
    return ok(
      MOCK_PRODUCTS.slice(0, 10).map((product, index) => ({
        _id: `mock-inventory-${index}`,
        productId: product._id,
        storeId: MOCK_STORES[index % MOCK_STORES.length]._id,
        quantity: 30 + index * 5,
        price: product.price,
        status: "IN_STOCK",
      })),
    );
  },
];
