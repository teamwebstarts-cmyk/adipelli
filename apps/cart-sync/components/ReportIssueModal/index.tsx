import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { issueService } from '../../services';
import type { IIssue, IssueStatus } from '@adipeli/shared-types/src/issue';
import { useFeedback } from '../FeedbackSystem';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import { FigmaPrimaryButtonFill } from '../FigmaPrimaryButtonFill';
import { ProductDetailFlagIcon } from '../../screens/Inventory/productDetailsSvgAssets';
import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../../screens/constants/modalSheetLayout';

/** Figma 101:15208 — Report an Issue · 338:1620 / 338:2289 — Support chat */
const FIGMA_W = 428;

const P = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  subtitle: '#515151',
  body: '#2a2929',
  muted: '#9f9e9e',
  label: '#282727',
  placeholder: '#9f9e9e',
  green: '#083b30',
  linkGreen: '#04c129',
  cardBorder: '#efefef',
  inputBorder: '#dddddd',
  handle: '#d9d9d9',
  iconHalo: 'rgba(4, 193, 41, 0.12)',
  iconBadgeBg: 'rgba(4,193,41,0.15)',
  iconBadgeBorder: 'rgba(4,193,41,0.15)',
  chatWell: '#f3fff5',
  bannerBg: 'rgba(4,193,41,0.08)',
  bannerBorder: 'rgba(4,193,41,0.2)',
  backBtnBorder: 'rgba(8,59,48,0.17)',
};

const ASSETS = {
  ctaBg: require('../../assets/images/cta-bg.png'),
};

const STATUS_CONFIG: Record<
  IssueStatus,
  { label: string; color: string; bg: string; strip: string }
> = {
  open: { label: 'Open', color: '#083b30', bg: 'rgba(4,193,41,0.1)', strip: '#04c129' },
  in_progress: { label: 'In Progress', color: '#b45309', bg: 'rgba(255,197,8,0.13)', strip: '#ffc508' },
  resolved: { label: 'Resolved', color: '#083b30', bg: 'rgba(4,193,41,0.1)', strip: '#04c129' },
  closed: { label: 'Closed', color: P.muted, bg: '#f3f3f3', strip: '#9f9e9e' },
};

export interface ReportIssueModalProps {
  visible: boolean;
  onClose: () => void;
  entityType: string;
  entityId: string;
  entityTitle?: string;
}

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function cardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 5,
  };
}

export function ReportIssueModal({
  visible,
  onClose,
  entityType,
  entityId,
  entityTitle,
}: ReportIssueModalProps) {
  const feedback = useFeedback();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;

  const sheetW = Math.min(u(MODAL_SHEET_MAX_WIDTH_PT, sx), screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2);
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;

  const [issues, setIssues] = useState<IIssue[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newDescription, setNewDescription] = useState('');
  const [selectedIssue, setSelectedIssue] = useState<IIssue | null>(null);
  const [commentText, setCommentText] = useState('');
  const [addingComment, setAddingComment] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const isChat = !!selectedIssue;
  const hasIssues = issues.length > 0;
  const isEmptyList = !loading && !hasIssues;

  /** Figma 101:15208 — shorter empty sheet; 338:1620 — list with issues; 338:2289 — full chat */
  const listSheetH = isEmptyList
    ? Math.min(screenH * 0.82, Math.max(u(560, sx), screenH * 0.66))
    : Math.min(screenH * 0.9, Math.max(u(640, sx), screenH * 0.76));
  const chatSheetH = Math.min(screenH * 0.94, screenH - insets.top - u(8, sx));
  const sheetH = isChat ? chatSheetH : listSheetH;

  useEffect(() => {
    if (!visible) return;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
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
    } catch (err: unknown) {
      feedback.error(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [visible, entityType, entityId, feedback]);

  useEffect(() => {
    if (visible) {
      fetchIssues();
      setSelectedIssue(null);
      setNewDescription('');
      setCommentText('');
    }
  }, [visible, fetchIssues]);

  const handleCreateIssue = async () => {
    const desc = newDescription.trim();
    if (!desc) {
      feedback.error('Please describe the issue');
      return;
    }
    setSubmitting(true);
    try {
      const created = await issueService.create(entityType, entityId, desc);
      setIssues((prev) => [created, ...prev]);
      setNewDescription('');
      setSelectedIssue(created);
      feedback.success('Issue reported successfully');
    } catch (err: unknown) {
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
      setIssues((prev) => prev.map((i) => (i._id === updated._id ? updated : i)));
      setSelectedIssue(updated);
      setCommentText('');
    } catch (err: unknown) {
      feedback.error(getUserFriendlyErrorMessage(err));
    } finally {
      setAddingComment(false);
    }
  };

  const formatDate = (d: Date | string) => {
    const date = typeof d === 'string' ? new Date(d) : d;
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  if (!visible) return null;

  const sheetBody = (
    <LinearGradient
      colors={[P.sheetBgBottom, P.sheetBgTop]}
      locations={[0, 0.87]}
      style={[
        styles.sheet,
        {
          width: sheetW,
          height: sheetH,
          borderTopLeftRadius: u(20, sx),
          borderTopRightRadius: u(20, sx),
          paddingBottom: isChat ? 0 : insets.bottom,
        },
      ]}
    >
      {!isChat ? (
        <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
          <View style={[styles.handleBar, { width: u(60, sx), height: u(5, sx), borderRadius: u(100, sx) }]} />
        </View>
      ) : null}

      {isChat && selectedIssue ? (
        <SupportChatPane
          sx={sx}
          insetX={insetX}
          contentW={contentW}
          issue={selectedIssue}
          entityTitle={entityTitle}
          commentText={commentText}
          addingComment={addingComment}
          bottomInset={insets.bottom}
          onBack={() => setSelectedIssue(null)}
          onCommentChange={setCommentText}
          onSend={handleAddComment}
          formatDate={formatDate}
        />
      ) : (
        <IssueListPane
          sx={sx}
          insetX={insetX}
          contentW={contentW}
          entityTitle={entityTitle}
          issues={issues}
          loading={loading}
          submitting={submitting}
          isEmptyList={isEmptyList}
          newDescription={newDescription}
          onDescriptionChange={setNewDescription}
          onSubmit={handleCreateIssue}
          onSelectIssue={setSelectedIssue}
          formatDate={formatDate}
        />
      )}
    </LinearGradient>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.modalRoot, !isChat && keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null]}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Dismiss" />
        <View style={styles.sheetOuter} pointerEvents="box-none">
          {isChat ? (
            <KeyboardAvoidingView
              style={{ width: sheetW, height: sheetH }}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              keyboardVerticalOffset={0}
              pointerEvents="box-none"
            >
              {sheetBody}
            </KeyboardAvoidingView>
          ) : (
            sheetBody
          )}
        </View>
      </View>
    </Modal>
  );
}

function IssueListPane({
  sx,
  insetX,
  contentW,
  entityTitle,
  issues,
  loading,
  submitting,
  isEmptyList,
  newDescription,
  onDescriptionChange,
  onSubmit,
  onSelectIssue,
  formatDate,
}: {
  sx: number;
  insetX: number;
  contentW: number;
  entityTitle?: string;
  issues: IIssue[];
  loading: boolean;
  submitting: boolean;
  isEmptyList: boolean;
  newDescription: string;
  onDescriptionChange: (v: string) => void;
  onSubmit: () => void;
  onSelectIssue: (issue: IIssue) => void;
  formatDate: (d: Date | string) => string;
}) {
  const badgeSize = u(55, sx);
  const flagIconW = u(22, sx);
  const flagIconH = u(30, sx);

  return (
    <View style={{ flex: 1 }}>
      <View
        style={[
          styles.heroIconBadge,
          {
            marginTop: u(14, sx),
            width: badgeSize,
            height: badgeSize,
            borderRadius: u(13, sx),
            borderWidth: 1,
          },
        ]}
      >
        <ProductDetailFlagIcon width={flagIconW} height={flagIconH} />
      </View>

      <Text
        style={[styles.heroTitle, { marginTop: u(12, sx), fontSize: u(22, sx), lineHeight: u(33, sx), paddingHorizontal: insetX }]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        Report An Issue
      </Text>

      <Text
        style={[
          styles.heroSubtitle,
          {
            marginTop: u(6, sx),
            fontSize: u(15, sx),
            lineHeight: u(20, sx),
            paddingHorizontal: insetX,
          },
        ]}
        numberOfLines={2}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        {entityTitle ?? 'Tell us what went wrong with this product'}
      </Text>

      <ScrollView
        style={{ flex: 1, alignSelf: 'stretch' }}
        contentContainerStyle={{
          paddingHorizontal: insetX,
          paddingTop: u(18, sx),
          paddingBottom: u(20, sx),
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.formCard, { width: contentW, borderRadius: u(10, sx), padding: u(16, sx) }, cardShadow()]}>
          <Text style={[styles.cardTitle, { fontSize: u(16, sx), lineHeight: u(28, sx) }]}>Describe The Issue</Text>
          <Text style={[styles.cardHint, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(4, sx) }]}>
            Our support team will respond as soon as possible
          </Text>
          <TextInput
            style={[
              styles.descInput,
              {
                marginTop: u(12, sx),
                minHeight: u(100, sx),
                borderRadius: u(10, sx),
                padding: u(12, sx),
                fontSize: u(14, sx),
              },
            ]}
            placeholder="What's wrong? Be as specific as possible..."
            placeholderTextColor={P.placeholder}
            value={newDescription}
            onChangeText={onDescriptionChange}
            multiline
            numberOfLines={4}
            maxLength={500}
            editable={!submitting}
            textAlignVertical="top"
          />
          <View style={[styles.inputFooter, { marginTop: u(10, sx) }]}>
            <Text style={[styles.charCount, { fontSize: u(12, sx) }]}>{newDescription.length}/500</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Submit issue"
            disabled={submitting || !newDescription.trim()}
            onPress={onSubmit}
            style={[
              styles.submitBtn,
              {
                width: '100%',
                height: u(55, sx),
                borderRadius: u(10, sx),
                marginTop: u(14, sx),
                opacity: submitting || !newDescription.trim() ? 0.55 : 1,
              },
            ]}
          >
            <Image source={ASSETS.ctaBg} style={StyleSheet.absoluteFillObject} resizeMode="stretch" />
            {submitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={[styles.submitBtnText, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>SUBMIT</Text>
            )}
          </Pressable>
        </View>

        <Text
          style={[
            styles.sectionKicker,
            { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(20, sx), marginBottom: u(10, sx) },
          ]}
        >
          Your Reported Issues
        </Text>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={P.green} />
            <Text style={[styles.loadingText, { fontSize: u(14, sx), marginTop: u(8, sx) }]}>Loading issues...</Text>
          </View>
        ) : isEmptyList ? (
          <View style={[styles.emptyCard, { width: contentW, borderRadius: u(10, sx), paddingVertical: u(32, sx) }, cardShadow()]}>
            <LinearGradient
              colors={['rgba(4,193,41,0.14)', 'rgba(4,193,41,0.04)']}
              style={[styles.emptyIconWell, { width: u(64, sx), height: u(64, sx), borderRadius: u(20, sx) }]}
            >
              <Ionicons name="shield-checkmark" size={u(34, sx)} color={P.green} />
            </LinearGradient>
            <Text style={[styles.emptyTitle, { fontSize: u(16, sx), marginTop: u(12, sx) }]}>All Clear!</Text>
            <Text style={[styles.emptySubtitle, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(6, sx), paddingHorizontal: u(16, sx) }]}>
              No issues reported for this product yet
            </Text>
          </View>
        ) : (
          issues.map((issue) => {
            const cfg = STATUS_CONFIG[issue.status];
            return (
              <Pressable
                key={issue._id}
                accessibilityRole="button"
                onPress={() => onSelectIssue(issue)}
                style={[
                  styles.issueCard,
                  { width: contentW, borderRadius: u(10, sx), marginBottom: u(10, sx) },
                  cardShadow(),
                ]}
              >
                <View style={[styles.issueStrip, { backgroundColor: cfg.strip, width: u(4, sx) }]} />
                <View style={{ flex: 1, padding: u(14, sx) }}>
                  <View style={styles.issueCardTop}>
                    <View style={[styles.statusPill, { backgroundColor: cfg.bg, paddingHorizontal: u(10, sx), paddingVertical: u(4, sx) }]}>
                      <View style={[styles.statusDot, { backgroundColor: cfg.strip }]} />
                      <Text style={[styles.statusPillText, { color: cfg.color, fontSize: u(12, sx) }]}>{cfg.label}</Text>
                    </View>
                    <Text style={[styles.issueDate, { fontSize: u(12, sx) }]}>{formatDate(issue.createdAt)}</Text>
                  </View>
                  <Text style={[styles.issuePreview, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(8, sx) }]} numberOfLines={2}>
                    {issue.description}
                  </Text>
                  <View style={[styles.issueCardFooter, { marginTop: u(10, sx) }]}>
                    <View style={styles.viewChatRow}>
                      <Ionicons name="chatbubbles-outline" size={u(15, sx)} color={P.linkGreen} />
                      <Text style={[styles.viewChatText, { fontSize: u(13, sx), marginLeft: u(6, sx) }]}>
                        View Chat
                        {(issue.comments?.length ?? 0) > 0
                          ? ` · ${issue.comments!.length}`
                          : ''}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={u(18, sx)} color={P.linkGreen} />
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

function SupportChatPane({
  sx,
  insetX,
  contentW,
  issue,
  entityTitle,
  commentText,
  addingComment,
  bottomInset,
  onBack,
  onCommentChange,
  onSend,
  formatDate,
}: {
  sx: number;
  insetX: number;
  contentW: number;
  issue: IIssue;
  entityTitle?: string;
  commentText: string;
  addingComment: boolean;
  bottomInset: number;
  onBack: () => void;
  onCommentChange: (v: string) => void;
  onSend: () => void;
  formatDate: (d: Date | string) => string;
}) {
  const cfg = STATUS_CONFIG[issue.status as IssueStatus];
  const issueUid = ((issue.userId as { _id?: string })?._id ?? issue.userId)?.toString();

  return (
    <View style={styles.chatRoot}>
      <View
        style={[
          styles.chatHeaderBlock,
          {
            paddingHorizontal: insetX,
            paddingTop: u(14, sx),
            paddingBottom: u(12, sx),
          },
        ]}
      >
        <View style={styles.chatHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to issues"
            onPress={onBack}
            hitSlop={12}
            style={[
              styles.chatBackBtn,
              {
                width: u(40, sx),
                height: u(40, sx),
                borderRadius: u(10, sx),
                borderWidth: 1,
              },
            ]}
          >
            <Ionicons name="chevron-back" size={u(22, sx)} color={P.green} />
          </Pressable>

          <View style={[styles.chatHeaderCenter, { marginLeft: u(10, sx) }]}>
            <View
              style={[
                styles.chatAvatarBadge,
                {
                  width: u(55, sx),
                  height: u(55, sx),
                  borderRadius: u(13, sx),
                  borderWidth: 1,
                },
              ]}
            >
              <LinearGradient
                colors={['rgba(4,193,41,0.18)', 'rgba(4,193,41,0.06)']}
                style={[StyleSheet.absoluteFillObject, { borderRadius: u(12, sx) }]}
              />
              <Ionicons name="headset" size={u(28, sx)} color={P.green} style={{ zIndex: 1 }} />
              <View style={[styles.onlineDot, { width: u(11, sx), height: u(11, sx), borderRadius: u(6, sx) }]} />
            </View>
            <View style={{ flex: 1, marginLeft: u(12, sx), minWidth: 0 }}>
              <Text style={[styles.chatTitle, { fontSize: u(18, sx), lineHeight: u(28, sx) }]} numberOfLines={1}>
                Support Chat
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: u(2, sx) }}>
                <Text style={[styles.chatSubtitle, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}>Adipelli Support</Text>
                <Text style={[styles.chatOnline, { fontSize: u(14, sx), lineHeight: u(20, sx), marginLeft: u(4, sx) }]}>
                  • Online
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.issueBanner, { marginTop: u(12, sx), borderRadius: u(10, sx), borderWidth: 1 }]}>
          <View style={[styles.issueBannerAccent, { width: u(4, sx), borderRadius: u(4, sx) }]} />
          <View style={{ flex: 1, paddingVertical: u(12, sx), paddingRight: u(12, sx) }}>
            <View style={styles.issueBannerHeaderRow}>
              <Ionicons name="flag" size={u(12, sx)} color={P.green} />
              <Text style={[styles.issueBannerLabel, { fontSize: u(12, sx), marginLeft: u(6, sx) }]}>Reported Issue</Text>
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: cfg.bg, marginLeft: 'auto', paddingHorizontal: u(8, sx), paddingVertical: u(3, sx) },
                ]}
              >
                <View style={[styles.statusDot, { backgroundColor: cfg.strip, width: u(6, sx), height: u(6, sx) }]} />
                <Text style={[styles.statusPillText, { color: cfg.color, fontSize: u(11, sx) }]}>{cfg.label}</Text>
              </View>
            </View>
            {entityTitle ? (
              <Text style={[styles.issueBannerProduct, { fontSize: u(12, sx), marginTop: u(4, sx) }]} numberOfLines={1}>
                {entityTitle}
              </Text>
            ) : null}
            <Text style={[styles.issueBannerText, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(6, sx) }]} numberOfLines={3}>
              {issue.description}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={[styles.messagesList, { backgroundColor: P.chatWell }]}
        contentContainerStyle={{
          paddingHorizontal: insetX,
          paddingTop: u(14, sx),
          paddingBottom: u(12, sx),
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <View style={styles.systemMsg}>
          <Text style={[styles.systemMsgText, { fontSize: u(12, sx) }]}>Issue reported · {formatDate(issue.createdAt)}</Text>
        </View>

        <View style={[styles.messageRow, styles.messageRowUser]}>
          <View
            style={[
              styles.bubble,
              styles.bubbleUser,
              {
                maxWidth: '78%',
                borderRadius: u(10, sx),
                paddingHorizontal: u(12, sx),
                paddingVertical: u(10, sx),
              },
            ]}
          >
            <FigmaPrimaryButtonFill />
            <View style={styles.bubbleInner}>
              <Text style={[styles.bubbleText, styles.bubbleTextUser, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}>
                {issue.description}
              </Text>
              <Text style={[styles.bubbleTime, styles.bubbleTimeUser, { fontSize: u(11, sx), marginTop: u(4, sx) }]}>
                {formatDate(issue.createdAt)}
              </Text>
            </View>
          </View>
        </View>

        {issue.comments?.map((c) => {
          const commentUid = (c.userId?._id ?? c.userId)?.toString();
          const isOwn = commentUid === issueUid;
          return (
            <View key={c._id} style={[styles.messageRow, isOwn ? styles.messageRowUser : styles.messageRowAdmin]}>
              {!isOwn ? (
                <View style={[styles.adminAvatarSmall, { width: u(28, sx), height: u(28, sx), borderRadius: u(14, sx) }]}>
                  <Ionicons name="headset-outline" size={u(14, sx)} color={P.green} />
                </View>
              ) : null}
              <View
                style={[
                  styles.bubble,
                  isOwn ? styles.bubbleUser : styles.bubbleAdmin,
                  {
                    maxWidth: '78%',
                    borderRadius: u(10, sx),
                    paddingHorizontal: u(12, sx),
                    paddingVertical: u(10, sx),
                  },
                  isOwn ? {} : cardShadow(),
                ]}
              >
                {!isOwn ? (
                  <Text style={[styles.bubbleSenderLabel, { fontSize: u(11, sx), marginBottom: u(4, sx) }]}>Support</Text>
                ) : null}
                {isOwn ? <FigmaPrimaryButtonFill /> : null}
                <View style={isOwn ? styles.bubbleInner : undefined}>
                  <Text
                    style={[
                      styles.bubbleText,
                      { fontSize: u(14, sx), lineHeight: u(20, sx) },
                      isOwn ? styles.bubbleTextUser : styles.bubbleTextAdmin,
                    ]}
                  >
                    {c.text}
                  </Text>
                  <Text
                    style={[
                      styles.bubbleTime,
                      { fontSize: u(11, sx), marginTop: u(4, sx) },
                      isOwn ? styles.bubbleTimeUser : styles.bubbleTimeAdmin,
                    ]}
                  >
                    {formatDate(c.createdAt)}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.inputBar,
          {
            paddingHorizontal: insetX,
            paddingTop: u(12, sx),
            paddingBottom: Math.max(bottomInset, u(12, sx)),
            borderTopWidth: 1,
            borderTopColor: P.cardBorder,
          },
        ]}
      >
        <TextInput
          style={[
            styles.messageInput,
            {
              flex: 1,
              minHeight: u(44, sx),
              maxHeight: u(100, sx),
              borderRadius: u(10, sx),
              paddingHorizontal: u(12, sx),
              paddingVertical: u(10, sx),
              fontSize: u(14, sx),
              borderWidth: 1,
            },
          ]}
          placeholder="Type a message..."
          placeholderTextColor={P.placeholder}
          value={commentText}
          onChangeText={onCommentChange}
          multiline
          maxLength={1000}
          editable={!addingComment}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          disabled={!commentText.trim() || addingComment}
          onPress={onSend}
          style={[
            styles.sendBtnOuter,
            {
              width: u(44, sx),
              height: u(44, sx),
              borderRadius: u(10, sx),
              marginLeft: u(10, sx),
              opacity: !commentText.trim() || addingComment ? 0.5 : 1,
            },
          ]}
        >
          {addingComment ? (
            <ActivityIndicator size="small" color={P.green} />
          ) : (
            <>
              <FigmaPrimaryButtonFill />
              <Ionicons name="send" size={u(18, sx)} color="#ffffff" style={{ zIndex: 1 }} />
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: P.overlay,
  },
  sheetOuter: {
    alignItems: 'center',
  },
  sheet: {
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
  },
  handleBar: {
    backgroundColor: P.handle,
  },
  heroIconBadge: {
    alignSelf: 'center',
    backgroundColor: P.iconBadgeBg,
    borderColor: P.iconBadgeBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: P.title,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  heroSubtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.subtitle,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
  },
  cardTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.title,
    textTransform: 'capitalize',
  },
  cardHint: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.subtitle,
    textTransform: 'capitalize',
  },
  descInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.inputBorder,
    fontFamily: 'Parkinsans_400Regular',
    color: P.title,
  },
  inputFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  charCount: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.muted,
  },
  submitBtn: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  sectionKicker: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.title,
    textTransform: 'capitalize',
  },
  centered: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  loadingText: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.muted,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
    alignItems: 'center',
  },
  emptyIconWell: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  emptyTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.title,
    textTransform: 'capitalize',
  },
  emptySubtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.subtitle,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  issueCard: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
    overflow: 'hidden',
  },
  issueStrip: {
    alignSelf: 'stretch',
  },
  issueCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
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
  issueDate: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.muted,
  },
  issuePreview: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.body,
  },
  viewChatRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewChatText: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.linkGreen,
  },
  issueCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commentCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentCountText: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.muted,
  },
  chatRoot: {
    flex: 1,
  },
  chatHeaderBlock: {
    backgroundColor: 'transparent',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatBackBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderColor: P.backBtnBorder,
  },
  chatHeaderCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatAvatarBadge: {
    backgroundColor: P.iconBadgeBg,
    borderColor: P.iconBadgeBorder,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: P.linkGreen,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  chatTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.title,
    textTransform: 'capitalize',
  },
  chatSubtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.subtitle,
  },
  chatOnline: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.linkGreen,
  },
  issueBanner: {
    flexDirection: 'row',
    backgroundColor: P.bannerBg,
    borderColor: P.bannerBorder,
    overflow: 'hidden',
  },
  issueBannerProduct: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.muted,
    paddingLeft: 4,
  },
  issueBannerAccent: {
    backgroundColor: P.green,
    marginVertical: 10,
    marginLeft: 10,
    marginRight: 8,
  },
  issueBannerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 4,
  },
  issueBannerLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.green,
    textTransform: 'capitalize',
  },
  issueBannerText: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.body,
  },
  messagesList: {
    flex: 1,
  },
  systemMsg: {
    alignItems: 'center',
    marginBottom: 14,
  },
  systemMsgText: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.muted,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    overflow: 'hidden',
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'flex-end',
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  messageRowAdmin: {
    justifyContent: 'flex-start',
  },
  adminAvatarSmall: {
    backgroundColor: P.iconHalo,
    borderWidth: 1,
    borderColor: P.iconBadgeBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  bubble: {
    overflow: 'hidden',
    position: 'relative',
  },
  bubbleUser: {
    borderBottomRightRadius: 4,
  },
  bubbleAdmin: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
    borderBottomLeftRadius: 4,
  },
  bubbleInner: {
    zIndex: 1,
  },
  bubbleSenderLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.green,
    textTransform: 'capitalize',
  },
  bubbleText: {
    fontFamily: 'Parkinsans_400Regular',
  },
  bubbleTextUser: {
    color: '#ffffff',
    zIndex: 1,
  },
  bubbleTextAdmin: {
    color: P.title,
  },
  bubbleTime: {
    fontFamily: 'Parkinsans_400Regular',
  },
  bubbleTimeUser: {
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'right',
    zIndex: 1,
  },
  bubbleTimeAdmin: {
    color: P.muted,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#ffffff',
  },
  messageInput: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.title,
    borderColor: P.inputBorder,
    backgroundColor: '#ffffff',
  },
  sendBtnOuter: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
