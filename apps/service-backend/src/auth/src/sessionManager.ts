import { Request } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Session, AccessProfile, ClientDevice } from './session';
import { Exception } from '../../utils/src/exception';
import * as util from 'util';

// Session store interface
interface ISessionStore {
  get(sessionId: string): Session | null;
  getByUserId(userId: string): Session[];
  add(session: Session): void;
  remove(sessionId: string): boolean;
  removeAllForUser(userId: string): boolean;
  removeExpired(): number;
}

// In-memory implementation of session store
class InMemorySessionStore implements ISessionStore {
  private sessions = new Map<string, Session>();
  private userSessions = new Map<string, Set<string>>();

  get(sessionId: string): Session | null {
    return this.sessions.get(sessionId) || null;
  }

  getByUserId(userId: string): Session[] {
    const sessionIds = this.userSessions.get(userId) || new Set<string>();
    return Array.from(sessionIds)
      .map(id => this.sessions.get(id))
      .filter(session => session !== undefined) as Session[];
  }

  add(session: Session): void {
    this.sessions.set(session.sessionId, session);
    if (!this.userSessions.has(session.userId)) {
      this.userSessions.set(session.userId, new Set<string>());
    }
    this.userSessions.get(session.userId)!.add(session.sessionId);
  }

  remove(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;
    this.sessions.delete(sessionId);
    const userSessions = this.userSessions.get(session.userId);
    if (userSessions) {
      userSessions.delete(sessionId);
      if (userSessions.size === 0) {
        this.userSessions.delete(session.userId);
      }
    }
    return true;
  }

  removeAllForUser(userId: string): boolean {
    const sessionIds = this.userSessions.get(userId);
    if (!sessionIds) return false;
    for (const sessionId of sessionIds) {
      this.sessions.delete(sessionId);
    }
    this.userSessions.delete(userId);
    return true;
  }

  removeExpired(): number {
    const now = new Date();
    let count = 0;
    for (const [sessionId, session] of this.sessions.entries()) {
      if (session.expireAt <= now) {
        this.remove(sessionId);
        count++;
      }
    }
    return count;
  }
}

// Singleton session store
const sessionStore = new InMemorySessionStore();

// ponytail: hourly sweep; Mongo jwtId records are the durable source after restart
const expiredSweep = setInterval(() => sessionStore.removeExpired(), 60 * 60 * 1000);
if (typeof expiredSweep.unref === "function") expiredSweep.unref();

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

async function hydrateSessionFromMongo(sessionId: string): Promise<Session | null> {
  try {
    const { databaseManager } = await import("../../database/src/index");
    const models = databaseManager.getModels();
    const SessionModel = models.session;
    if (!SessionModel) return null;

    const mongoSession = await SessionModel.findOne({ jwtId: sessionId }).lean();
    if (!mongoSession?.userId) return null;

    const user = await models.user.findById(mongoSession.userId);
    if (!user) return null;

    const plainUser = user && typeof user.toObject === "function" ? user.toObject() : user;
    const expireAt = new Date(
      mongoSession.lastSeenAt
        ? new Date(mongoSession.lastSeenAt).getTime() + SESSION_TTL_MS
        : Date.now() + SESSION_TTL_MS,
    );
    if (expireAt <= new Date()) return null;

    const restored: Session = {
      sessionId,
      userId: String(mongoSession.userId),
      accessProfile: { role: plainUser.role },
      device: {
        ip: "",
        userAgent: "",
        deviceId: mongoSession.deviceId,
      },
      expireAt,
      createdAt: mongoSession.lastSeenAt ? new Date(mongoSession.lastSeenAt) : new Date(),
      user: plainUser,
    };
    sessionStore.add(restored);
    // ponytail: fire-and-forget — keeps Mongo session alive for post-restart JWT hydrate
    void (async () => {
      try {
        const { databaseManager } = await import("../../database/src/index");
        const SessionModel = databaseManager.getModels().session;
        if (SessionModel) {
          await SessionModel.updateOne({ jwtId: sessionId }, { lastSeenAt: new Date() });
        }
      } catch {
        /* non-fatal */
      }
    })();
    return restored;
  } catch {
    return null;
  }
}

// Internal helpers
function extractDeviceInfo(req: Request): ClientDevice {
  const getHeader = (name: string): string | undefined => {
    const value = req.headers[name];
    return typeof value === 'string' ? value : Array.isArray(value) ? value[0] : undefined;
  };

  return {
    ip: req.ip as any,
    userAgent: req.headers['user-agent'] || '',
    deviceId: getHeader('device-id'),
    deviceName: getHeader('x-device-name'),
    devicePlatform: getHeader('x-device-platform'),
    deviceModel: getHeader('x-device-model'),
    deviceOS: getHeader('x-device-os'),
  };
}

async function removeExpiredSessions(userId: string): Promise<void> {
  const sessions = sessionStore.getByUserId(userId);
  const now = new Date();
  for (const session of sessions) {
    if (session.expireAt <= now) {
      sessionStore.remove(session.sessionId);
    }
  }
}

// Exported API

/**
 * Add a new session during login
 */
export async function addSession(
  req: Request,
  userId: string,
  accessProfile: AccessProfile,
  user: any,
  force: boolean = false
): Promise<Session> {
  await removeExpiredSessions(userId);
  const sessionId = uuidv4();
  const deviceInfo = extractDeviceInfo(req);
  const expireAt = new Date();
  expireAt.setHours(expireAt.getHours() + 24);
  const session: Session = {
    sessionId,
    userId,
    accessProfile,
    device: deviceInfo,
    expireAt,
    createdAt: new Date(),
    user
  };
  sessionStore.add(session);
  return session;
}

/**
 * Remove a specific session
 */
export async function removeSession(sessionId: string): Promise<boolean> {
  return sessionStore.remove(sessionId);
}

/**
 * Get a session by its ID
 */
export async function getSession(sessionId: string): Promise<Session | null> {
  const session = sessionStore.get(sessionId);
  if (session) {
    if (session.expireAt <= new Date()) {
      sessionStore.remove(sessionId);
      return null;
    }
    return session;
  }
  return hydrateSessionFromMongo(sessionId);
}

/** Re-hydrate an in-memory session after a process restart. */
export function restoreSession(session: Session): void {
  sessionStore.add(session);
}

/**
 * Get all sessions for a user
 */
export async function getSessions(userId: string): Promise<Session[]> {
  return sessionStore.getByUserId(userId);
}

/**
 * Check for conflicting sessions based on device information
 */
export async function checkSessionConflicts(
  userId: string,
  req: Request,
  role: string,
  force: boolean = false
): Promise<void> {
  let sessions = sessionStore.getByUserId(userId);
  if (sessions.length === 0) return;
  const now = new Date();
  // remove expired sessions
  for (const session of sessions.filter(s => s.expireAt <= now)) {
    sessionStore.remove(session.sessionId);
  }
  sessions = sessions.filter(s => s.expireAt > now);
  if (sessions.length === 0) return;

  // If force login, invalidate all existing sessions and return
  if (force) {
    for (const session of sessions) {
      sessionStore.remove(session.sessionId);
    }
    return;
  }

  // Not forcing login - throw conflict exception
  const deviceInfo = extractDeviceInfo(req);
  const sameDeviceSession = sessions.find(session =>
    util.isDeepStrictEqual(session.device, deviceInfo));

  // Optional: Handle same device login differently if needed

  // Throw conflict exception with all existing sessions
  throw new Exception(
    'Session Already Exists',
    Exception.Type.SessionConflict,
    {
      userId,
      existingSessions: sessions
    }
  );
}

/**
 * Remove all sessions for a user
 */
export async function removeAllUserSessions(userId: string): Promise<boolean> {
  return sessionStore.removeAllForUser(userId);
}

/**
 * Get the count of active sessions for a user
 */
export async function getSessionCount(userId: string): Promise<number> {
  const sessions = await getSessions(userId);
  const now = new Date();
  return sessions.filter(session => session.expireAt > now).length;
} 