/**
 * Utility functions for creating inventory-related notifications
 * 
 * @example
 * // Check all inventory and create notifications for low/out of stock items
 * import { checkInventoryAndCreateNotifications } from '../utils/inventoryNotifications';
 * 
 * const notificationsCreated = await checkInventoryAndCreateNotifications(userId, storeId);
 * console.log(`Created ${notificationsCreated} notifications`);
 * 
 * @example
 * // Create a notification when a single product goes low/out of stock
 * import { createInventoryNotification } from '../utils/inventoryNotifications';
 * 
 * await createInventoryNotification(
 *   userId,
 *   product.name,
 *   quantity,
 *   thresholdLow,
 *   InventoryStatus.LOW_STOCK,
 *   productId,
 *   storeId
 * );
 */

import { notificationService, inventoryService, productService } from "../services";
import { INotification } from "@adipeli/shared-types/src/notification";
import { InventoryStatus, IInventory } from "@adipeli/shared-types/src/inventory";
import { IProduct } from "@adipeli/shared-types/src/product";

/**
 * Check inventory and create notifications for low stock and out of stock items
 * @param userId - User ID to send notifications to
 * @param storeId - Store ID to check inventory for
 * @returns Number of notifications created
 */
export async function checkInventoryAndCreateNotifications(
  userId: string,
  storeId: string
): Promise<number> {
  try {
    // Get inventory for the store
    const inventory = await inventoryService.getByStore(storeId);
    if (!inventory || !inventory.products || inventory.products.length === 0) {
      return 0;
    }

    let notificationsCreated = 0;

    // Check each product in inventory
    for (const invProduct of inventory.products) {
      const productId = typeof invProduct.productId === 'string' 
        ? invProduct.productId 
        : (invProduct.productId as any)?._id || invProduct.productId;

      if (!productId) continue;

      // Get product details
      let product: IProduct | undefined;
      try {
        product = await productService.get(productId);
      } catch (err) {
        console.warn(`[InventoryNotifications] Could not fetch product ${productId}:`, err);
        continue;
      }

      if (!product) continue;

      const productName = product.name || "Unknown Product";
      const quantity = invProduct.quantity || 0;
      const thresholdLow = invProduct.thresholdLow || 5;
      const status = invProduct.status;

      // Check if we need to create a notification
      if (status === InventoryStatus.OUT_OF_STOCK) {
        // Create out of stock notification
        await notificationService.add({
          userId,
          channel: "inapp",
          title: "Out of Stock Alert",
          body: `${productName} - No units remaining. Please restock immediately.`,
          data: {
            type: "out_of_stock",
            productId: productId.toString(),
            storeId: storeId.toString(),
          },
        });
        notificationsCreated++;
      } else if (status === InventoryStatus.LOW_STOCK && quantity > 0) {
        // Create low stock notification
        await notificationService.add({
          userId,
          channel: "inapp",
          title: "Low Stock Alert",
          body: `${productName} - Only ${quantity} unit${quantity !== 1 ? 's' : ''} left. Threshold: ${thresholdLow}. Consider restocking soon.`,
          data: {
            type: "low_stock",
            productId: productId.toString(),
            storeId: storeId.toString(),
            quantity: quantity.toString(),
            thresholdLow: thresholdLow.toString(),
          },
        });
        notificationsCreated++;
      }
    }

    console.log(`[InventoryNotifications] Created ${notificationsCreated} notifications for store ${storeId}`);
    return notificationsCreated;
  } catch (err: any) {
    console.error("[InventoryNotifications] Error checking inventory and creating notifications:", err);
    throw err;
  }
}

/**
 * Create a single notification for a specific inventory item
 * @param userId - User ID to send notification to
 * @param productName - Name of the product
 * @param quantity - Current quantity
 * @param thresholdLow - Low stock threshold
 * @param status - Inventory status
 * @param productId - Product ID
 * @param storeId - Store ID
 */
export async function createInventoryNotification(
  userId: string,
  productName: string,
  quantity: number,
  thresholdLow: number,
  status: InventoryStatus,
  productId: string,
  storeId: string
): Promise<void> {
  try {
    if (status === InventoryStatus.OUT_OF_STOCK) {
      await notificationService.add({
        userId,
        channel: "inapp",
        title: "Out of Stock Alert",
        body: `${productName} - No units remaining. Please restock immediately.`,
        data: {
          type: "out_of_stock",
          productId: productId.toString(),
          storeId: storeId.toString(),
        },
      });
    } else if (status === InventoryStatus.LOW_STOCK && quantity > 0) {
      await notificationService.add({
        userId,
        channel: "inapp",
        title: "Low Stock Alert",
        body: `${productName} - Only ${quantity} unit${quantity !== 1 ? 's' : ''} left. Threshold: ${thresholdLow}. Consider restocking soon.`,
        data: {
          type: "low_stock",
          productId: productId.toString(),
          storeId: storeId.toString(),
          quantity: quantity.toString(),
          thresholdLow: thresholdLow.toString(),
        },
      });
    }
  } catch (err: any) {
    console.error("[InventoryNotifications] Error creating notification:", err);
    throw err;
  }
}
