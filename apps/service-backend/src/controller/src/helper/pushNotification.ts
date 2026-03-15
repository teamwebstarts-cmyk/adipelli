import logger from '../../../utils/src/logger';

export interface PushNotificationData {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  channel?: 'push' | 'inapp' | 'email' | 'sms';
}

/**
 * Send a push notification to a user via Expo Push Notifications
 */
export const sendPushNotification = async (
  pushToken: string,
  notification: PushNotificationData
): Promise<boolean> => {
  try {
    // Validate Expo push token format
    if (!pushToken.startsWith('ExponentPushToken[') && !pushToken.startsWith('ExpoPushToken[')) {
      logger.warn('[PushNotification] Invalid Expo push token format:', pushToken);
      return false;
    }

    // Send via Expo's push notification service
    const message = {
      to: pushToken,
      sound: 'default',
      title: notification.title,
      body: notification.body,
      data: notification.data || {},
      priority: 'high',
      channelId: 'default',
      badge: 0,
    };

    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();
    // Expo API returns { data: [{ status: 'ok', id: '...' }] } or { data: [{ status: 'error', message: '...', details: {...} }] }
    const receipt = Array.isArray(result.data) ? result.data[0] : result.data;
    const ok = receipt && receipt.status === 'ok';

    if (ok) {
      logger.info('[PushNotification] Push notification sent successfully to', pushToken);
      return true;
    } else {
      const errMsg = receipt?.message ?? 'Unknown error';
      const errDetails = receipt?.details ? JSON.stringify(receipt.details) : '';
      logger.error('[PushNotification] Expo push failed:', { errMsg, errDetails, receipt, result });
      return false;
    }
  } catch (error) {
    logger.error('[PushNotification] Error sending push notification:', error);
    return false;
  }
};

/**
 * Create an in-app notification in the database
 * @param NotificationModel - The Notification model from (req as any).models.notification
 * @param notification - The notification data
 */
export const createInAppNotification = async (
  NotificationModel: any,
  notification: PushNotificationData
): Promise<boolean> => {
  try {
    if (!NotificationModel) {
      logger.warn('[PushNotification] NotificationModel not provided, skipping in-app notification');
      return false;
    }
    
    await NotificationModel.create({
      userId: notification.userId,
      channel: 'inapp',
      title: notification.title,
      body: notification.body,
      data: notification.data || {},
      read: false,
      createdAt: new Date(),
    });

    logger.info('[PushNotification] In-app notification created for user:', notification.userId);
    return true;
  } catch (error) {
    logger.error('[PushNotification] Error creating in-app notification:', error);
    return false;
  }
};

/**
 * Send notification to user (both push and in-app)
 * @param NotificationModel - The Notification model from (req as any).models.notification
 */
export const sendNotificationToUser = async (
  NotificationModel: any,
  userId: string,
  pushToken: string | null | undefined,
  notification: Omit<PushNotificationData, 'userId'>
): Promise<{ push: boolean; inapp: boolean }> => {
  const result = {
    push: false,
    inapp: false,
  };

  // Always create in-app notification
  result.inapp = await createInAppNotification(NotificationModel, {
    userId,
    ...notification,
  });

  // Send push notification if push token is available
  if (pushToken) {
    result.push = await sendPushNotification(pushToken, {
      userId,
      ...notification,
    });
  }

  return result;
};

/**
 * Send low stock alert notification
 * @param NotificationModel - The Notification model from (req as any).models.notification
 */
export const sendLowStockAlert = async (
  NotificationModel: any,
  userId: string,
  pushToken: string | null | undefined,
  productName: string,
  currentStock: number,
  threshold: number
): Promise<void> => {
  await sendNotificationToUser(NotificationModel, userId, pushToken, {
    title: 'Low Stock Alert',
    body: `${productName} is running low! Current stock: ${currentStock} (threshold: ${threshold})`,
    data: {
      type: 'low_stock',
      productName,
      currentStock: currentStock.toString(),
      threshold: threshold.toString(),
    },
  });
};

/**
 * Send out of stock alert notification
 * @param NotificationModel - The Notification model from (req as any).models.notification
 */
export const sendOutOfStockAlert = async (
  NotificationModel: any,
  userId: string,
  pushToken: string | null | undefined,
  productName: string
): Promise<void> => {
  await sendNotificationToUser(NotificationModel, userId, pushToken, {
    title: 'Out of Stock Alert',
    body: `${productName} is out of stock! Please restock immediately.`,
    data: {
      type: 'out_of_stock',
      productName,
    },
  });
};

/**
 * Remove stock alerts for a product when stock is replenished
 * This is called when status improves (OUT_OF_STOCK/LOW_STOCK → IN_STOCK)
 * @param NotificationModel - The Notification model from (req as any).models.notification
 * @param userId - The user ID to remove notifications for
 * @param productName - The product name to match in notification data
 */
export const removeStockAlertsForProduct = async (
  NotificationModel: any,
  userId: string,
  productName: string
): Promise<number> => {
  try {
    if (!NotificationModel) {
      logger.warn('[PushNotification] NotificationModel not provided, skipping removal');
      return 0;
    }

    // Remove all low_stock and out_of_stock notifications for this product
    const result = await NotificationModel.deleteMany({
      userId,
      channel: 'inapp',
      $or: [
        { 'data.type': 'low_stock', 'data.productName': productName },
        { 'data.type': 'out_of_stock', 'data.productName': productName },
      ],
    });

    const deletedCount = result.deletedCount || 0;
    if (deletedCount > 0) {
      logger.info(`[PushNotification] Removed ${deletedCount} stock alert(s) for product: ${productName}`);
    }

    return deletedCount;
  } catch (error) {
    logger.error('[PushNotification] Error removing stock alerts:', error);
    return 0;
  }
};

/**
 * Send product approval pending notification
 * @param NotificationModel - The Notification model from (req as any).models.notification
 */
export const sendProductPendingApprovalNotification = async (
  NotificationModel: any,
  userId: string,
  pushToken: string | null | undefined,
  productName: string
): Promise<void> => {
  await sendNotificationToUser(NotificationModel, userId, pushToken, {
    title: 'Product Under Review',
    body: `Your product "${productName}" is pending approval from an administrator.`,
    data: {
      type: 'product_pending_approval',
      productName,
    },
  });
};

/**
 * Send product approved notification
 * @param NotificationModel - The Notification model from (req as any).models.notification
 */
export const sendProductApprovedNotification = async (
  NotificationModel: any,
  userId: string,
  pushToken: string | null | undefined,
  productName: string
): Promise<void> => {
  await sendNotificationToUser(NotificationModel, userId, pushToken, {
    title: 'Product Approved',
    body: `Great news! Your product "${productName}" has been approved and is now live.`,
    data: {
      type: 'product_approved',
      productName,
    },
  });
};

/**
 * Get all users who should receive store notifications (owner + store managers)
 * Returns array of { userId, pushToken } - store owner and all store managers
 */
export const getStoreNotificationRecipients = async (
  Store: any,
  User: any,
  store: { ownerId?: any; storeManagers?: any[] }
): Promise<Array<{ userId: string; pushToken: string | null | undefined }>> => {
  if (!store) return [];
  const userIds: string[] = [];
  if (store.ownerId) userIds.push(store.ownerId.toString());
  if (store.storeManagers && Array.isArray(store.storeManagers)) {
    for (const id of store.storeManagers) {
      const strId = id?.toString?.() || String(id);
      if (strId && !userIds.includes(strId)) userIds.push(strId);
    }
  }
  if (userIds.length === 0) return [];
  const users = await User.find({ _id: { $in: userIds } }).select("_id pushToken").lean();
  return users.map((u: any) => ({
    userId: u._id.toString(),
    pushToken: u.pushToken,
  }));
};

/**
 * Send store approved notification - notifies store owner and store managers when admin approves their store
 * @param NotificationModel - The Notification model from (req as any).models.notification
 */
export const sendStoreApprovedNotification = async (
  NotificationModel: any,
  userId: string,
  pushToken: string | null | undefined,
  storeName: string
): Promise<void> => {
  await sendNotificationToUser(NotificationModel, userId, pushToken, {
    title: 'Store Approved',
    body: `Your store "${storeName}" has been verified and approved. You can now start managing your inventory and sales.`,
    data: {
      type: 'store_approved',
      storeName,
    },
  });
};

/**
 * Send coupon revealed notification (customer scratched a coupon) - for Find app
 */
export const sendCouponRevealedNotification = async (
  NotificationModel: any,
  userId: string,
  pushToken: string | null | undefined,
  couponName: string
): Promise<void> => {
  await sendNotificationToUser(NotificationModel, userId, pushToken, {
    title: 'Coupon Revealed',
    body: `You revealed a coupon: ${couponName}. Use it at checkout!`,
    data: {
      type: 'coupon_revealed',
      screen: 'rewards',
      couponName,
    },
  });
};

/**
 * Send coupon redeemed notification (owner scanned customer's coupon) - for Find app
 */
export const sendCouponRedeemedNotification = async (
  NotificationModel: any,
  userId: string,
  pushToken: string | null | undefined,
  couponName: string,
  storeName?: string
): Promise<void> => {
  const where = storeName ? ` at ${storeName}` : '';
  await sendNotificationToUser(NotificationModel, userId, pushToken, {
    title: 'Coupon Redeemed',
    body: `Your coupon "${couponName}" was redeemed successfully${where}.`,
    data: {
      type: 'coupon_redeemed',
      screen: 'rewards',
      couponName,
    },
  });
};
