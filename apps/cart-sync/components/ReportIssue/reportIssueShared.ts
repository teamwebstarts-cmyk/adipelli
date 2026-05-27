import { StyleSheet } from 'react-native';
import type { IssueStatus } from '@adipeli/shared-types/src/issue';

export const REPORT_ISSUE_FIGMA_W = 428;

export const REPORT_ISSUE_P = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  subtitle: '#515151',
  body: '#2a2929',
  muted: '#9f9e9e',
  placeholder: '#9f9e9e',
  green: '#083b30',
  linkGreen: '#04c129',
  cardBorder: '#efefef',
  inputBorder: '#dddddd',
  handle: '#d9d9d9',
  iconBadgeBg: 'rgba(4,193,41,0.15)',
  iconBadgeBorder: 'rgba(4,193,41,0.15)',
  chatWell: '#f7f7f7',
  bannerBg: 'rgba(4,193,41,0.08)',
  bannerBorder: 'rgba(4,193,41,0.2)',
  headerOnline: '#04c129',
};

export const REPORT_ISSUE_STATUS: Record<
  IssueStatus,
  { label: string; color: string; bg: string; strip: string }
> = {
  open: { label: 'Open', color: '#f51414', bg: 'rgba(245,20,20,0.08)', strip: '#f51414' },
  in_progress: { label: 'In Progress', color: '#b45309', bg: 'rgba(255,197,8,0.13)', strip: '#ffc508' },
  resolved: { label: 'Resolved', color: '#083b30', bg: 'rgba(4,193,41,0.1)', strip: '#04c129' },
  closed: { label: 'Closed', color: REPORT_ISSUE_P.muted, bg: '#f3f3f3', strip: '#9f9e9e' },
};

export function reportIssueU(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

export function reportIssueCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 5,
  };
}

export function formatIssueDate(d: Date | string) {
  const date = typeof d === 'string' ? new Date(d) : d;
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just Now';
  if (mins < 60) return `${mins} Min Ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} Hr Ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} Day${days === 1 ? '' : 's'} Ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** Chat bubble timestamp — Figma 338:2289 (e.g. 12:45 PM). */
export function formatIssueMessageTime(d: Date | string) {
  const date = typeof d === 'string' ? new Date(d) : d;
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatIssueMessageCount(comments?: unknown[]) {
  const count = Math.max(1, (comments?.length ?? 0) + 1);
  return `${count} Message`;
}

/** True when the bubble should align as the reporter (right/green) in cart-sync Support Chat. */
export function isOwnIssueComment(
  commentUserId: string | undefined,
  issueUserId: string | undefined,
  role: 'user' | 'admin',
  currentUserId?: string,
) {
  const reporterId = currentUserId ?? issueUserId;
  if (commentUserId && reporterId && commentUserId === reporterId) {
    return true;
  }
  if (role === 'admin') return false;
  return role === 'user';
}

export const reportIssueStyles = StyleSheet.create({
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  statusPillText: {
    fontFamily: 'Parkinsans_500Medium',
    textTransform: 'capitalize',
  },
});
