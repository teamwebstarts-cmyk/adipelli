import { IInventory, InventoryStatus } from '@adipeli/shared-types/src/inventory';
import type { IProduct } from '@adipeli/shared-types/src/product';

export type InventoryUiProduct = {
  id: string;
  inventoryId: string;
  productInventoryId: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  upc: string;
  sizeOrVariant: string | string[];
  price: string;
  stock: string;
  barcode: string;
  image: string;
  images: string[];
  status: string;
  variants: string;
  storeId?: string;
  productId: string;
  thresholdLow: number;
  isDataIncomplete?: boolean;
  tag?: string;
};

export function mapInventoryStatusToUI(status: InventoryStatus): string {
  switch (status) {
    case InventoryStatus.IN_STOCK:
      return 'In Stock';
    case InventoryStatus.LOW_STOCK:
      return 'Low Stock';
    case InventoryStatus.OUT_OF_STOCK:
      return 'Out of Stock';
    default:
      return 'Unknown';
  }
}

export function formatInventoryProductName(product: { brand?: string; name?: string }): string {
  const brand = product.brand || '';
  const name = product.name || 'Unknown Product';
  return brand ? `${brand} ${name}` : name;
}

/** Maps store inventory documents to the list-card UI product shape (same as Inventory screen). */
export function inventoryItemsToUiProducts(
  inventories: IInventory[],
  storeProductPriceByProductId: Record<string, number> = {},
): InventoryUiProduct[] {
  return inventories.flatMap((inv) => {
    if (!inv.products || inv.products.length === 0) return [];

    const populatedProducts = (inv as { products?: unknown[] }).products || [];

    return populatedProducts.map((invProduct: any, index: number) => {
      let productId: string;
      let product: Record<string, unknown> = {};

      if (typeof invProduct.productId === 'string') {
        productId = invProduct.productId;
        product = {};
      } else if (invProduct.productId && typeof invProduct.productId === 'object') {
        product = invProduct.productId;
        productId = String(invProduct.productId._id || invProduct.productId);
      } else {
        productId = String(invProduct.productId || '');
        product = {};
      }

      const isDataIncomplete =
        typeof invProduct.productId === 'string' ||
        !product.name ||
        product.name === 'Unknown Product' ||
        (!product.brand && !product.name);

      const configPrice = storeProductPriceByProductId[productId];

      return {
        id: `${inv._id}-${index}`,
        inventoryId: inv._id || '',
        productInventoryId: productId,
        name: (product.name as string) || 'Unknown Product',
        description: (product.description as string) || '',
        category: (product.category as string) || 'Uncategorized',
        brand: (product.brand as string) || '',
        upc: (product.upc as string) || '',
        sizeOrVariant: (product.sizeOrVariant as string | string[]) || '',
        price: configPrice != null ? String(configPrice) : '',
        stock: invProduct.quantity?.toString() || '0',
        barcode: (product.barcode as string) || '',
        image: '📦',
        images: (product.images as string[]) || [],
        status: mapInventoryStatusToUI(invProduct.status),
        variants: (product.variants as string) || 'Standard',
        storeId: inv.storeId as string | undefined,
        productId,
        thresholdLow: invProduct.thresholdLow || 0,
        isDataIncomplete,
        tag: (product.tag as string) || 'old',
      };
    });
  });
}

export function inventoryUiProductToNavParam(product: InventoryUiProduct): IProduct & {
  inventoryId?: string;
  productInventoryId?: string;
  stock?: string | number;
} {
  return {
    _id: product.productInventoryId as unknown as IProduct['_id'],
    productId: product.productId as unknown as IProduct['productId'],
    name: product.name,
    brand: product.brand,
    category: product.category as IProduct['category'],
    images: product.images,
    upc: product.upc,
    tag: (product.tag || 'old') as IProduct['tag'],
    inventoryId: product.inventoryId,
    productInventoryId: product.productInventoryId,
    stock: product.stock,
  } as IProduct & {
    inventoryId?: string;
    productInventoryId?: string;
    stock?: string | number;
  };
}
