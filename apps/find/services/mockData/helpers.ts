/**
 * Lightweight helper utilities for the mock data generators.
 *
 * These helpers keep individual generator files small and DRY by
 * centralizing common operations like ObjectId-like id creation,
 * distance/duration formatting, and pseudo-random selection.
 */

/**
 * Mongo ObjectId-like 24-char hex string. Not cryptographically random
 * — fine for mock data only.
 */
let idCounter = 0;
export function newId(prefix = ""): string {
  idCounter += 1;
  const now = Date.now().toString(16).padStart(8, "0").slice(-8);
  const ctr = idCounter.toString(16).padStart(4, "0").slice(-4);
  const random = Math.floor(Math.random() * 0xffffffff)
    .toString(16)
    .padStart(8, "0")
    .slice(-8);
  const random2 = Math.floor(Math.random() * 0xffff)
    .toString(16)
    .padStart(4, "0")
    .slice(-4);
  return `${prefix}${now}${ctr}${random}${random2}`.slice(0, 24);
}

export function pick<T>(arr: T[], i: number): T {
  if (arr.length === 0) {
    throw new Error("pick: empty array");
  }
  return arr[((i % arr.length) + arr.length) % arr.length];
}

export function pickRandom<T>(arr: T[]): T {
  if (arr.length === 0) {
    throw new Error("pickRandom: empty array");
  }
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randFloat(min: number, max: number, decimals = 2): number {
  const f = Math.random() * (max - min) + min;
  const p = Math.pow(10, decimals);
  return Math.round(f * p) / p;
}

/** Returns a stable [lng, lat] around San Francisco (~37.78, -122.42). */
export function sfCoords(seed: number): [number, number] {
  // Spread ~50km around downtown SF so different "nearby" queries return
  // different store subsets. Uses a deterministic offset per seed so the
  // same store always has the same coordinates.
  const lat = 37.7749 + ((seed * 0.017) % 1 - 0.5) * 0.4;
  const lng = -122.4194 + ((seed * 0.013) % 1 - 0.5) * 0.4;
  return [Number(lng.toFixed(6)), Number(lat.toFixed(6))];
}

/** Format a distance in meters into a human-readable string. */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  const mi = meters / 1609.34;
  if (mi < 10) return `${mi.toFixed(1)} mi`;
  return `${Math.round(mi)} mi`;
}

/** Approximate drive duration in minutes for a distance in meters. */
export function formatDurationMinutes(meters: number): string {
  const mph = 30; // average city speed
  const minutes = Math.max(1, Math.round((meters / 1609.34 / mph) * 60));
  return `${minutes} min`;
}

export function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

export function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

export function minutesAgo(mins: number): string {
  return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

/** Pick a stable subset of the master ID pool. */
export function pickIds<T extends { _id: string }>(pool: T[], count: number): string[] {
  if (pool.length === 0) return [];
  const ids = pool.map((p) => p._id);
  const out: string[] = [];
  for (let i = 0; i < Math.min(count, ids.length); i++) {
    out.push(ids[(i * 3 + Math.floor(Math.random() * pool.length)) % pool.length]);
  }
  // De-dupe while preserving order
  return Array.from(new Set(out));
}

export function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function oneOf<T>(...values: T[]): T {
  return values[Math.floor(Math.random() * values.length)];
}
