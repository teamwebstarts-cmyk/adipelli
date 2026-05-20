import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import {
  ReportIssueFlagIcon,
  SupportChatAdminIcon,
  SupportChatHeaderIcon,
} from '../../components/ReportIssue/reportIssueAssets';
import {
  REPORT_ISSUE_FIGMA_W,
  REPORT_ISSUE_P as P,
  REPORT_ISSUE_STATUS as STATUS_CONFIG,
  formatIssueDate,
  isOwnIssueComment,
  reportIssueCardShadow,
  reportIssueU as u,
} from '../../components/ReportIssue/reportIssueShared';
import { useFeedback } from '../../components/FeedbackSystem';
import { useAuth } from '../../hooks/useAuth';
import { issueService } from '../../services';
import type { IIssue, IssueStatus } from '@adipeli/shared-types/src/issue';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import { SupportChatContentSkeleton } from '../../components/SkeletonLoader';
import { useInitialSkeleton } from '../../hooks/useInitialSkeleton';
import HeaderBottomAccentStrip from '../Inventory/HeaderBottomAccentStrip';
import {
  HEADER_BACK_MARGIN_LEFT_PT,
  HEADER_BAND_SCALE,
  FIGMA_RECEIPT_SCAN_HEADER_BAND_PT,
  FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT,
} from '../constants/screenHeader';

export type SupportChatRouteParams = {
  issueId: string;
  entityType: string;
  entityId: string;
  entityTitle?: string;
};

type SupportChatRoute = RouteProp<{ SupportChat: SupportChatRouteParams }, 'SupportChat'>;

const HEADER_ASSETS = {
  headerBg: require('../../assets/images/cart/header-bg.png'),
  backChevron: require('../../assets/images/cart/back-chevron-figma.png'),
};

const FIGMA_ISSUE_CARD_H = 92;
const INPUT_BAR_MIN_H = 44;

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
  const insetX = u(22, sx);

  const [issue, setIssue] = useState<IIssue | null>(null);
  const [loading, setLoading] = useState(true);
  const showChatSkeleton = useInitialSkeleton(loading, Boolean(issue));
  const [commentText, setCommentText] = useState('');
  const [addingComment, setAddingComment] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const headerImgH = u(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const backIconH = u(15, sx);

  const inputBarPadV = u(12, sx);
  const inputBarH = inputBarPadV * 2 + u(INPUT_BAR_MIN_H, sx);
  const keyboardLift =
    keyboardHeight > 0 ? Math.max(0, keyboardHeight - insets.bottom) : 0;
  const inputBarBottom = keyboardLift > 0 ? keyboardLift : Math.max(insets.bottom, u(12, sx));
  const messagesBottomPad = inputBarH + inputBarBottom + u(8, sx);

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
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={[styles.stickyHeaderWrap, { width: screenW }]} pointerEvents="box-none">
        <View style={[styles.headerBlock, { height: headerBlockH, width: screenW }]}>
          <Image
            source={HEADER_ASSETS.headerBg}
            style={{ position: 'absolute', top: 0, left: 0, width: screenW, height: headerBlockH }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          <View
            style={[
              styles.headerOverlay,
              { paddingTop: insets.top, paddingBottom: headerOverlayBottomPad },
            ]}
            pointerEvents="box-none"
          >
            <View style={[styles.headerInner, { paddingHorizontal: insetX }]}>
              <View style={[styles.headerTopRow, { marginTop: u(8, sx), marginBottom: u(6, sx) }]}>
                <Pressable
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  onPress={() => navigation.goBack()}
                  style={[styles.backHit, { marginLeft: u(HEADER_BACK_MARGIN_LEFT_PT, sx) }]}
                >
                  <Image
                    source={HEADER_ASSETS.backChevron}
                    style={{ height: backIconH, aspectRatio: 23 / 18 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </Pressable>
              </View>
              <Text
                style={[styles.headerTitle, { fontSize: u(24, sx), lineHeight: u(33, sx), marginTop: u(6, sx) }]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Support Chat
              </Text>
              <View style={[styles.headerSupportRow, { marginTop: u(6, sx) }]}>
                <SupportChatHeaderIcon width={u(40, sx)} height={u(40, sx)} />
                <View style={[styles.headerSupportTextCol, { marginLeft: u(10, sx) }]}>
                  <Text style={[styles.headerSubtitle, { fontSize: u(16, sx), lineHeight: u(22, sx) }]}>
                    Adipelli Support
                  </Text>
                  <Text style={[styles.headerOnline, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}>Online</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      {!issue ? (
        showChatSkeleton ? (
          <SupportChatContentSkeleton sx={sx} insetX={insetX} />
        ) : null
      ) : (
        <View style={styles.body}>
          <View style={[styles.issueCard, { minHeight: u(FIGMA_ISSUE_CARD_H, sx) }]}>
            <View style={[styles.issueCardInner, { paddingHorizontal: insetX, paddingTop: u(22, sx), paddingBottom: u(14, sx) }]}>
              <View style={styles.issueCardMainRow}>
                <ReportIssueFlagIcon width={u(14, sx)} height={u(18, sx)} />
                <View style={[styles.issueCardTextCol, { marginLeft: u(8, sx), flex: 1 }]}>
                  <Text
                    style={[styles.issueCardKicker, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    Your Reported Issues
                  </Text>
                  <Text
                    style={[styles.issueCardTitle, { fontSize: u(16, sx), lineHeight: u(22, sx), marginTop: u(4, sx) }]}
                    numberOfLines={2}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    {issueCardTitle}
                  </Text>
                </View>
                <View style={[styles.issueCardStatusRow, { marginLeft: u(8, sx) }]}>
                  <Ionicons
                    name="time-outline"
                    size={Math.round(u(14, sx))}
                    color={cfg.color}
                  />
                  <Text
                    style={[
                      styles.issueCardStatusText,
                      { color: cfg.color, fontSize: u(12, sx), marginLeft: u(4, sx) },
                    ]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    {cfg.label}
                  </Text>
                </View>
              </View>
            </View>
            <View style={[styles.issueCardDivider, { marginHorizontal: insetX }]} />
          </View>

          <ScrollView
            ref={scrollRef}
            style={[styles.messagesList, { backgroundColor: P.chatWell }]}
            contentContainerStyle={{
              paddingHorizontal: insetX,
              paddingTop: u(12, sx),
              paddingBottom: messagesBottomPad,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            <View style={styles.systemMsg}>
              <Text style={[styles.systemMsgText, { fontSize: u(12, sx) }]}>
                Issue reported · {formatIssueDate(issue.createdAt)}
              </Text>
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
                  <Text style={[styles.bubbleTextUser, { fontSize: u(14, sx), lineHeight: u(20, sx) }]}>
                    {issue.description}
                  </Text>
                  <Text style={[styles.bubbleTimeUser, { fontSize: u(11, sx), marginTop: u(4, sx) }]}>
                    {formatIssueDate(issue.createdAt)}
                  </Text>
                </View>
              </View>
            </View>

            {issue.comments?.map((c) => {
              const commentUid = (c.userId?._id ?? c.userId)?.toString();
              const isOwn = isOwnIssueComment(commentUid, issueUid, c.role, currentUserId);
              return (
                <View key={c._id} style={[styles.messageRow, isOwn ? styles.messageRowUser : styles.messageRowAdmin]}>
                  {!isOwn ? (
                    <View style={{ marginRight: u(8, sx), marginBottom: u(4, sx) }}>
                      <SupportChatAdminIcon width={u(36, sx)} height={u(36, sx)} />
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
                      isOwn ? {} : reportIssueCardShadow(),
                    ]}
                  >
                    {!isOwn ? (
                      <Text style={[styles.bubbleSenderLabel, { fontSize: u(11, sx), marginBottom: u(4, sx) }]}>
                        Support
                      </Text>
                    ) : null}
                    {isOwn ? <FigmaPrimaryButtonFill /> : null}
                    <View style={isOwn ? styles.bubbleInner : undefined}>
                      <Text
                        style={[
                          isOwn ? styles.bubbleTextUser : styles.bubbleTextAdmin,
                          { fontSize: u(14, sx), lineHeight: u(20, sx) },
                        ]}
                      >
                        {c.text}
                      </Text>
                      <Text
                        style={[
                          isOwn ? styles.bubbleTimeUser : styles.bubbleTimeAdmin,
                          { fontSize: u(11, sx), marginTop: u(4, sx) },
                        ]}
                      >
                        {formatIssueDate(c.createdAt)}
                      </Text>
                    </View>
                  </View>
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
                paddingBottom: inputBarBottom,
              },
            ]}
          >
            <TextInput
              style={[
                styles.messageInput,
                {
                  flex: 1,
                  minHeight: u(INPUT_BAR_MIN_H, sx),
                  maxHeight: u(100, sx),
                  borderRadius: u(10, sx),
                  paddingHorizontal: u(12, sx),
                  paddingVertical: u(10, sx),
                  fontSize: u(14, sx),
                },
              ]}
              placeholder="Type a message..."
              placeholderTextColor={P.placeholder}
              value={commentText}
              onChangeText={setCommentText}
              multiline
              maxLength={1000}
              editable={!addingComment}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send message"
              disabled={!canSend}
              onPress={handleSend}
              style={[
                styles.sendBtnOuter,
                {
                  width: u(44, sx),
                  height: u(44, sx),
                  borderRadius: u(10, sx),
                  marginLeft: u(10, sx),
                },
              ]}
            >
              {addingComment ? (
                <ActivityIndicator size="small" color={P.green} />
              ) : (
                <View style={styles.sendBtnInner}>
                  {canSend ? <FigmaPrimaryButtonFill /> : <View style={styles.sendBtnDisabledBg} />}
                  <Ionicons
                    name="send"
                    size={u(18, sx)}
                    color={canSend ? '#ffffff' : P.muted}
                    style={styles.sendIcon}
                  />
                </View>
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
  headerSupportRow: { flexDirection: 'row', alignItems: 'center' },
  headerSupportTextCol: { flex: 1 },
  headerSubtitle: { fontFamily: 'Inter_400Regular', color: '#ffffff' },
  headerOnline: { fontFamily: 'Inter_400Regular', color: P.headerOnline },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  issueCard: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 0,
  },
  issueCardInner: {},
  issueCardMainRow: { flexDirection: 'row', alignItems: 'flex-start' },
  issueCardTextCol: { minWidth: 0 },
  issueCardKicker: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.muted,
    textTransform: 'uppercase',
  },
  issueCardTitle: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.title,
    textTransform: 'capitalize',
  },
  issueCardStatusRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 2 },
  issueCardStatusText: {
    fontFamily: 'Parkinsans_500Medium',
    textTransform: 'capitalize',
  },
  issueCardDivider: {
    height: 1,
    backgroundColor: P.cardBorder,
  },
  messagesList: { flex: 1 },
  systemMsg: { alignItems: 'center', marginBottom: 14 },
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
  messageRow: { flexDirection: 'row', marginBottom: 10, alignItems: 'flex-end' },
  messageRowUser: { justifyContent: 'flex-end' },
  messageRowAdmin: { justifyContent: 'flex-start' },
  bubble: { overflow: 'hidden', position: 'relative' },
  bubbleUser: { borderBottomRightRadius: 4 },
  bubbleAdmin: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
    borderBottomLeftRadius: 4,
  },
  bubbleInner: { zIndex: 1 },
  bubbleSenderLabel: { fontFamily: 'Parkinsans_500Medium', color: P.green, textTransform: 'capitalize' },
  bubbleTextUser: { fontFamily: 'Parkinsans_400Regular', color: '#ffffff', zIndex: 1 },
  bubbleTextAdmin: { fontFamily: 'Parkinsans_400Regular', color: P.title },
  bubbleTimeUser: {
    fontFamily: 'Parkinsans_400Regular',
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'right',
    zIndex: 1,
  },
  bubbleTimeAdmin: { fontFamily: 'Parkinsans_400Regular', color: P.muted },
  inputBarDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: P.cardBorder,
    zIndex: 20,
    elevation: 20,
  },
  messageInput: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.title,
    borderColor: P.inputBorder,
    borderWidth: 1,
    backgroundColor: '#ffffff',
  },
  sendBtnOuter: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  sendBtnInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabledBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#f3f3f3',
    borderWidth: 1,
    borderColor: P.cardBorder,
  },
  sendIcon: { zIndex: 2 },
});
