import React from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  StatusBar,
  useWindowDimensions,
} from "react-native";
import { Clock } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { bottomNavContentInset } from "../constants/bottomNav";
import { HEADER_BAND_PT, HEADER_BACK_MARGIN_LEFT_PT, HEADER_PROGRESS_ANCHOR_PT } from "../constants/screenHeader";
import { u, FIGMA_W, FIGMA_ASSETS_SVG } from "./storeSetupFigmaTheme";
import { DiceBearAvatarSquare } from "../../components/DiceBearAvatar";


const C = {
  headerGreen: "#083b30",
  accentYellow: "#ffc508",
  bodyText: "#2a2929",
  primaryText: "#070606",
  verifiedGreen: "#0b5d1b",
  verifiedPillBg: "rgba(4, 193, 41, 0.15)",
  pendingPillBg: "rgba(245, 158, 11, 0.15)",
  pendingText: "#b45309",
  greenBorder: "rgba(4, 193, 41, 0.33)",
  cardBorderGrey: "rgba(210, 210, 210, 0.33)",
  iconTileBg: "#f9f9f9",
  iconTileBorder: "rgba(218, 218, 218, 0.08)",
  muted: "#9f9e9e",
  managersCardBorder: "#ebebeb",
  managerRowBorder: "#f4f4f4",
  addPillBg: "rgba(4, 193, 41, 0.06)",
  addPillBorder: "rgba(4, 193, 41, 0.08)",
  trashBg: "#ffeded",
  trashBorder: "#ff6c6c",
  screenBg: "#ffffff",
};

const ASSETS = {
  headerBg: require("../../assets/images/store-setup/header-bg.png"),
  bodyGradientBg: require("../../assets/images/store-setup/body-gradient-bg.png"),
  backChevronFigma: require("../../assets/images/store-setup/back-chevron-figma.png"),
  successSetupComplete: require("../../assets/images/manage-store-complete/success-setup-complete.png"),
  iconManageStoreRow: require("../../assets/images/manage-store-complete/icon-manage-store-row.png"),
  iconDashboardRow: require("../../assets/images/manage-store-complete/icon-dashboard-row.png"),
  chevronRight: require("../../assets/images/manage-store-complete/chevron-right.png"),
  lineStatusCardDivider: require("../../assets/images/manage-store-complete/line-status-card-divider.png"),
  lineSectionFull: require("../../assets/images/manage-store-complete/line-section-full.png"),
  dotStatus: require("../../assets/images/manage-store-complete/dot-status.png"),
  verifiedCheckmark: require("../../assets/images/manage-store-complete/verified-checkmark.png"),
  iconStoreManagers: require("../../assets/images/manage-store-complete/icon-store-managers.png"),
  iconAddPlusRow: require("../../assets/images/manage-store-complete/icon-add-plus-row.png"),
  managersCardAccent: require("../../assets/images/manage-store-complete/managers-card-accent.png"),
  iconTrashDelete: require("../../assets/images/manage-store-complete/icon-trash-delete.png"),
  avatarManager: require("../../assets/images/manage-store-complete/avatar-manager.png"),
};

const STYLE_CHEVRON_POINTS_RIGHT = { transform: [{ rotate: "180deg" }] as const };

function cardShadow() {
  return {
    shadowColor: "#e9e9e9",
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

function PendingApprovalHero({ sx }: { sx: number }) {
  const outer = u(75, sx);
  const mid = u(62, sx);
  const inner = u(50, sx);
  const iconSize = u(28, sx);
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Waiting for approval"
      style={{
        width: outer,
        height: outer,
        borderRadius: outer / 2,
        backgroundColor: "rgba(255, 197, 8, 0.22)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: mid,
          height: mid,
          borderRadius: mid / 2,
          backgroundColor: "rgba(245, 158, 11, 0.28)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: inner,
            height: inner,
            borderRadius: inner / 2,
            backgroundColor: "#f59e0b",
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 2,
            borderColor: "rgba(255, 255, 255, 0.35)",
          }}
        >
          <Clock color="#ffffff" size={iconSize} strokeWidth={2.5} />
        </View>
      </View>
    </View>
  );
}

export type StoreManagerRow = {
  _id: string;
  name?: string;
  email?: string;
};

type Props = {
  storeName: string;
  verified: boolean;
  showManagersSection: boolean;
  storeManagers: StoreManagerRow[];
  isLoadingManagers: boolean;
  onBack: () => void;
  onManageStorePress: () => void;
  onGoToDashboard: () => void;
  onAddManager: () => void;
  onRemoveManager: (managerId: string) => void;
};

export default function ManageStoreSetupCompleteScreen({
  storeName,
  verified,
  showManagersSection,
  storeManagers,
  isLoadingManagers,
  onBack,
  onManageStorePress,
  onGoToDashboard,
  onAddManager,
  onRemoveManager,
}: Props) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const contentW = u(385, sx);
  const narrowW = u(330, sx);
  const managerInnerW = u(355, sx);
  const contentInsetX = (screenW - contentW) / 2;
  const HEADER_PX = HEADER_BAND_PT;
  const headerBottom = insets.top + HEADER_PX;
  const progressH = u(4, sx);
  const progressW = screenW;
  const bodyGradH = screenW * (1040 / 428);
  const backIconH = u(15, sx);

  return (
    <View style={[styles.root, { backgroundColor: C.screenBg }]}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent={true}
      />
      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBottom, overflow: 'hidden' }]}>
          <Image
            source={ASSETS.headerBg}
            style={{ position: 'absolute', top: 0, left: 0, width: screenW, height: headerBottom }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />


          <View style={[styles.headerOverlay, { paddingTop: insets.top, paddingBottom: u(18, sx) }]} pointerEvents="box-none">
            <View style={[styles.headerInner, { paddingHorizontal: u(21.37939453125, sx) }]}>
              <Pressable
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={onBack}
                style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
              >
                <FIGMA_ASSETS_SVG.BackChevron
                  width={u(15 * 23 / 18, sx)}
                  height={backIconH}
                  preserveAspectRatio="xMidYMid meet"
                />
              </Pressable>
              <View style={[styles.headerTitleRow, { marginTop: u(18, sx) }]}>
                <Text style={[styles.heroTitle, { fontSize: u(24, sx), lineHeight: u(33, sx) }]}>Manage Store</Text>
              </View>
              <Text
                style={[
                  styles.subtitleNeue,
                  {
                    marginTop: u(2, sx),
                    fontSize: u(16, sx),
                    lineHeight: u(25, sx),
                    letterSpacing: 0.32,
                    maxWidth: u(320, sx),
                    color: "#ffffff",
                  },
                ]}
              >
                Stay Update with alerts
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.progressTrack, { height: progressH, width: screenW }]}>
          <View style={[styles.progressFillBar, { width: progressW, height: progressH, marginLeft: u(-0.375, sx) }]} />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: u(28, sx) + u(24, sx) + bottomNavContentInset(sx, insets.bottom) }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.decorAnchor, { height: bodyGradH }]} pointerEvents="none">
          <Image source={ASSETS.bodyGradientBg} style={{ width: screenW, height: bodyGradH }} resizeMode="cover" accessibilityIgnoresInvertColors />
        </View>

        <View style={{ width: screenW, zIndex: 1 }}>
          <View style={{ alignItems: "center", marginTop: u(225.26 - HEADER_PROGRESS_ANCHOR_PT, sx) }}>
            {verified ? (
              <FIGMA_ASSETS_SVG.ApproveCheckIcon
                width={u(75, sx)}
                height={u(75, sx)}
                preserveAspectRatio="xMidYMid meet"
                accessibilityLabel="Setup complete"
              />
            ) : (
              <PendingApprovalHero sx={sx} />
            )}
          </View>

          <Text
            style={[
              styles.setupCompleteTitle,
              { marginTop: u(16, sx), fontSize: u(22, sx), lineHeight: u(33, sx), paddingHorizontal: contentInsetX },
            ]}
          >
            {verified ? "Setup Complete!" : "Waiting for Approval"}
          </Text>

          <Text
            style={[
              styles.bodyCenter,
              {
                marginTop: u(6, sx),
                fontSize: u(15, sx),
                lineHeight: u(20, sx),
                color: C.bodyText,
                maxWidth: u(286, sx),
                alignSelf: "center",
                paddingHorizontal: contentInsetX,
              },
            ]}
          >
            {verified
              ? "Your store is approved and ready to use"
              : "We're reviewing your store. You'll get a notification when it's approved."}
          </Text>

          <View
            style={[
              styles.statusCard,
              {
                width: narrowW,
                alignSelf: "center",
                marginTop: u(22, sx),
                borderRadius: u(10, sx),
                paddingHorizontal: u(18, sx),
                paddingTop: u(16, sx),
                paddingBottom: u(14, sx),
              },
              cardShadow(),
            ]}
          >
            <View style={styles.statusRow}>
              <View style={styles.rowLeft}>
                <Image source={ASSETS.dotStatus} style={{ width: u(6, sx), height: u(6, sx), marginRight: u(8, sx) }} resizeMode="contain" />
                <Text style={[styles.labelCaps, { fontSize: u(12, sx), lineHeight: u(18, sx) }]}>STATUS</Text>
              </View>
              {verified ? (
                <View style={[styles.verifiedPill, { paddingHorizontal: u(10, sx), paddingVertical: u(5, sx), borderRadius: u(100, sx) }]}>
                  <Image source={ASSETS.verifiedCheckmark} style={{ width: u(14, sx), height: u(14, sx), marginRight: u(4, sx) }} resizeMode="contain" />
                  <Text style={[styles.verifiedText, { fontSize: u(10, sx), lineHeight: u(20, sx) }]}>Verified</Text>
                </View>
              ) : (
                <View style={[styles.pendingPill, { paddingHorizontal: u(10, sx), paddingVertical: u(5, sx), borderRadius: u(100, sx) }]}>
                  <Clock color={C.pendingText} size={u(12, sx)} strokeWidth={2.5} style={{ marginRight: u(4, sx) }} />
                  <Text style={[styles.pendingText, { fontSize: u(10, sx), lineHeight: u(20, sx) }]}>Pending</Text>
                </View>
              )}
            </View>

            <Image
              source={ASSETS.lineStatusCardDivider}
              style={{ width: u(285, sx), height: u(2, sx), marginTop: u(12, sx), marginBottom: u(10, sx), alignSelf: "center" }}
              resizeMode="stretch"
            />

            <View style={styles.statusRow}>
              <View style={styles.rowLeft}>
                <Text style={[styles.labelCaps, { fontSize: u(12, sx), lineHeight: u(18, sx) }]}>STORE NAME</Text>
              </View>
              <Text
                style={[styles.storeNameValue, { fontSize: u(15, sx), lineHeight: u(20, sx), maxWidth: narrowW * 0.52 }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {storeName || "—"}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={onManageStorePress}
            accessibilityRole="button"
            accessibilityLabel="Open store setup"
            style={[
              styles.navRow,
              {
                width: narrowW,
                alignSelf: "center",
                marginTop: u(18, sx),
                height: u(56, sx),
                borderRadius: u(10, sx),
                paddingHorizontal: u(10, sx),
              },
              cardShadow(),
            ]}
          >
            <View style={[styles.iconTile, { width: u(40, sx), height: u(40, sx), borderRadius: u(10, sx) }]}>
              <FIGMA_ASSETS_SVG.ManageStoreIcon
                width={u(26, sx)}
                height={u(26, sx)}
                preserveAspectRatio="xMidYMid meet"
              />
            </View>
            <Text style={[styles.navRowLabel, { marginLeft: u(10, sx), fontSize: u(16, sx) }]}>Manage Store</Text>
            <Image
              source={ASSETS.chevronRight}
              style={[{ width: u(10, sx), height: u(16, sx), marginLeft: "auto" }, STYLE_CHEVRON_POINTS_RIGHT]}
              resizeMode="contain"
            />
          </Pressable>

          {showManagersSection ? (
            <>
              <Image source={ASSETS.lineSectionFull} style={{ width: screenW, height: u(2, sx), marginTop: u(22, sx) }} resizeMode="stretch" />

              <View
                style={[
                  styles.managersShell,
                  {
                    width: contentW,
                    marginLeft: contentInsetX,
                    marginTop: u(18, sx),
                    borderRadius: u(10, sx),
                    paddingHorizontal: u(15, sx),
                    paddingTop: u(14, sx),
                    paddingBottom: u(16, sx),
                  },
                  cardShadow(),
                ]}
              >
                <Image
                  source={ASSETS.managersCardAccent}
                  style={{ position: "absolute", left: u(15, sx), top: u(72, sx), width: u(36, sx), height: u(8, sx) }}
                  resizeMode="contain"
                />
                <View style={styles.managersHeaderRow}>
                  <View style={[styles.sectionIconBox, { width: u(45, sx), height: u(45, sx), borderRadius: u(10, sx) }]}>
                    <FIGMA_ASSETS_SVG.StoreManagersIcon
                      width={u(28, sx)}
                      height={u(28, sx)}
                      preserveAspectRatio="xMidYMid meet"
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: u(10, sx) }}>
                    <Text style={[styles.managersTitle, { fontSize: u(16, sx), lineHeight: u(18, sx) }]}>Store Managers</Text>
                    <Text style={[styles.managersSubtitle, { fontSize: u(12, sx), lineHeight: u(20, sx), marginTop: u(2, sx) }]}>
                      {storeManagers.length} Active
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Add store manager"
                    onPress={onAddManager}
                    style={[styles.addPill, { paddingHorizontal: u(10, sx), height: u(29, sx), borderRadius: u(7, sx) }]}
                  >
                    <Image source={ASSETS.iconAddPlusRow} style={{ width: u(14, sx), height: u(14, sx), marginRight: u(4, sx) }} resizeMode="contain" />
                    <Text style={[styles.addPillText, { fontSize: u(12, sx) }]}>ADD</Text>
                  </Pressable>
                </View>

                {isLoadingManagers ? (
                  <View style={{ marginTop: u(14, sx), paddingVertical: u(20, sx), alignItems: "center" }}>
                    <ActivityIndicator color={C.headerGreen} />
                  </View>
                ) : storeManagers.length === 0 ? (
                  <Text style={[styles.emptyManagers, { marginTop: u(14, sx), fontSize: u(13, sx) }]}>No managers yet. Tap ADD to invite someone.</Text>
                ) : (
                  storeManagers.map((manager) => (
                    <View
                      key={manager._id}
                      style={[
                        styles.managerCard,
                        {
                          marginTop: u(14, sx),
                          width: managerInnerW,
                          alignSelf: "center",
                          borderRadius: u(13, sx),
                          paddingVertical: u(12, sx),
                          paddingHorizontal: u(12, sx),
                          minHeight: u(70, sx),
                        },
                      ]}
                    >
                      <DiceBearAvatarSquare
                        seed={manager.name || manager.email || 'Manager'}
                        size={u(44, sx)}
                        borderRadius={u(22, sx)}
                      />
                      <View style={{ flex: 1, marginLeft: u(10, sx), justifyContent: "center" }}>
                        <Text style={[styles.managerName, { fontSize: u(14, sx) }]} numberOfLines={1}>
                          {manager.name || "No name"}
                        </Text>
                        <Text style={[styles.managerEmail, { fontSize: u(12, sx), marginTop: u(2, sx), color: C.muted }]} numberOfLines={1}>
                          {manager.email || "—"}
                        </Text>
                      </View>
                      <Pressable
                        hitSlop={6}
                        accessibilityRole="button"
                        accessibilityLabel="Remove manager"
                        onPress={() => onRemoveManager(manager._id)}
                      >
                        <FIGMA_ASSETS_SVG.DeleteIcon
                          width={u(35, sx)}
                          height={u(35, sx)}
                          preserveAspectRatio="xMidYMid meet"
                        />
                      </Pressable>
                    </View>
                  ))
                )}
              </View>
            </>
          ) : null}

          <Pressable
            onPress={onGoToDashboard}
            style={[
              styles.navRow,
              {
                width: contentW,
                marginLeft: contentInsetX,
                marginTop: u(22, sx),
                height: u(56, sx),
                borderRadius: u(10, sx),
                paddingHorizontal: u(10, sx),
              },
              cardShadow(),
            ]}
          >
            <View style={[styles.iconTile, { width: u(40, sx), height: u(40, sx), borderRadius: u(10, sx) }]}>
              <FIGMA_ASSETS_SVG.DashboardIcon
                width={u(26, sx)}
                height={u(26, sx)}
                preserveAspectRatio="xMidYMid meet"
              />
            </View>
            <Text style={[styles.navRowLabel, { marginLeft: u(10, sx), fontSize: u(16, sx) }]}>Go to Dashboard</Text>
            <Image
              source={ASSETS.chevronRight}
              style={[{ width: u(10, sx), height: u(16, sx), marginLeft: "auto" }, STYLE_CHEVRON_POINTS_RIGHT]}
              resizeMode="contain"
            />
          </Pressable>

          <View style={[styles.homeBarWrap, { marginTop: u(36, sx) }]}>
            <View style={[styles.homeBar, { width: u(148, sx), height: u(6, sx), borderRadius: u(100, sx) }]} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stickyHeaderWrap: { zIndex: 10, elevation: 10, backgroundColor: "transparent" },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  decorAnchor: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: -1 },
  headerBlock: { width: "100%", zIndex: 1, overflow: "hidden", backgroundColor: C.headerGreen },
  headerImageWell: { overflow: "hidden", backgroundColor: C.headerGreen },
  headerStatusFill: { backgroundColor: "#083b30" },
  headerOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 2, justifyContent: "flex-end" },
  headerInner: { width: "100%" },
  headerTitleRow: { flexDirection: "row", alignItems: "baseline", width: "100%" },
  backHit: { alignSelf: "flex-start", paddingVertical: 2, paddingRight: 12 },
  heroTitle: { fontFamily: "Parkinsans_700Bold", color: "#ffffff", textTransform: "capitalize" },
  subtitleNeue: { fontFamily: "Inter_400Regular" },
  setupCompleteTitle: {
    fontFamily: "Parkinsans_600SemiBold",
    color: C.primaryText,
    textAlign: "center",
    textTransform: "capitalize",
  },
  bodyCenter: { fontFamily: "Inter_400Regular", textAlign: "center" },
  statusCard: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: C.cardBorderGrey },
  statusRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rowLeft: { flexDirection: "row", alignItems: "center" },
  labelCaps: { fontFamily: "Parkinsans_500Medium", color: C.primaryText },
  verifiedPill: { backgroundColor: C.verifiedPillBg, flexDirection: "row", alignItems: "center" },
  verifiedText: { fontFamily: "Parkinsans_400Regular", color: C.verifiedGreen, textTransform: "capitalize" },
  pendingPill: { backgroundColor: C.pendingPillBg, flexDirection: "row", alignItems: "center" },
  pendingText: { fontFamily: "Parkinsans_400Regular", color: C.pendingText, textTransform: "capitalize" },
  storeNameValue: { fontFamily: "Parkinsans_600SemiBold", color: C.bodyText, textAlign: "right" },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: C.greenBorder,
  },
  iconTile: {
    backgroundColor: C.iconTileBg,
    borderWidth: 1,
    borderColor: C.iconTileBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  navRowLabel: { fontFamily: "Parkinsans_400Regular", color: C.primaryText },
  managersShell: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: C.managersCardBorder },
  managersHeaderRow: { flexDirection: "row", alignItems: "center" },
  sectionIconBox: {
    backgroundColor: C.addPillBg,
    borderWidth: 1,
    borderColor: C.addPillBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  managersTitle: { fontFamily: "Parkinsans_600SemiBold", color: C.primaryText, textTransform: "capitalize" },
  managersSubtitle: { fontFamily: "Parkinsans_400Regular", color: C.muted, textTransform: "capitalize" },
  addPill: {
    backgroundColor: C.addPillBg,
    borderWidth: 1,
    borderColor: C.addPillBorder,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  addPillText: { fontFamily: "Parkinsans_500Medium", color: C.headerGreen },
  emptyManagers: { fontFamily: "Parkinsans_400Regular", color: C.muted, textAlign: "center" },
  managerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: C.managerRowBorder,
  },
  avatarWrap: { overflow: "hidden", borderWidth: 1, borderColor: C.iconTileBorder, backgroundColor: "#eee" },
  managerName: { fontFamily: "Parkinsans_600SemiBold", color: C.primaryText },
  managerEmail: { fontFamily: "Parkinsans_400Regular" },
  progressTrack: { backgroundColor: "#ffffff", zIndex: 1 },
  progressFillBar: { backgroundColor: C.accentYellow, marginLeft: 0 },
  trashBtn: {
    backgroundColor: C.trashBg,
    borderWidth: 1,
    borderColor: C.trashBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  homeBarWrap: { alignItems: "center", width: "100%" },
  homeBar: { backgroundColor: "#ffffff", opacity: 0.95 },
});
