/** True when the store participates in Coffee Streak (store detail banner, etc.). */
export function isCoffeeStreakPartnerStore(
  raw: { isStreakPartner?: unknown; status?: unknown } | null | undefined,
): boolean {
  if (!raw || raw.isStreakPartner !== true) return false;
  const status = typeof raw.status === 'string' ? raw.status.toLowerCase() : '';
  if (status && status !== 'active') return false;
  return true;
}
