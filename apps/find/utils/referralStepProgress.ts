import type { ReferralRecord } from '@/services/referral';
import {
  REFERRAL_HISTORY_COPY,
  REFERRAL_HISTORY_ICONS,
  REFERRAL_HISTORY_STATUS_STYLES,
} from '@/screens/ReferralHistory/referralHistoryScreenAssets';

export type ReferralProgressStatus = 'completed' | 'pending' | 'in_progress';

export function getReferralProgressStatus(record: ReferralRecord): ReferralProgressStatus {
  if (record.rewardCredited) return 'completed';
  if (record.step1Complete && !record.step2Complete) return 'in_progress';
  return 'pending';
}

export function getSignedUpStepIcon(status: ReferralProgressStatus) {
  if (status === 'in_progress') return REFERRAL_HISTORY_ICONS.stepCheckBlue;
  if (status === 'pending') return REFERRAL_HISTORY_ICONS.stepCheckYellow;
  return REFERRAL_HISTORY_ICONS.stepCheckGreen;
}

export function getFirstScanStepIcon(record: ReferralRecord) {
  return record.step2Complete
    ? REFERRAL_HISTORY_ICONS.stepCheckGreen
    : REFERRAL_HISTORY_ICONS.stepEmpty;
}

export function getReferralStatusLabel(status: ReferralProgressStatus): string {
  if (status === 'completed') return REFERRAL_HISTORY_COPY.statusCompleted;
  if (status === 'in_progress') return REFERRAL_HISTORY_COPY.statusInProgress;
  return REFERRAL_HISTORY_COPY.statusPending;
}

export function getReferralStatusStyle(status: ReferralProgressStatus) {
  return REFERRAL_HISTORY_STATUS_STYLES[status];
}

if (__DEV__) {
  const sample: ReferralRecord = {
    _id: '1',
    referredUserId: 'u',
    status: 'SIGNED_UP',
    rewardAmount: 50,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    step1Complete: true,
    step2Complete: false,
    rewardCredited: false,
  };
  console.assert(getReferralProgressStatus(sample) === 'in_progress');
  console.assert(getFirstScanStepIcon(sample) === REFERRAL_HISTORY_ICONS.stepEmpty);
}
