/** ponytail: stale-response guards for concurrent refresh calls */

export function isLatestRequest(requestId: number, latestId: number): boolean {
  return requestId === latestId;
}

export function coordsCacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(6)}_${lng.toFixed(6)}`;
}

export function shouldFetchForCoords(
  lastKey: string | null,
  lat: number,
  lng: number,
): boolean {
  return lastKey !== coordsCacheKey(lat, lng);
}
