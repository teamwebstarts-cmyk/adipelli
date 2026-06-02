import { useQuery } from '@tanstack/react-query';
import { adCampaignService } from '../services';

export const adCampaignsQueryKeys = {
  all: ['ad-campaigns'] as const,
  active: (audience: string, adminOnly: boolean) =>
    ['ad-campaigns', 'active', audience, adminOnly] as const,
};

/**
 * Fetches active ad campaigns. staleTime = 30 min because banners change very
 * rarely (admin-uploaded). This avoids a full network round-trip on every login.
 */
export function useAdCampaignsQuery(
  audience: string,
  options?: { adminOnly?: boolean; enabled?: boolean }
) {
  const adminOnly = options?.adminOnly ?? false;
  const enabled = options?.enabled ?? true;

  return useQuery({
    queryKey: adCampaignsQueryKeys.active(audience, adminOnly),
    queryFn: () => adCampaignService.getActive({ audience, adminOnly }),
    enabled,
    staleTime: 1000 * 60 * 30, // 30 min
    gcTime: 1000 * 60 * 60,    // 1 hour
  });
}
