import React from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { TaskLevel } from '@adipeli/shared-types/src/task';
import { ReceiptScanFlow } from './ReceiptScanModal';

function tierFromParams(raw: unknown): TaskLevel {
  if (raw === 'gold' || raw === 'silver' || raw === 'bronze') return raw;
  return 'bronze';
}

export default function RewardsReceiptScanScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const rewardsTier = tierFromParams((route.params as { rewardsTier?: unknown } | undefined)?.rewardsTier);

  return <ReceiptScanFlow rewardsTier={rewardsTier} onClose={() => navigation.goBack()} />;
}
