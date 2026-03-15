import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Dimensions,
  Keyboard,
  LayoutAnimation,
} from "react-native";

const SCREEN_HEIGHT = Dimensions.get("window").height;
import { X, Send, Flag, ChevronRight, MessageCircle, Clock, CheckCircle2, AlertCircle, Headphones, ChevronLeft, MoreHorizontal } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { issueService } from "../../services";
import type { IIssue, IssueStatus } from "@adipeli/shared-types/src/issue";
import { useFeedback } from "../FeedbackSystem";
import { getUserFriendlyErrorMessage } from "../../utils/errorHandler";

export interface ReportIssueModalProps {
  visible: boolean;
  onClose: () => void;
  entityType: string;
  entityId: string;
  entityTitle?: string;
}

const STATUS_CONFIG: Record<IssueStatus, { label: string; color: string; bg: string; icon: any }> = {
  open: { label: "Open", color: "#DC2626", bg: "#FEF2F2", icon: AlertCircle },
  in_progress: { label: "In Progress", color: "#D97706", bg: "#FFFBEB", icon: MoreHorizontal },
  resolved: { label: "Resolved", color: "#059669", bg: "#ECFDF5", icon: CheckCircle2 },
  closed: { label: "Closed", color: "#6B7280", bg: "#F9FAFB", icon: Clock },
};

export function ReportIssueModal({
  visible,
  onClose,
  entityType,
  entityId,
  entityTitle,
}: ReportIssueModalProps) {
  const feedback = useFeedback();
  const [issues, setIssues] = useState<IIssue[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newDescription, setNewDescription] = useState("");
  const [selectedIssue, setSelectedIssue] = useState<IIssue | null>(null);
  const [commentText, setCommentText] = useState("");
  const [addingComment, setAddingComment] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Industry-standard: manual keyboard layout so modal stays visible and input above keyboard
  useEffect(() => {
    if (!visible) return;
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, (e) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
      setKeyboardHeight(0);
    };
  }, [visible]);

  const fetchIssues = useCallback(async () => {
    if (!visible || !entityId) return;
    setLoading(true);
    try {
      const list = await issueService.list(entityType, entityId);
      setIssues(list);
    } catch (err: any) {
      feedback.error(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [visible, entityType, entityId, feedback]);

  useEffect(() => {
    if (visible) {
      fetchIssues();
      setSelectedIssue(null);
      setNewDescription("");
      setCommentText("");
    }
  }, [visible, fetchIssues]);

  const handleCreateIssue = async () => {
    const desc = newDescription.trim();
    if (!desc) {
      feedback.error("Please describe the issue");
      return;
    }
    setSubmitting(true);
    try {
      const created = await issueService.create(entityType, entityId, desc);
      setIssues((prev) => [created, ...prev]);
      setNewDescription("");
      setSelectedIssue(created);
      feedback.success("Issue reported successfully");
    } catch (err: any) {
      feedback.error(getUserFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddComment = async () => {
    const text = commentText.trim();
    if (!text || !selectedIssue) return;
    setAddingComment(true);
    try {
      const updated = await issueService.addComment(selectedIssue._id!, text);
      setIssues((prev) =>
        prev.map((i) => (i._id === updated._id ? updated : i))
      );
      setSelectedIssue(updated);
      setCommentText("");
    } catch (err: any) {
      feedback.error(getUserFriendlyErrorMessage(err));
    } finally {
      setAddingComment(false);
    }
  };

  const formatDate = (d: Date | string) => {
    const date = typeof d === "string" ? new Date(d) : d;
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.overlayWrapper, { paddingBottom: keyboardHeight }]}>
        <View style={styles.overlayBg} />
        <View style={[
          styles.overlay,
          {
            justifyContent: keyboardHeight > 0 ? "flex-start" : "flex-end",
            paddingTop: keyboardHeight > 0 ? 120 : 0,
          },
        ]}>
        <View style={styles.sheet}>
          {/* Handle bar */}
          <View style={styles.handleBar} />

          {selectedIssue ? (
            <ConversationView
              issue={selectedIssue}
              commentText={commentText}
              addingComment={addingComment}
              onBack={() => setSelectedIssue(null)}
              onClose={onClose}
              onCommentChange={setCommentText}
              onSend={handleAddComment}
              formatDate={formatDate}
              keyboardHeight={keyboardHeight}
            />
          ) : (
            <IssueListView
              issues={issues}
              loading={loading}
              submitting={submitting}
              newDescription={newDescription}
              entityTitle={entityTitle}
              onClose={onClose}
              onDescriptionChange={setNewDescription}
              onSubmit={handleCreateIssue}
              onSelectIssue={setSelectedIssue}
              formatDate={formatDate}
            />
          )}
        </View>
        </View>
      </View>
    </Modal>
  );
}

/* ─────────────── Issue List View ─────────────── */
function IssueListView({
  issues,
  loading,
  submitting,
  newDescription,
  entityTitle,
  onClose,
  onDescriptionChange,
  onSubmit,
  onSelectIssue,
  formatDate,
}: any) {
  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={["#14532d", "#166534"]} style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerIcon}>
            <Flag color="#fff" size={20} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Report an Issue</Text>
            {entityTitle ? (
              <Text style={styles.headerSubtitle} numberOfLines={1}>{entityTitle}</Text>
            ) : null}
          </View>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <X color="rgba(255,255,255,0.8)" size={22} />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* New Issue Form */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Describe the issue</Text>
          <Text style={styles.cardSubtitle}>Our support team will respond as soon as possible</Text>
          <TextInput
            style={styles.descInput}
            placeholder="What's wrong? Be as specific as possible..."
            placeholderTextColor="#9CA3AF"
            value={newDescription}
            onChangeText={onDescriptionChange}
            multiline
            numberOfLines={4}
            maxLength={500}
            editable={!submitting}
            textAlignVertical="top"
          />
          <View style={styles.inputFooter}>
            <Text style={styles.charCount}>{newDescription.length}/500</Text>
            <TouchableOpacity
              style={[styles.submitBtn, (submitting || !newDescription.trim()) && styles.submitBtnDisabled]}
              onPress={onSubmit}
              disabled={submitting || !newDescription.trim()}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Send color="#FFF" size={16} />
                  <Text style={styles.submitBtnText}>Submit</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Previous Issues */}
        <Text style={styles.sectionHeading}>Your reported issues</Text>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#166534" />
            <Text style={styles.loadingText}>Loading issues...</Text>
          </View>
        ) : issues.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <CheckCircle2 color="#166534" size={32} />
            </View>
            <Text style={styles.emptyTitle}>All clear!</Text>
            <Text style={styles.emptySubtitle}>No issues reported for this product yet</Text>
          </View>
        ) : (
          issues.map((issue: IIssue) => {
            const cfg = STATUS_CONFIG[issue.status];
            const StatusIcon = cfg.icon;
            return (
              <TouchableOpacity
                key={issue._id}
                style={styles.issueCard}
                onPress={() => onSelectIssue(issue)}
                activeOpacity={0.7}
              >
                <View style={[styles.issueStatusStrip, { backgroundColor: cfg.color }]} />
                <View style={styles.issueCardBody}>
                  <View style={styles.issueCardTop}>
                    <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
                      <StatusIcon color={cfg.color} size={12} />
                      <Text style={[styles.statusPillText, { color: cfg.color }]}>{cfg.label}</Text>
                    </View>
                    <Text style={styles.issueDate}>{formatDate(issue.createdAt)}</Text>
                  </View>
                  <Text style={styles.issuePreview} numberOfLines={2}>{issue.description}</Text>
                  <View style={styles.issueCardFooter}>
                    {(issue.comments?.length ?? 0) > 0 ? (
                      <View style={styles.commentCountRow}>
                        <MessageCircle color="#6B7280" size={13} />
                        <Text style={styles.commentCountText}>
                          {issue.comments.length} message{issue.comments.length !== 1 ? "s" : ""}
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.noReplyText}>Awaiting response</Text>
                    )}
                    <ChevronRight color="#9CA3AF" size={16} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

/* ─────────────── Conversation View ─────────────── */
function ConversationView({
  issue,
  commentText,
  addingComment,
  onBack,
  onClose,
  onCommentChange,
  onSend,
  formatDate,
  keyboardHeight = 0,
}: any) {
  const cfg = STATUS_CONFIG[issue.status as IssueStatus];
  const StatusIcon = cfg.icon;

  return (
    <View style={styles.conversationWrapper}>
      {/* Conversation header with gradient */}
      <LinearGradient colors={["#14532d", "#166534"]} style={styles.convHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <ChevronLeft color="rgba(255,255,255,0.9)" size={24} />
        </TouchableOpacity>
        <View style={styles.convHeaderCenter}>
          <View style={styles.supportAvatarWrapper}>
            <View style={styles.supportAvatar}>
              <Headphones color="#fff" size={16} />
            </View>
            <View style={styles.onlineDot} />
          </View>
          <View>
            <Text style={styles.convHeaderTitle}>Support Chat</Text>
            <Text style={styles.convHeaderSubtitle}>Adipelli Support Team</Text>
          </View>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <X color="rgba(255,255,255,0.8)" size={22} />
        </TouchableOpacity>
      </LinearGradient>

      {/* Issue description banner — quote style */}
      <View style={styles.issueBanner}>
        <View style={styles.issueBannerAccent} />
        <View style={styles.issueBannerContent}>
          <View style={styles.issueBannerHeaderRow}>
            <Flag color="#166534" size={11} />
            <Text style={styles.issueBannerLabel}>Reported issue</Text>
            <View style={[styles.statusPill, { backgroundColor: cfg.bg, marginLeft: "auto" as any }]}>
              <StatusIcon color={cfg.color} size={10} />
              <Text style={[styles.statusPillText, { color: cfg.color, fontSize: 10 }]}>{cfg.label}</Text>
            </View>
          </View>
          <Text style={styles.issueBannerText} numberOfLines={2}>{issue.description}</Text>
        </View>
      </View>

      {/* Messages */}
      <ScrollView
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {/* System message */}
        <View style={styles.systemMsg}>
          <Text style={styles.systemMsgText}>Issue reported · {formatDate(issue.createdAt)}</Text>
        </View>

        {issue.comments?.map((c: any) => {
          // Compare userIds to identify own messages — role field is unreliable
          // for store managers who also have "admin" role in the system
          const commentUid = (c.userId?._id ?? c.userId)?.toString();
          const issueUid = ((issue.userId as any)?._id ?? issue.userId)?.toString();
          const isOwn = commentUid === issueUid;
          return (
            <View key={c._id} style={[styles.messageRow, isOwn ? styles.messageRowUser : styles.messageRowAdmin]}>
              {!isOwn && (
                <View style={styles.adminAvatarSmall}>
                  <Headphones color="#166534" size={12} />
                </View>
              )}
              <View style={[styles.bubble, isOwn ? styles.bubbleUser : styles.bubbleAdmin]}>
                {!isOwn && <Text style={styles.bubbleSenderLabel}>Support</Text>}
                <Text style={[styles.bubbleText, isOwn ? styles.bubbleTextUser : styles.bubbleTextAdmin]}>
                  {c.text}
                </Text>
                <Text style={[styles.bubbleTime, isOwn ? styles.bubbleTimeUser : styles.bubbleTimeAdmin]}>
                  {formatDate(c.createdAt)}
                </Text>
              </View>
            </View>
          );
        })}
        <View style={{ height: 8 }} />
      </ScrollView>

      {/* Input bar */}
      <View style={[styles.inputBar, keyboardHeight > 0 && { paddingBottom: 32 }]}>
        <TextInput
          style={styles.messageInput}
          placeholder="Type a message..."
          placeholderTextColor="#9CA3AF"
          value={commentText}
          onChangeText={onCommentChange}
          multiline
          maxLength={1000}
          editable={!addingComment}
        />
        <TouchableOpacity
          style={[styles.sendBtnTouchable, (!commentText.trim() || addingComment) && styles.sendBtnDisabled]}
          onPress={onSend}
          disabled={!commentText.trim() || addingComment}
          activeOpacity={0.8}
        >
          <LinearGradient colors={["#16a34a", "#14532d"]} style={styles.sendBtn}>
            {addingComment ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Send color="#FFF" size={18} />
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayWrapper: {
    flex: 1,
    width: "100%",
  },
  overlayBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#F8FAFC",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: "hidden",
    flex: 1,
    maxHeight: SCREEN_HEIGHT * 0.72,
  },
  handleBar: {
    width: 40,
    height: 4,
    backgroundColor: "#D1D5DB",
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 10,
    position: "absolute",
    top: 0,
    zIndex: 10,
  },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFF",
  },
  headerSubtitle: {
    fontSize: 13,
    color: "rgba(255,255,255,0.75)",
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },

  /* Scroll content */
  scrollContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },

  /* New issue card */
  card: {
    backgroundColor: "#FFF",
    borderRadius: 18,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 12,
  },
  descInput: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: "#111827",
    minHeight: 100,
    lineHeight: 20,
  },
  inputFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  charCount: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#166534",
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  submitBtnText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "600",
  },

  /* Section heading */
  sectionHeading: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 10,
    marginLeft: 2,
  },

  /* Loading / empty */
  centered: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    color: "#9CA3AF",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#ECFDF5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  emptySubtitle: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
  },

  /* Issue card */
  issueCard: {
    flexDirection: "row",
    backgroundColor: "#FFF",
    borderRadius: 18,
    marginBottom: 10,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  issueStatusStrip: {
    width: 4,
  },
  issueCardBody: {
    flex: 1,
    padding: 14,
  },
  issueCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: "600",
  },
  issueDate: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  issuePreview: {
    fontSize: 14,
    color: "#374151",
    lineHeight: 20,
    marginBottom: 10,
  },
  issueCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  commentCountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  commentCountText: {
    fontSize: 12,
    color: "#6B7280",
  },
  noReplyText: {
    fontSize: 12,
    color: "#D97706",
    fontStyle: "italic",
  },

  /* Conversation */
  conversationWrapper: {
    flex: 1,
  },
  convHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  convHeaderCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  supportAvatarWrapper: {
    position: "relative",
  },
  supportAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  onlineDot: {
    position: "absolute",
    bottom: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#4ade80",
    borderWidth: 2,
    borderColor: "#166534",
  },
  convHeaderTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFF",
    marginBottom: 1,
  },
  convHeaderSubtitle: {
    fontSize: 12,
    color: "rgba(255,255,255,0.75)",
  },

  /* Issue banner */
  issueBanner: {
    flexDirection: "row",
    backgroundColor: "#F8FAFC",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  issueBannerAccent: {
    width: 4,
    backgroundColor: "#166534",
    borderRadius: 2,
    margin: 12,
    marginRight: 0,
  },
  issueBannerContent: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  issueBannerHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 4,
  },
  issueBannerLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#166534",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  issueBannerText: {
    fontSize: 13,
    color: "#4B5563",
    lineHeight: 18,
    fontStyle: "italic",
  },

  /* Messages */
  messagesList: {
    flex: 1,
    backgroundColor: "#F1F5F9",
  },
  messagesContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  systemMsg: {
    alignItems: "center",
    marginBottom: 16,
  },
  systemMsgText: {
    fontSize: 12,
    color: "#6B7280",
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    overflow: "hidden",
  },
  messageRow: {
    flexDirection: "row",
    marginBottom: 10,
    alignItems: "flex-end",
    gap: 8,
  },
  messageRowUser: {
    justifyContent: "flex-end",
  },
  messageRowAdmin: {
    justifyContent: "flex-start",
  },
  adminAvatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#DCFCE7",
    borderWidth: 1.5,
    borderColor: "#86EFAC",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  bubble: {
    maxWidth: "78%",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleUser: {
    backgroundColor: "#166534",
    borderBottomRightRadius: 4,
  },
  bubbleAdmin: {
    backgroundColor: "#FFF",
    borderBottomLeftRadius: 4,
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  bubbleSenderLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#166534",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleTextUser: {
    color: "#FFF",
  },
  bubbleTextAdmin: {
    color: "#111827",
  },
  bubbleTime: {
    fontSize: 11,
    marginTop: 4,
  },
  bubbleTimeUser: {
    color: "rgba(255,255,255,0.6)",
    textAlign: "right",
  },
  bubbleTimeAdmin: {
    color: "#9CA3AF",
  },

  /* Input bar */
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
    elevation: 4,
  },
  messageInput: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: "#111827",
    maxHeight: 100,
    minHeight: 44,
  },
  sendBtnTouchable: {
    borderRadius: 22,
    overflow: "hidden",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
});
