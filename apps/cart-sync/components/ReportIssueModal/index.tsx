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
  KeyboardAvoidingView,
  Platform,
  Dimensions,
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
      <View style={styles.overlayWrapper}>
        <View style={styles.overlayBg} />
        <View style={styles.overlay}>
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

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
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
}: any) {
  const cfg = STATUS_CONFIG[issue.status as IssueStatus];
  const StatusIcon = cfg.icon;

  return (
    <View style={styles.conversationWrapper}>
      {/* Conversation header */}
      <View style={styles.convHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <ChevronLeft color="#166534" size={24} />
        </TouchableOpacity>
        <View style={styles.convHeaderCenter}>
          <View style={styles.supportAvatar}>
            <Headphones color="#fff" size={14} />
          </View>
          <View>
            <Text style={styles.convHeaderTitle}>Support Chat</Text>
            <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
              <StatusIcon color={cfg.color} size={10} />
              <Text style={[styles.statusPillText, { color: cfg.color, fontSize: 10 }]}>{cfg.label}</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <X color="#6B7280" size={22} />
        </TouchableOpacity>
      </View>

      {/* Issue description banner */}
      <View style={styles.issueBanner}>
        <Flag color="#166534" size={14} />
        <Text style={styles.issueBannerText} numberOfLines={2}>{issue.description}</Text>
      </View>

      {/* Messages */}
      <ScrollView
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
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
                  <Headphones color="#1e40af" size={12} />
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

      {/* Input */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 20}
      >
        <View style={styles.inputBar}>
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
            style={[styles.sendBtn, (!commentText.trim() || addingComment) && styles.sendBtnDisabled]}
            onPress={onSend}
            disabled={!commentText.trim() || addingComment}
            activeOpacity={0.8}
          >
            {addingComment ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Send color="#FFF" size={18} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    height: SCREEN_HEIGHT * 0.88,
  },
  handleBar: {
    width: 40,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.4)",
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
    borderRadius: 16,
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
    borderRadius: 12,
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
    borderRadius: 14,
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
    paddingVertical: 14,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#F0FDF4",
    justifyContent: "center",
    alignItems: "center",
  },
  convHeaderCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  supportAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#166534",
    justifyContent: "center",
    alignItems: "center",
  },
  convHeaderTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },

  /* Issue banner */
  issueBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#DCFCE7",
  },
  issueBannerText: {
    flex: 1,
    fontSize: 13,
    color: "#166534",
    lineHeight: 18,
  },

  /* Messages */
  messagesList: {
    flex: 1,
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
    color: "#9CA3AF",
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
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
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  bubble: {
    maxWidth: "78%",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleUser: {
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#86EFAC",
    borderBottomRightRadius: 4,
  },
  bubbleAdmin: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderBottomLeftRadius: 4,
  },
  bubbleSenderLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1e40af",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleTextUser: {
    color: "#14532d",
  },
  bubbleTextAdmin: {
    color: "#1e3a8a",
  },
  bubbleTime: {
    fontSize: 11,
    marginTop: 4,
  },
  bubbleTimeUser: {
    color: "#86EFAC",
    textAlign: "right",
  },
  bubbleTimeAdmin: {
    color: "#93c5fd",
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
    borderTopColor: "#F1F5F9",
  },
  messageInput: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: "#111827",
    maxHeight: 100,
    minHeight: 44,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#166534",
    justifyContent: "center",
    alignItems: "center",
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
});
