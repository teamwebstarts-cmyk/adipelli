import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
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
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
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
} from '../../components/ReportIssue/reportIssueShared';
import { useFeedback } from '../../components/FeedbackSystem';
import { useAuth } from '../../hooks/useAuth';
import { issueService } from '../../services';
import type { IIssue, IssueStatus } from '@adipeli/shared-types/src/issue';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import { SupportChatContentSkeleton } from '../../components/SkeletonLoader';
import { useInitialSkeleton } from '../../hooks/useInitialSkeleton';
import { useKeyboardComposerInset } from '../../hooks/useKeyboardVisible';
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
import { SUPPORT_CHAT_FIGMA as F, u } from './supportChatFigma';

export type SupportChatRouteParams = {
  issueId: string;
  entityType: string;
  entityId: string;
  entityTitle?: string;
};

type SupportChatRoute = RouteProp<{ SupportChat: SupportChatRouteParams }, 'SupportChat'>;

type SupportChatBubbleProps = {
  sx: number;
  text: string;
  time: Date | string;
  variant: 'admin' | 'user';
};

function SupportChatBubble({ sx, text, time, variant }: SupportChatBubbleProps) {
  const isAdmin = variant === 'admin';
  const radius = u(F.bubbleRadiusPt, sx);

  return (
    <View
      style={[
        styles.bubble,
        isAdmin ? styles.bubbleAdmin : styles.bubbleUser,
        {
          maxWidth: u(isAdmin ? F.bubbleMaxWidthPt : F.userBubbleMaxWidthPt, sx),
          borderRadius: radius,
          paddingHorizontal: u(F.bubblePadHPt, sx),
          paddingVertical: u(F.bubblePadVPt, sx),
        },
        isAdmin
          ? {
            backgroundColor: F.adminBubbleBg,
            borderColor: F.adminBubbleBorder,
            borderBottomLeftRadius: 4,
          }
          : {
            backgroundColor: F.userBubbleBg,
            borderBottomRightRadius: 4,
          },
      ]}
    >
      <Text
        style={[
          isAdmin ? styles.bubbleTextAdmin : styles.bubbleTextUser,
          {
            fontSize: u(F.bubbleBodySizePt, sx),
            lineHeight: u(F.bubbleBodyLinePt, sx),
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        {text}
      </Text>
      <Text
        style={[
          isAdmin ? styles.bubbleTimeAdmin : styles.bubbleTimeUser,
          {
            fontSize: u(F.bubbleTimeSizePt, sx),
            lineHeight: u(F.bubbleTimeLinePt, sx),
            marginTop: u(F.bubbleTimeTopGapPt, sx),
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        {formatIssueMessageTime(time)}
      </Text>
    </View>
  );
}

type SupportChatInputBarProps = {
  sx: number;
  insetX: number;
  bottomPad: number;
  commentText: string;
  addingComment: boolean;
  canSend: boolean;
  onChangeText: (text: string) => void;
  onFocus: () => void;
  onSend: () => void;
};

function SupportChatInputBar({
  sx,
  insetX,
  bottomPad,
  commentText,
  addingComment,
  canSend,
  onChangeText,
  onFocus,
  onSend,
}: SupportChatInputBarProps) {
  const inputBarPadV = u(F.inputBarPadVPt, sx);

  return (
    <View
      style={[
        styles.inputBar,
        {
          paddingHorizontal: insetX,
          paddingTop: inputBarPadV,
          paddingBottom: bottomPad,
        },
      ]}
    >
      <View
        style={[
          styles.inputShell,
          {
            minHeight: u(F.inputMinHPt, sx),
            borderRadius: u(F.inputRadiusPt, sx),
            paddingLeft: u(F.inputPadHPt, sx),
            paddingRight: u(12, sx),
            borderColor: F.inputBorder,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Record voice message"
          hitSlop={8}
          style={[styles.recordBtn, { marginRight: u(F.micGapPt, sx) }]}
        >
          <SupportChatMicIcon
            width={u(F.micSizePt, sx)}
            height={u(F.micSizePt, sx)}
          />
        </Pressable>
        <TextInput
          style={[
            styles.messageInput,
            {
              fontSize: u(F.placeholderSizePt, sx),
              lineHeight: u(22, sx),
              minHeight: u(F.inputMinHPt - 24, sx),
              maxHeight: u(100, sx),
              paddingVertical: u(14, sx),
              paddingRight: u(4, sx),
            },
          ]}
          placeholder="Write a message…"
          placeholderTextColor={F.placeholderColor}
          value={commentText}
          onChangeText={onChangeText}
          onFocus={onFocus}
          multiline
          maxLength={1000}
          editable={!addingComment}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Send message"
        disabled={!canSend}
        onPress={onSend}
        style={[
          styles.sendBtnOuter,
          {
            width: u(F.sendBtnWPt, sx),
            height: u(F.sendBtnHPt, sx),
            borderRadius: u(F.sendBtnHPt / 2, sx),
            marginLeft: u(F.sendGapPt, sx),
            borderColor: F.inputBorder,
          },
        ]}
      >
        {addingComment ? (
          <ActivityIndicator size="small" color={P.green} />
        ) : (
          <SupportChatSendIcon
            width={u(F.sendIconPt, sx)}
            height={u(F.sendIconPt, sx)}
          />
        )}
      </Pressable>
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
  const stickToBottomRef = useRef(true);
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
  const { isKeyboardVisible, composerBottom } = useKeyboardComposerInset();

  const footerBottomPad = isKeyboardVisible
    ? u(F.inputBarPadVPt, sx)
    : Math.max(insets.bottom, u(F.inputBarPadVPt, sx));

  const composerHeight = u(F.inputMinHPt + F.inputBarPadVPt * 2 + 8, sx);
  const scrollViewportInset = composerHeight + composerBottom;

  const scrollToLatest = useCallback((animated = true) => {
    const run = () => scrollRef.current?.scrollToEnd({ animated });
    requestAnimationFrame(run);
    setTimeout(run, 60);
    setTimeout(run, 200);
    setTimeout(run, 350);
  }, []);

  const loadIssue = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await issueService.get(issueId);
      setIssue((prev) => {
        const prevLen = prev?.comments?.length ?? 0;
        const nextLen = data.comments?.length ?? 0;
        if (nextLen > prevLen && stickToBottomRef.current) {
          setTimeout(() => scrollToLatest(), 100);
        }
        return data;
      });
    } catch (err: unknown) {
      if (!silent) {
        feedback.error(getUserFriendlyErrorMessage(err));
        navigation.goBack();
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [issueId, feedback, navigation, scrollToLatest]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  useFocusEffect(
    useCallback(() => {
      const pollMs = 5000;
      const id = setInterval(() => {
        void loadIssue(true);
      }, pollMs);
      return () => clearInterval(id);
    }, [loadIssue]),
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        (navigation as any).navigate('AppTabs', { screen: 'profile' });
      }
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

  const commentCount = issue?.comments?.length ?? 0;

  useEffect(() => {
    if (!loading && issue && stickToBottomRef.current) {
      scrollToLatest(false);
    }
  }, [loading, issue, commentCount, scrollToLatest]);

  useEffect(() => {
    if (isKeyboardVisible && issue) {
      stickToBottomRef.current = true;
      scrollToLatest();
    }
  }, [isKeyboardVisible, composerBottom, issue, scrollToLatest]);

  const handleMessagesScroll = useCallback(
    (event: { nativeEvent: { contentOffset: { y: number }; contentSize: { height: number }; layoutMeasurement: { height: number } } }) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      const distFromBottom =
        contentSize.height - layoutMeasurement.height - contentOffset.y;
      stickToBottomRef.current = distFromBottom < u(96, sx);
    },
    [sx],
  );

  const handleSend = async () => {
    const text = commentText.trim();
    if (!text || !issue?._id) return;
    setAddingComment(true);
    stickToBottomRef.current = true;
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
        onBack={() => {
          if (navigation.canGoBack()) {
            navigation.goBack();
          } else {
            (navigation as any).navigate('AppTabs', { screen: 'profile' });
          }
        }}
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
                numberOfLines={1}
                ellipsizeMode="tail"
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
          <View style={styles.chatAvoid}>
            <SupportChatContentSkeleton sx={sx} insetX={insetX} footerBottomPad={footerBottomPad} />
          </View>
        ) : null
      ) : (
        <>
          <View style={styles.issueCard}>
            <View
              style={[
                styles.issueCardInner,
                {
                  paddingHorizontal: insetX,
                  paddingTop: u(F.issueCardPadTopPt, sx),
                  paddingBottom: u(F.issueCardPadBottomPt, sx),
                },
              ]}
            >
              <View style={styles.issueCardKickerRow}>
                <SupportChatFlagIcon
                  width={u(F.issueFlagWPt, sx)}
                  height={u(F.issueFlagHPt, sx)}
                />
                <Text
                  style={[
                    styles.issueCardKicker,
                    {
                      fontSize: u(F.issueKickerSizePt, sx),
                      lineHeight: u(F.issueKickerLinePt, sx),
                      marginLeft: u(F.issueFlagGapPt, sx),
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
                    size={Math.round(u(F.issueStatusSizePt, sx))}
                    color={cfg.color}
                  />
                  <Text
                    style={[
                      styles.issueCardStatusText,
                      {
                        color: cfg.color,
                        fontSize: u(F.issueStatusSizePt, sx),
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
                    fontSize: u(F.issueTitleSizePt, sx),
                    lineHeight: u(F.issueTitleLinePt, sx),
                    marginTop: u(F.issueTitleTopGapPt, sx),
                  },
                ]}
                numberOfLines={1}
                ellipsizeMode="tail"
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                {issueCardTitle}
              </Text>
            </View>
          </View>

          <KeyboardAvoidingView
            style={styles.chatAvoid}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.chatBody}>
              <ScrollView
                ref={scrollRef}
                style={[
                  styles.messagesList,
                  {
                    backgroundColor: F.chatWell,
                    marginBottom: scrollViewportInset,
                  },
                ]}
                contentContainerStyle={{
                  paddingHorizontal: insetX,
                  paddingTop: u(F.messagesPadTopPt, sx),
                  paddingBottom: u(F.messagesPadBottomPt, sx),
                }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
                onScroll={handleMessagesScroll}
                scrollEventThrottle={16}
                onLayout={() => {
                  if (stickToBottomRef.current) scrollToLatest(false);
                }}
                onContentSizeChange={() => {
                  if (stickToBottomRef.current) {
                    scrollToLatest(false);
                  }
                }}
              >
                <View
                  style={[
                    styles.messageRow,
                    styles.messageRowAdmin,
                    { marginBottom: u(F.messageRowGapPt, sx) },
                  ]}
                >
                  <View style={[styles.messageAvatarSlot, { marginRight: u(F.avatarGapPt, sx) }]}>
                    <SupportChatAdminIcon
                      width={u(F.adminAvatarPt, sx)}
                      height={u(F.adminAvatarPt, sx)}
                    />
                  </View>
                  <SupportChatBubble
                    sx={sx}
                    variant="admin"
                    text={F.welcomeMessage}
                    time={issue.createdAt}
                  />
                </View>

                <View
                  style={[
                    styles.messageRow,
                    styles.messageRowUser,
                    { marginBottom: u(F.messageRowGapPt, sx) },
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
                  const commentUid = (
                    (c.userId as { _id?: string })?._id ?? c.userId
                  )?.toString();
                  const isOwn = isOwnIssueComment(commentUid, issueUid, c.role, currentUserId);
                  return (
                    <View
                      key={c._id}
                      style={[
                        styles.messageRow,
                        isOwn ? styles.messageRowUser : styles.messageRowAdmin,
                        { marginBottom: u(F.messageRowGapPt, sx) },
                      ]}
                    >
                      {!isOwn ? (
                        <View style={[styles.messageAvatarSlot, { marginRight: u(F.avatarGapPt, sx) }]}>
                          <SupportChatAdminIcon
                            width={u(F.adminAvatarPt, sx)}
                            height={u(F.adminAvatarPt, sx)}
                          />
                        </View>
                      ) : null}
                      <SupportChatBubble
                        sx={sx}
                        variant={isOwn ? 'user' : 'admin'}
                        text={c.text}
                        time={c.createdAt}
                      />
                    </View>
                  );
                })}
              </ScrollView>

              <View style={[styles.inputDock, { bottom: composerBottom }]}>
                <SupportChatInputBar
                  sx={sx}
                  insetX={insetX}
                  bottomPad={footerBottomPad}
                  commentText={commentText}
                  addingComment={addingComment}
                  canSend={canSend}
                  onChangeText={(text) => {
                    setCommentText(text);
                    if (stickToBottomRef.current) scrollToLatest(false);
                  }}
                  onFocus={() => {
                    stickToBottomRef.current = true;
                    scrollToLatest();
                  }}
                  onSend={handleSend}
                />
              </View>
            </View>
          </KeyboardAvoidingView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#ffffff' },
  chatAvoid: { flex: 1, minHeight: 0 },
  chatBody: { flex: 1, minHeight: 0, position: 'relative' },
  inputDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
  },
  headerTitle: { fontFamily: 'Parkinsans_700Bold', color: '#ffffff', textTransform: 'capitalize' },
  headerSupportRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  headerIconSlot: { flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  headerSupportTextCol: { flex: 1, minWidth: 0, justifyContent: 'center' },
  headerSubtitle: { fontFamily: 'Inter_400Regular', color: '#ffffff' },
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
    fontFamily: 'Parkinsans_400Regular',
    color: P.subtitle,
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  issueCardTitle: {
    fontFamily: 'Parkinsans_500Medium',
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
  messagesList: { flex: 1, minHeight: 0 },
  messageRow: { flexDirection: 'row', width: '100%' },
  messageRowUser: { justifyContent: 'flex-end', alignItems: 'flex-end' },
  messageRowAdmin: { justifyContent: 'flex-start', alignItems: 'flex-start' },
  messageAvatarSlot: { flexShrink: 0 },
  bubble: { flexShrink: 1 },
  bubbleUser: {},
  bubbleAdmin: { borderWidth: 1 },
  bubbleTextUser: { fontFamily: 'Parkinsans_400Regular', color: '#ffffff' },
  bubbleTextAdmin: { fontFamily: 'Parkinsans_400Regular', color: '#2c2c2c' },
  bubbleTimeUser: {
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.65)',
  },
  bubbleTimeAdmin: { fontFamily: 'Inter_400Regular', color: P.muted },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: P.cardBorder,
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
