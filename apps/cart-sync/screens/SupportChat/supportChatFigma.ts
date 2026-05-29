/**
 * Figma 338:2289 — Support Chat screen tokens (428pt frame).
 */

export { reportIssueU as u } from '../../components/ReportIssue/reportIssueShared';

export const SUPPORT_CHAT_FIGMA = {
  frameWidth: 428,

  /** Header band 338:2303 — 193pt green hero (152 base + 41 extra). */
  headerBandPt: 193,
  headerExtraBandPt: 41,
  headerBottomPadPt: 18,
  headerIconPt: 50,
  headerIconGapPt: 10,

  /** Issue card 420:974 */
  issueCardPadTopPt: 22,
  issueCardPadBottomPt: 14,
  issueFlagWPt: 11.13,
  issueFlagHPt: 14.84,
  issueFlagGapPt: 8,
  issueKickerSizePt: 14,
  issueKickerLinePt: 20,
  issueTitleSizePt: 16,
  issueTitleLinePt: 22,
  issueTitleTopGapPt: 4,
  issueStatusSizePt: 12,

  /** Chat well 420:975 */
  chatWell: '#fafafa',
  messagesPadTopPt: 22,
  messagesPadBottomPt: 12,
  messageRowGapPt: 26,

  /** Bubbles 420:1001 */
  adminAvatarPt: 46,
  avatarGapPt: 8,
  bubbleRadiusPt: 10,
  bubblePadHPt: 12,
  bubblePadVPt: 10,
  bubbleMaxWidthPt: 290,
  userBubbleMaxWidthPt: 280,
  bubbleBodySizePt: 12,
  bubbleBodyLinePt: 18,
  bubbleTimeSizePt: 12,
  bubbleTimeLinePt: 17,
  bubbleTimeTopGapPt: 6,
  adminBubbleBg: 'rgba(255,255,255,0.89)',
  adminBubbleBorder: '#f3eeff',
  adminBubbleText: '#2c2c2c',
  userBubbleBg: '#083b30',

  /** Input bar 420:983 / 420:990 */
  inputBarPadVPt: 12,
  inputMinHPt: 60,
  inputRadiusPt: 30,
  inputBorder: '#e4e4e4',
  inputPadHPt: 14,
  micSizePt: 20,
  micGapPt: 10,
  placeholderSizePt: 16,
  placeholderColor: '#555555',
  sendBtnWPt: 62,
  sendBtnHPt: 60,
  sendGapPt: 12,
  sendIconPt: 22,

  welcomeMessage: "Hello! I'm from Adipelli Support Team. How can I help you today?",
} as const;
