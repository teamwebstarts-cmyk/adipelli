import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import {INotification} from "@adipeli/shared-types/src/notification"

const SMART_NEARBY_LAST_MS_KEY = "smart_nearby_last_sync_ms";
const SMART_NEARBY_LAST_BUCKET_KEY = "smart_nearby_last_geo_bucket";
const SMART_NEARBY_MIN_INTERVAL_MS = 4 * 60 * 60 * 1000;

export class Notification {
  private readonly mfind!: ReturnType<typeof memoizeFind<INotification[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<INotification>>;


  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<INotification[]>(this.mountPath, { useAuth: true });
    this.mget = memoizeGet<INotification>(this.mountPath, { useAuth: true });
  }

  async find(queryParams?: { categoryId?: string } & { [key: string]: any }): Promise<INotification[]> {
    return await this.mfind(queryParams);
  }

  async add(properties: { [key: string]: any }): Promise<INotification> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as INotification;
  }

  async get(entityId: string): Promise<INotification | undefined> {
    return await this.mget(entityId);
  }

  async delete(entityId: string): Promise<INotification> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`);
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<INotification> {
    this.clearCache();
    return await apiWithAuth.patch(`${this.mountPath}/${entityId}`, properties) as INotification;
  }

  async getUnread(userId: string, channel?: string): Promise<INotification[]> {
    const params: any = { userId };
    if (channel) params.channel = channel;
    return await apiWithAuth.get(`${this.mountPath}/unread`, { params }) as INotification[];
  }

  async getUnreadCount(userId: string, channel?: string): Promise<{ userId: string; count: number }> {
    const params: any = { userId };
    if (channel) params.channel = channel;
    return await apiWithAuth.get(`${this.mountPath}/unread-count`, { params }) as { userId: string; count: number };
  }

  async markAsRead(notificationId: string): Promise<INotification> {
    this.clearCache();
    return await apiWithAuth.put(`${this.mountPath}/${notificationId}/read`) as INotification;
  }

  async markAllAsRead(userId: string, channel?: string): Promise<{ modifiedCount: number }> {
    this.clearCache();
    const body: any = { userId };
    if (channel) body.channel = channel;
    return await apiWithAuth.put(`${this.mountPath}/mark-all-read`, body) as { modifiedCount: number };
  }

  /**
   * Finder-only: sync in-app smart nearby notification (throttled per geo bucket + 4h window).
   */
  async syncSmartNearby(params: {
    lat: number;
    lng: number;
    radius?: number;
    limit?: number;
    timezone?: string;
  }): Promise<{ created?: boolean; skipped?: boolean; reason?: string }> {
    const { lat, lng, radius, limit, timezone } = params;
    // ~100 m buckets — toFixed(2) conflated coords <1.1 km apart (SVC-H11)
    const bucket = `${(lat * 1000).toFixed(0)}_${(lng * 1000).toFixed(0)}`;
    const now = Date.now();
    try {
      const [lastMsRaw, lastBucket] = await AsyncStorage.multiGet([
        SMART_NEARBY_LAST_MS_KEY,
        SMART_NEARBY_LAST_BUCKET_KEY,
      ]);
      const lastMs = lastMsRaw[1] ? Number(lastMsRaw[1]) : 0;
      if (
        lastBucket[1] === bucket &&
        Number.isFinite(lastMs) &&
        now - lastMs < SMART_NEARBY_MIN_INTERVAL_MS
      ) {
        return { skipped: true };
      }
    } catch {
      // proceed if storage fails
    }

    const body: Record<string, unknown> = { lat, lng };
    if (radius != null) body.radius = radius;
    if (limit != null) body.limit = limit;
    if (timezone) body.timezone = timezone;

    const res = (await apiWithAuth.post(
      `${this.mountPath}/smart-nearby`,
      body
    )) as { created?: boolean; reason?: string };

    try {
      await AsyncStorage.multiSet([
        [SMART_NEARBY_LAST_MS_KEY, String(now)],
        [SMART_NEARBY_LAST_BUCKET_KEY, bucket],
      ]);
    } catch {
      // ignore
    }

    if (res?.created) {
      this.clearCache();
    }

    return res ?? {};
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}

