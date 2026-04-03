import { StyleSheet, Dimensions, Platform } from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export const styles = StyleSheet.create({
  // Container
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  backgroundGradient: {
    flex: 1,
  },

  // Header
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Platform.OS === "ios" ? 60 : 48,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  walletBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    gap: 6,
    marginRight: 12,
  },
  walletBadgeText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  helpButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },

  // Hero Section
  heroSection: {
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
    position: "relative",
  },
  floatingElements: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  floatingCoin: {
    position: "absolute",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(252, 211, 77, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  heroAmountContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    position: "relative",
  },
  heroAmountText: {
    fontSize: 36,
    fontWeight: "300",
    color: "#FCD34D",
    marginTop: 8,
  },
  heroAmountNumber: {
    fontSize: 72,
    fontWeight: "900",
    color: "#FCD34D",
    letterSpacing: -2,
  },
  heroAmountCircle: {
    position: "absolute",
    right: -70,
    top: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#FCD34D",
    transform: [{ rotate: "12deg" }],
  },
  heroAmountCircleText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FCD34D",
  },

  // How It Works Card
  howItWorksCard: {
    backgroundColor: "rgba(30, 41, 59, 0.8)",
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  howItWorksTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 20,
  },
  progressTiers: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  progressTier: {
    alignItems: "center",
    flex: 1,
  },
  tierBadge: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  tierBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  tierIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(252, 211, 77, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  tierLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#94A3B8",
  },
  tierDescription: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  progressLine: {
    flex: 0.3,
    height: 2,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    marginTop: 50,
    marginHorizontal: -4,
  },
  progressLineFill: {
    width: "100%",
    height: "100%",
    backgroundColor: "#FCD34D",
  },

  // Code Card
  codeCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  codeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 1.2,
  },
  copyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
  },
  copyText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3B82F6",
  },
  codeDisplay: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 2,
    borderColor: "#E2E8F0",
    borderStyle: "dashed",
  },
  codeText: {
    fontSize: 28,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: 3,
  },

  // Share Button
  shareButton: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#22C55E",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  shareButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 10,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  // Milestones Section
  milestonesSection: {
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: 14,
  },
  milestonesRow: {
    flexDirection: "row",
    marginHorizontal: -6,
  },
  milestoneCard: {
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    minHeight: 140,
    position: "relative",
  },
  milestoneLockContainer: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  milestoneIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
    marginTop: 8,
  },
  milestoneAmount: {
    fontSize: 20,
    fontWeight: "900",
    marginBottom: 4,
  },
  milestoneDescription: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },

  // Stats Banner
  statsBanner: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  statBannerItem: {
    flex: 1,
    alignItems: "center",
  },
  statBannerValue: {
    fontSize: 24,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  statBannerLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
    marginTop: 2,
  },
  statBannerDivider: {
    width: 1,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    marginHorizontal: 12,
  },

  // Referrals Section
  referralsSection: {
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3B82F6",
  },
  referralsList: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    overflow: "hidden",
  },
  referralItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  referralAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  referralAvatarText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  referralInfo: {
    flex: 1,
    marginLeft: 12,
  },
  referralName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 6,
  },
  referralStepsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  referralStepDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  referralStepDotComplete: {
    backgroundColor: "#10B981",
  },
  referralStepLine: {
    width: 24,
    height: 2,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    marginHorizontal: 4,
  },
  referralStepLineComplete: {
    backgroundColor: "#10B981",
  },
  referralRight: {
    alignItems: "flex-end",
  },
  referralReward: {
    fontSize: 16,
    fontWeight: "800",
    color: "#10B981",
    marginBottom: 4,
  },
  referralStatusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  referralStatusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  viewMoreButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    backgroundColor: "rgba(59, 130, 246, 0.1)",
  },
  viewMoreText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3B82F6",
    marginRight: 4,
  },

  // Empty State
  emptyState: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
  },
  emptyIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#64748B",
    textAlign: "center",
  },

  // FAQ Section
  faqSection: {
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  faqContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    overflow: "hidden",
  },
  faqItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  faqHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
    flex: 1,
    marginRight: 12,
  },
  faqAnswer: {
    fontSize: 13,
    fontWeight: "500",
    color: "#94A3B8",
    lineHeight: 20,
    marginTop: 12,
  },

  // Wallet CTA
  walletCTA: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  walletCTALeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  walletCTAIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  walletCTATitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  walletCTASubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
  },
});
