import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  SupportChatAdminIcon,
  SupportChatFlagIcon,
  SupportChatHeaderIcon,
  SupportChatMicIcon,
  SupportChatSendIcon,
} from '../../components/ReportIssue/reportIssueAssets';
import {
  REPORT_ISSUE_FIGMA_W,
  REPORT_ISSUE_P as P,
  REPORT_ISSUE_STATUS as STATUS_CONFIG,
  formatIssueMessageTime,
  isOwnIssueComment,
  reportIssueU as u,
} from '../../components/ReportIssue/reportIssueShared';
import { useFeedback } from '../../components/FeedbackSystem';
import { useAuth } from '../../hooks/useAuth';
import { issueService } from '../../services';
import type { IIssue, IssueStatus } from '@adipeli/shared-types/src/issue';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import { SupportChatContentSkeleton } from '../../components/SkeletonLoader';
import { useInitialSkeleton } from '../../hooks/useInitialSkeleton';
import {
  AppScreenHeader,
  APP_SCREEN_HEADER_TOKENS,
  appU,
  useAppScreenHeaderMetrics,
} from '../components/AppScreenHeader';
import {
  FIGMA_SUPPORT_CHAT_HEADER_ICON_GAP_PT,
  FIGMA_SUPPORT_CHAT_HEADER_ICON_PT,
} from '../constants/screenHeader';

export type SupportChatRouteParams = {
  issueId: string;
  entityType: string;
  entityId: string;
  entityTitle?: string;
};

type SupportChatRoute = RouteProp<{ SupportChat: SupportChatRouteParams }, 'SupportChat'>;

const FIGMA_ISSUE_FLAG_W_PT = 14;
const FIGMA_ISSUE_FLAG_H_PT = 18;
const FIGMA_ISSUE_FLAG_GAP_PT = 8;
const FIGMA_ISSUE_KICKER_SIZE_PT = 12;
const FIGMA_ISSUE_KICKER_LINE_PT = 16;
const FIGMA_ISSUE_TITLE_SIZE_PT = 16;
const FIGMA_ISSUE_TITLE_LINE_PT = 22;
const FIGMA_ISSUE_TITLE_TOP_GAP_PT = 4;
const FIGMA_ISSUE_STATUS_SIZE_PT = 12;
const FIGMA_ISSUE_CARD_PAD_TOP_PT = 18;
const FIGMA_ISSUE_CARD_PAD_BOTTOM_PT = 14;
const FIGMA_CHAT_ADMIN_AVATAR_PT = 46;
const FIGMA_CHAT_BUBBLE_RADIUS_PT = 10;
const FIGMA_CHAT_BUBBLE_PAD_H_PT = 12;
const FIGMA_CHAT_BUBBLE_PAD_V_PT = 10;
const FIGMA_CHAT_AVATAR_GAP_PT = 8;
const FIGMA_CHAT_ROW_GAP_PT = 12;
const SUPPORT_WELCOME_MESSAGE =
  "Hello! I'm from Adipelli Support Team. How can I help you today?";
const FIGMA_CHAT_INPUT_MIN_H_PT = 48;
const FIGMA_CHAT_INPUT_RADIUS_PT = 24;
const FIGMA_CHAT_SEND_BTN_PT = 48;
const FIGMA_CHAT_SEND_GAP_PT = 12;
const FIGMA_CHAT_MIC_SIZE_PT = 20;
const FIGMA_CHAT_SEND_ICON_PT = 22;
const FIGMA_CHAT_INPUT_BORDER = '#dddddd';
const FIGMA_CHAT_INPUT_PAD_H_PT = 14;
const FIGMA_CHAT_MIC_GAP_PT = 10;

type SupportChatBubbleProps = {
  sx: number;
  text: string;
  time: Date | string;
  variant: 'admin' | 'user';
};

function SupportChatBubble({ sx, text, time, variant }: SupportChatBubbleProps) {
  const isAdmin = variant === 'admin';
  return (
    <View
      style={[
        styles.bubble,
        isAdmin ? styles.bubbleAdmin : styles.bubbleUser,
        {
          maxWidth: '78%',
          borderRadius: u(FIGMA_CHAT_BUBBLE_RADIUS_PT, sx),
          paddingHorizontal: u(FIGMA_CHAT_BUBBLE_PAD_H_PT, sx),
          paddingVertical: u(FIGMA_CHAT_BUBBLE_PAD_V_PT, sx),
        },
      ]}
    >
      <Text
        style={[
          isAdmin ? styles.bubbleTextAdmin : styles.bubbleTextUser,
          { fontSize: u(14, sx), lineHeight: u(20, sx) },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        {text}
      </Text>
      <Text
        style={[
          isAdmin ? styles.bubbleTimeAdmin : styles.bubbleTimeUser,
          { fontSize: u(11, sx), lineHeight: u(14, sx), marginTop: u(6, sx) },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        {formatIssueMessageTime(time)}
      </Text>
    </View>
  );
}

export default function SupportChatScreen() {
  const navigation = useNavigation();
  const route = useRoute<SupportChatRoute>();
  const { issueId, entityTitle } = route.params;
  const { user } = useAuth();
  const feedback = useFeedback();
  const scrollRef = useRef<ScrollView>(null);
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / REPORT_ISSUE_FIGMA_W;
  const headerT = APP_SCREEN_HEADER_TOKENS;
  const { insetX } = useAppScreenHeaderMetrics(screenW, insets.top);

  const [issue, setIssue] = useState<IIssue | null>(null);
  const [loading, setLoading] = useState(true);
  const showChatSkeleton = useInitialSkeleton(loading, Boolean(issue));
  const [commentText, setCommentText] = useState('');
  const [addingComment, setAddingComment] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const inputBarPadV = u(12, sx);
  const inputBarH = inputBarPadV * 2 + u(FIGMA_CHAT_INPUT_MIN_H_PT, sx);
  const isKeyboardOpen = keyboardHeight > 0;
  const keyboardBottomOffset = isKeyboardOpen
    ? Platform.OS === 'ios'
      ? Math.max(0, keyboardHeight - insets.bottom)
      : keyboardHeight
    : 0;
  const inputBarSafeBottom = isKeyboardOpen ? u(12, sx) : Math.max(insets.bottom, u(12, sx));
  const messagesBottomPad = inputBarH + inputBarSafeBottom + u(8, sx);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
      setKeyboardHeight(0);
    };
  }, []);

  const loadIssue = useCallback(async () => {
    setLoading(true);
    try {
      const data = await issueService.get(issueId);
      setIssue(data);
    } catch (err: unknown) {
      feedback.error(getUserFriendlyErrorMessage(err));
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  }, [issueId, feedback, navigation]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      navigation.goBack();
      return true;
    });
    return () => sub.remove();
  }, [navigation]);

  const issueUid = issue
    ? ((issue.userId as { _id?: string })?._id ?? issue.userId)?.toString()
    : undefined;
  const currentUserId = user?._id?.toString();
  const cfg = issue ? STATUS_CONFIG[issue.status as IssueStatus] : STATUS_CONFIG.open;
  const hasText = commentText.trim().length > 0;
  const canSend = hasText && !addingComment;

  const issueCardTitle =
    entityTitle?.trim() ||
    issue?.description?.trim() ||
    'Reported issue';

  const scrollToLatest = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  useEffect(() => {
    if (!loading && issue) {
      scrollToLatest();
    }
  }, [loading, issue, scrollToLatest]);

  useEffect(() => {
    if (keyboardHeight > 0) {
      scrollToLatest();
    }
  }, [keyboardHeight, scrollToLatest]);

  const handleSend = async () => {
    const text = commentText.trim();
    if (!text || !issue?._id) return;
    setAddingComment(true);
    try {
      const updated = await issueService.addComment(issue._id, text);
      setIssue(updated);
      setCommentText('');
      scrollToLatest();
    } catch (err: unknown) {
      feedback.error(getUserFriendlyErrorMessage(err));
    } finally {
      setAddingComment(false);
    }
  };

  return (
    <View style={styles.root}>
      <AppScreenHeader
        onBack={() => navigation.goBack()}
        titleRowContent={
          <View
            style={styles.headerSupportRow}
            accessibilityRole="header"
            accessibilityLabel="Support Chat, Adipelli Support Team"
          >
            <View style={styles.headerIconSlot}>
              <SupportChatHeaderIcon
                width={u(FIGMA_SUPPORT_CHAT_HEADER_ICON_PT, sx)}
                height={u(FIGMA_SUPPORT_CHAT_HEADER_ICON_PT, sx)}
              />
            </View>
            <View
              style={[
                styles.headerSupportTextCol,
                { marginLeft: u(FIGMA_SUPPORT_CHAT_HEADER_ICON_GAP_PT, sx) },
              ]}
            >
              <Text
                style={[
                  styles.headerTitle,
                  {
                    fontSize: appU(headerT.titleSizePt, sx),
                    lineHeight: appU(headerT.titleLineHeightPt, sx),
                  },
                ]}
                numberOfLines={1}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Support Chat
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  {
                    fontSize: appU(headerT.subtitleSizePt, sx),
                    lineHeight: appU(headerT.subtitleLineHeightPt, sx),
                    marginTop: appU(headerT.gapTitleToSubtitlePt, sx),
                  },
                ]}
                numberOfLines={2}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Adipelli Support Team
              </Text>
            </View>
          </View>
        }
      />

      {!issue ? (
        showChatSkeleton ? (
          <SupportChatContentSkeleton sx={sx} insetX={insetX} />
        ) : null
      ) : (
        <View style={styles.body}>
          <View style={styles.issueCard}>
            <View
              style={[
                styles.issueCardInner,
                {
                  paddingHorizontal: insetX,
                  paddingTop: u(FIGMA_ISSUE_CARD_PAD_TOP_PT, sx),
                  paddingBottom: u(FIGMA_ISSUE_CARD_PAD_BOTTOM_PT, sx),
                },
              ]}
            >
              <View style={styles.issueCardKickerRow}>
                <SupportChatFlagIcon
                  width={u(FIGMA_ISSUE_FLAG_W_PT, sx)}
                  height={u(FIGMA_ISSUE_FLAG_H_PT, sx)}
                />
                <Text
                  style={[
                    styles.issueCardKicker,
                    {
                      fontSize: u(FIGMA_ISSUE_KICKER_SIZE_PT, sx),
                      lineHeight: u(FIGMA_ISSUE_KICKER_LINE_PT, sx),
                      marginLeft: u(FIGMA_ISSUE_FLAG_GAP_PT, sx),
                    },
                  ]}
                  numberOfLines={1}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  Your Reported Issues
                </Text>
                <View style={[styles.issueCardStatusRow, { marginLeft: u(8, sx) }]}>
                  <Ionicons
                    name="time-outline"
                    size={Math.round(u(FIGMA_ISSUE_STATUS_SIZE_PT, sx))}
                    color={cfg.color}
                  />
                  <Text
                    style={[
                      styles.issueCardStatusText,
                      {
                        color: cfg.color,
                        fontSize: u(FIGMA_ISSUE_STATUS_SIZE_PT, sx),
                        marginLeft: u(4, sx),
                      },
                    ]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    {cfg.label}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.issueCardTitle,
                  {
                    fontSize: u(FIGMA_ISSUE_TITLE_SIZE_PT, sx),
                    lineHeight: u(FIGMA_ISSUE_TITLE_LINE_PT, sx),
                    marginTop: u(FIGMA_ISSUE_TITLE_TOP_GAP_PT, sx),
                  },
                ]}
                numberOfLines={2}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                {issueCardTitle}
              </Text>
            </View>
          </View>

          <ScrollView
            ref={scrollRef}
            style={[styles.messagesList, { backgroundColor: P.chatWell }]}
            contentContainerStyle={{
              paddingHorizontal: insetX,
              paddingTop: u(FIGMA_CHAT_ROW_GAP_PT, sx),
              paddingBottom: messagesBottomPad,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            <View
              style={[
                styles.messageRow,
                styles.messageRowAdmin,
                { marginBottom: u(FIGMA_CHAT_ROW_GAP_PT, sx) },
              ]}
            >
              <View style={[styles.messageAvatarSlot, { marginRight: u(FIGMA_CHAT_AVATAR_GAP_PT, sx) }]}>
                <SupportChatAdminIcon
                  width={u(FIGMA_CHAT_ADMIN_AVATAR_PT, sx)}
                  height={u(FIGMA_CHAT_ADMIN_AVATAR_PT, sx)}
                />
              </View>
              <SupportChatBubble
                sx={sx}
                variant="admin"
                text={SUPPORT_WELCOME_MESSAGE}
                time={issue.createdAt}
              />
            </View>

            <View
              style={[
                styles.messageRow,
                styles.messageRowUser,
                { marginBottom: u(FIGMA_CHAT_ROW_GAP_PT, sx) },
              ]}
            >
              <SupportChatBubble
                sx={sx}
                variant="user"
                text={issue.description}
                time={issue.createdAt}
              />
            </View>

            {issue.comments?.map((c) => {
              const commentUid = (c.userId?._id ?? c.userId)?.toString();
              const isOwn = isOwnIssueComment(commentUid, issueUid, c.role, currentUserId);
              return (
                <View
                  key={c._id}
                  style={[
                    styles.messageRow,
                    isOwn ? styles.messageRowUser : styles.messageRowAdmin,
                    { marginBottom: u(FIGMA_CHAT_ROW_GAP_PT, sx) },
                  ]}
                >
                  {!isOwn ? (
                    <View style={[styles.messageAvatarSlot, { marginRight: u(FIGMA_CHAT_AVATAR_GAP_PT, sx) }]}>
                      <SupportChatAdminIcon
                        width={u(FIGMA_CHAT_ADMIN_AVATAR_PT, sx)}
                        height={u(FIGMA_CHAT_ADMIN_AVATAR_PT, sx)}
                      />
                    </View>
                  ) : null}
                  <SupportChatBubble sx={sx} variant={isOwn ? 'user' : 'admin'} text={c.text} time={c.createdAt} />
                </View>
              );
            })}
          </ScrollView>

          <View
            style={[
              styles.inputBarDock,
              {
                paddingHorizontal: insetX,
                paddingTop: inputBarPadV,
                paddingBottom: inputBarSafeBottom,
                bottom: keyboardBottomOffset,
              },
            ]}
          >
            <View
              style={[
                styles.inputShell,
                {
                  minHeight: u(FIGMA_CHAT_INPUT_MIN_H_PT, sx),
                  borderRadius: u(FIGMA_CHAT_INPUT_RADIUS_PT, sx),
                  paddingLeft: u(FIGMA_CHAT_INPUT_PAD_H_PT, sx),
                  paddingRight: u(12, sx),
                  borderColor: FIGMA_CHAT_INPUT_BORDER,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Record voice message"
                hitSlop={8}
                style={[styles.recordBtn, { marginRight: u(FIGMA_CHAT_MIC_GAP_PT, sx) }]}
              >
                <SupportChatMicIcon
                  width={u(FIGMA_CHAT_MIC_SIZE_PT, sx)}
                  height={u(FIGMA_CHAT_MIC_SIZE_PT, sx)}
                />
              </Pressable>
              <TextInput
                style={[
                  styles.messageInput,
                  {
                    fontSize: u(14, sx),
                    lineHeight: u(20, sx),
                    minHeight: u(FIGMA_CHAT_INPUT_MIN_H_PT - 24, sx),
                    maxHeight: u(100, sx),
                    paddingVertical: u(12, sx),
                    paddingRight: u(4, sx),
                  },
                ]}
                placeholder="Write a message..."
                placeholderTextColor={P.placeholder}
                value={commentText}
                onChangeText={setCommentText}
                onFocus={scrollToLatest}
                multiline
                maxLength={1000}
                editable={!addingComment}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send message"
              disabled={!canSend}
              onPress={handleSend}
              style={[
                styles.sendBtnOuter,
                {
                  width: u(FIGMA_CHAT_SEND_BTN_PT, sx),
                  height: u(FIGMA_CHAT_SEND_BTN_PT, sx),
                  borderRadius: u(FIGMA_CHAT_SEND_BTN_PT / 2, sx),
                  marginLeft: u(FIGMA_CHAT_SEND_GAP_PT, sx),
                  borderColor: FIGMA_CHAT_INPUT_BORDER,
                },
              ]}
            >
              {addingComment ? (
                <ActivityIndicator size="small" color={P.green} />
              ) : (
                <SupportChatSendIcon
                  width={u(FIGMA_CHAT_SEND_ICON_PT, sx)}
                  height={u(FIGMA_CHAT_SEND_ICON_PT, sx)}
                />
              )}
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#ffffff' },
  body: { flex: 1 },
  stickyHeaderWrap: { zIndex: 10, elevation: 10, backgroundColor: 'transparent' },
  headerBlock: { width: '100%', zIndex: 1, overflow: 'hidden', backgroundColor: P.green },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  headerInner: { width: '100%' },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  backHit: { paddingVertical: 4, paddingRight: 8 },
  headerTitle: { fontFamily: 'Parkinsans_700Bold', color: '#ffffff', textTransform: 'capitalize' },
  headerSupportRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  headerIconSlot: { flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  headerSupportTextCol: { flex: 1, minWidth: 0, justifyContent: 'center' },
  headerSubtitle: { fontFamily: 'Inter_400Regular', color: '#ffffff' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  issueCard: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: P.cardBorder,
  },
  issueCardInner: { width: '100%' },
  issueCardKickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  issueCardKicker: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'Parkinsans_500Medium',
    color: P.subtitle,
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  issueCardTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: P.title,
    textTransform: 'capitalize',
  },
  issueCardStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  issueCardStatusText: {
    fontFamily: 'Parkinsans_500Medium',
    textTransform: 'capitalize',
  },
  messagesList: { flex: 1 },
  messageRow: { flexDirection: 'row', width: '100%' },
  messageRowUser: { justifyContent: 'flex-end', alignItems: 'flex-end' },
  messageRowAdmin: { justifyContent: 'flex-start', alignItems: 'flex-start' },
  messageAvatarSlot: {
    flexShrink: 0,
  },
  bubble: { flexShrink: 1 },
  bubbleUser: {
    backgroundColor: P.green,
    borderBottomRightRadius: 4,
  },
  bubbleAdmin: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
    borderBottomLeftRadius: 4,
  },
  bubbleTextUser: { fontFamily: 'Parkinsans_400Regular', color: '#ffffff' },
  bubbleTextAdmin: { fontFamily: 'Parkinsans_400Regular', color: P.body },
  bubbleTimeUser: {
    fontFamily: 'Parkinsans_400Regular',
    color: 'rgba(255,255,255,0.65)',
  },
  bubbleTimeAdmin: { fontFamily: 'Parkinsans_400Regular', color: P.muted },
  inputBarDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: P.cardBorder,
    zIndex: 20,
    elevation: 20,
  },
  inputShell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    backgroundColor: '#ffffff',
  },
  recordBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageInput: {
    flex: 1,
    fontFamily: 'Parkinsans_400Regular',
    color: P.title,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    textAlignVertical: 'center',
  },
  sendBtnOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    backgroundColor: '#ffffff',
    flexShrink: 0,
  },
});
