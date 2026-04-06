import { StyleSheet, Dimensions, Platform } from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export const styles = StyleSheet.create({
  // Container (aligned with Referral)
  container: {
    flex: 1,
    backgroundColor: "#F4F4F5",
  },

  // Loading
  loadingContainer: {
    flex: 1,
  },
  loadingGradient: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 16,
  },

  /** Rounded bottom — hero meets scroll content (Referral pattern) */
  headerShell: {
    overflow: "hidden",
    marginBottom: 0,
  },
  headerContent: {
    position: "relative",
    zIndex: 0,
  },
  walletHeader: {
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  /** @deprecated — use headerShell + gradients in screen */
  header: {
    paddingTop: Platform.OS === "ios" ? 60 : 48,
    paddingBottom: 24,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Platform.OS === "ios" ? 58 : 46,
    marginBottom: 14,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.4,
  },
  headerSpacer: {
    width: 44,
  },

  // Balance Card
  balanceCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(228, 228, 231, 0.9)",
  },
  balanceHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 6,
  },
  balanceIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    justifyContent: "center",
    alignItems: "center",
  },
  balanceLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#71717A",
    letterSpacing: 0.2,
  },
  balanceAmount: {
    fontSize: 40,
    fontWeight: "800",
    color: "#18181B",
    marginBottom: 0,
    letterSpacing: -1.2,
  },
  balanceDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#E4E4E7",
    marginTop: 16,
    marginBottom: 14,
  },
  quickStats: {
    flexDirection: "row",
    backgroundColor: "#FAFAFA",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#F4F4F5",
  },
  quickStat: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  quickStatLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },
  quickStatValue: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  quickStatDivider: {
    width: 1,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 16,
  },

  // Pending withdrawal notice
  pendingNotice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFBEB",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 12,
    marginBottom: 0,
    gap: 6,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  pendingNoticeText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#B45309",
  },

  // Content
  content: {
    flex: 1,
    marginTop: -22,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingBottom: 12,
    paddingHorizontal: 0,
  },

  /** Section cards (Referral pattern) */
  blockTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#18181B",
    letterSpacing: -0.35,
    marginBottom: 6,
  },
  blockSubtitleSmall: {
    fontSize: 13,
    fontWeight: "400",
    color: "#71717A",
    lineHeight: 19,
    marginBottom: 14,
    marginTop: -2,
  },
  sectionCardSubtitle: {
    marginTop: 0,
    marginBottom: 16,
  },
  sectionCard: {
    position: "relative",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    borderRadius: 22,
    padding: 18,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E4E4E7",
    overflow: "hidden",
  },
  sectionCardLast: {
    marginBottom: 24,
  },
  sectionHeaderInCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    gap: 12,
  },
  /** Inset panel — single surface, no “card on card” */
  payoutListInCard: {
    backgroundColor: "#FAFAFA",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E4E4E7",
    overflow: "hidden",
    padding: 10,
  },
  transactionsListInCard: {
    backgroundColor: "#FAFAFA",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E4E4E7",
    overflow: "hidden",
  },

  // Error
  errorContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E4E4E7",
  },
  errorText: {
    fontSize: 15,
    color: "#EF4444",
    textAlign: "center",
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: "#166534",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  retryText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },

  // Action Buttons — stacked full-width reads clearer on phones
  actionButtons: {
    flexDirection: "column",
    gap: 10,
    marginBottom: 0,
  },
  actionButton: {
    width: "100%",
    borderRadius: 14,
    overflow: "hidden",
  },
  actionButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    gap: 10,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  actionButtonOutline: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    gap: 10,
    borderWidth: 2,
    borderColor: "#166534",
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
  },
  actionButtonOutlineText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#166534",
  },

  // Section (legacy — prefer sectionCard + blockTitle)
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 0,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#166534",
  },

  // Active Status Badge (next to section title)
  activeStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  activeStatusText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#16A34A",
  },

  // Bank Card (inside payoutListInCard)
  bankCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E4E4E7",
  },
  bankCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  bankIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
  },
  bankInfo: {
    gap: 2,
  },
  bankName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  bankMask: {
    fontSize: 14,
    fontWeight: "500",
    color: "#64748B",
  },
  bankVerified: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#DCFCE7",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  bankVerifiedText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#16A34A",
  },

  // Link Bank Card (nested in grey panel)
  linkBankCard: {
    backgroundColor: "#FFFFFF",
    margin: 0,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D4D4D8",
    borderStyle: "dashed",
  },
  linkBankIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  linkBankContent: {
    flex: 1,
    marginLeft: 14,
  },
  linkBankTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 2,
  },
  linkBankSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
  },

  // Transactions List
  transactionsList: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E4E4E7",
  },
  transactionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E4E4E7",
    backgroundColor: "#FFFFFF",
  },
  transactionItemLast: {
    borderBottomWidth: 0,
  },
  transactionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  transactionInfo: {
    flex: 1,
  },
  transactionLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#18181B",
    marginBottom: 2,
  },
  transactionDescription: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 12,
    fontWeight: "500",
    color: "#94A3B8",
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "800",
  },

  // Empty State
  emptyState: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 40,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E4E4E7",
  },
  emptyStateNested: {
    backgroundColor: "#FAFAFA",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E4E4E7",
    paddingVertical: 32,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  emptyIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#F4F4F5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#18181B",
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    fontWeight: "400",
    color: "#71717A",
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 260,
  },

  // Limits (outer shell now sectionCard; inner = limitsInner)
  limitsCard: {
    padding: 0,
    marginBottom: 0,
  },
  limitsInner: {
    backgroundColor: "#FAFAFA",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E4E4E7",
    padding: 14,
    marginTop: 2,
  },
  limitsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  limitsIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
  },
  limitsTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
  },
  limitsContent: {
    gap: 16,
  },
  limitRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
  },
  limitRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  limitRowLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
  },
  limitRowValue: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  dailyLimitSection: {
    backgroundColor: "#F0FDF4",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    marginTop: 4,
  },
  dailyLimitHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  dailyLimitTotal: {
    fontSize: 16,
    fontWeight: "800",
    color: "#16A34A",
  },
  progressBarContainer: {
    marginBottom: 8,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: "#DCFCE7",
    borderRadius: 8,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#16A34A",
    borderRadius: 8,
  },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  progressLabelLeft: {
    fontSize: 12,
    fontWeight: "600",
    color: "#15803D",
  },
  progressLabelRight: {
    fontSize: 12,
    fontWeight: "700",
    color: "#16A34A",
  },
  resetNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    marginTop: 4,
  },
  resetNoticeText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#94A3B8",
    fontStyle: "italic",
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
  },
  modalClose: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    padding: 24,
  },

  // Withdraw Balance Card
  withdrawBalanceCard: {
    backgroundColor: "#F6F8F7",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginBottom: 24,
  },
  withdrawBalanceLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
    marginBottom: 4,
  },
  withdrawBalanceValue: {
    fontSize: 32,
    fontWeight: "900",
    color: "#0F172A",
  },

  // Amount Input
  amountInputContainer: {
    marginBottom: 20,
  },
  amountLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 10,
  },
  amountInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F6F8F7",
    borderRadius: 16,
    paddingHorizontal: 20,
    borderWidth: 2,
    borderColor: "#E2E8F0",
  },
  amountPrefix: {
    fontSize: 28,
    fontWeight: "800",
    color: "#64748B",
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: "800",
    color: "#0F172A",
    paddingVertical: 16,
    paddingLeft: 8,
  },
  amountError: {
    color: "#EF4444",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 8,
  },

  // Quick Amounts
  quickAmounts: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  quickAmountButton: {
    flex: 1,
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    paddingVertical: 14,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  quickAmountDisabled: {
    opacity: 0.5,
  },
  quickAmountText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#166534",
  },
  quickAmountTextDisabled: {
    color: "#94A3B8",
  },

  // Limits Info
  limitsInfo: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
    gap: 8,
  },
  limitsInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  limitsInfoLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
  },
  limitsInfoValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },

  // Withdraw Info Banner
  withdrawInfoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
  },
  withdrawInfoText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
    color: "#1E40AF",
    lineHeight: 18,
  },

  // Withdraw Button
  withdrawButton: {
    borderRadius: 16,
    overflow: "hidden",
  },
  withdrawButtonDisabled: {
    opacity: 0.7,
  },
  withdrawButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 12,
  },
  withdrawButtonText: {
    fontSize: 17,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  // Skeleton Loading
  skeletonCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E4E4E7",
  },
  skeletonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  skeletonCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#E2E8F0",
  },
  skeletonLine: {
    height: 14,
    borderRadius: 7,
    backgroundColor: "#E2E8F0",
  },

  // Info Note
  infoNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 14,
    paddingHorizontal: 2,
  },
  infoNoteText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
    flex: 1,
  },
});
