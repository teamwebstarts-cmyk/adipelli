import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  KeyboardAvoidingView,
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
  REPORT_ISSUE_ASSETS,
  ReportIssueFlagIcon,
  SupportChatIcon,
} from '../../components/ReportIssue/reportIssueAssets';
import {
  REPORT_ISSUE_FIGMA_W,
  REPORT_ISSUE_P as P,
  REPORT_ISSUE_STATUS as STATUS_CONFIG,
  formatIssueDate,
  isOwnIssueComment,
  reportIssueCardShadow,
  reportIssueStyles as sharedStyles,
  reportIssueU as u,
} from '../../components/ReportIssue/reportIssueShared';
import { useFeedback } from '../../components/FeedbackSystem';
import { issueService } from '../../services';
import type { IIssue, IssueStatus } from '@adipeli/shared-types/src/issue';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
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

export default function SupportChatScreen() {
  const navigation = useNavigation();
  const route = useRoute<SupportChatRoute>();
  const { issueId, entityTitle } = route.params;
  const feedback = useFeedback();
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / REPORT_ISSUE_FIGMA_W;
  const insetX = u(22.03, sx);

  const [issue, setIssue] = useState<IIssue | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [addingComment, setAddingComment] = useState(false);

  const headerImgH = u(FIGMA_RECEIPT_SCAN_HEADER_BAND_PT * HEADER_BAND_SCALE, sx);
  const headerBlockH = insets.top + headerImgH;
  const headerOverlayBottomPad = u(FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT, sx);
  const backIconH = u(15, sx);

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

  const handleSend = async () => {
    const text = commentText.trim();
    if (!text || !issue?._id) return;
    setAddingComment(true);
    try {
      const updated = await issueService.addComment(issue._id, text);
      setIssue(updated);
      setCommentText('');
    } catch (err: unknown) {
      feedback.error(getUserFriendlyErrorMessage(err));
    } finally {
      setAddingComment(false);
    }
  };

  const issueUid = issue
    ? ((issue.userId as { _id?: string })?._id ?? issue.userId)?.toString()
    : undefined;
  const cfg = issue ? STATUS_CONFIG[issue.status as IssueStatus] : STATUS_CONFIG.open;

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
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: u(4, sx) }}>
                <Text style={[styles.headerSubtitle, { fontSize: u(16, sx), lineHeight: u(25, sx) }]}>
                  Adipelli Support{' '}
                </Text>
                <Text style={[styles.headerOnline, { fontSize: u(16, sx), lineHeight: u(25, sx) }]}>• Online</Text>
              </View>
            </View>
          </View>
        </View>
        <HeaderBottomAccentStrip width={screenW} sx={sx} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {loading || !issue ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={P.green} />
          </View>
        ) : (
          <>
            <View style={{ paddingHorizontal: insetX, paddingTop: u(14, sx), paddingBottom: u(10, sx) }}>
              <View style={[styles.issueBanner, { borderRadius: u(10, sx), borderWidth: 1 }]}>
                <View style={[styles.issueBannerAccent, { width: u(4, sx), borderRadius: u(4, sx) }]} />
                <View style={{ flex: 1, paddingVertical: u(12, sx), paddingRight: u(12, sx) }}>
                  <View style={styles.issueBannerHeaderRow}>
                    <ReportIssueFlagIcon width={u(14, sx)} height={u(18, sx)} />
                    <Text style={[styles.issueBannerLabel, { fontSize: u(12, sx), marginLeft: u(6, sx) }]}>
                      Reported Issue
                    </Text>
                    <View
                      style={[
                        sharedStyles.statusPill,
                        {
                          backgroundColor: cfg.bg,
                          marginLeft: 'auto',
                          paddingHorizontal: u(8, sx),
                          paddingVertical: u(3, sx),
                        },
                      ]}
                    >
                      <View style={[sharedStyles.statusDot, { backgroundColor: cfg.strip, width: u(6, sx), height: u(6, sx) }]} />
                      <Text style={[sharedStyles.statusPillText, { color: cfg.color, fontSize: u(11, sx) }]}>
                        {cfg.label}
                      </Text>
                    </View>
                  </View>
                  {entityTitle ? (
                    <Text style={[styles.issueBannerProduct, { fontSize: u(12, sx), marginTop: u(4, sx) }]} numberOfLines={1}>
                      {entityTitle}
                    </Text>
                  ) : null}
                  <Text
                    style={[styles.issueBannerText, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(6, sx) }]}
                    numberOfLines={3}
                  >
                    {issue.description}
                  </Text>
                </View>
              </View>
            </View>

            <ScrollView
              style={[styles.messagesList, { backgroundColor: P.chatWell }]}
              contentContainerStyle={{
                paddingHorizontal: insetX,
                paddingTop: u(8, sx),
                paddingBottom: u(12, sx),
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
                const isOwn = isOwnIssueComment(commentUid, issueUid, c.role);
                return (
                  <View key={c._id} style={[styles.messageRow, isOwn ? styles.messageRowUser : styles.messageRowAdmin]}>
                    {!isOwn ? (
                      <View
                        style={[
                          styles.adminAvatarSmall,
                          {
                            width: u(32, sx),
                            height: u(32, sx),
                            borderRadius: u(10, sx),
                            marginRight: u(8, sx),
                          },
                        ]}
                      >
                        <SupportChatIcon width={u(18, sx)} height={u(18, sx)} />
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
                styles.inputBar,
                {
                  paddingHorizontal: insetX,
                  paddingTop: u(12, sx),
                  paddingBottom: Math.max(insets.bottom, u(12, sx)),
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
                disabled={!commentText.trim() || addingComment}
                onPress={handleSend}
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
          </>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#ffffff' },
  flex: { flex: 1 },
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
  headerSubtitle: { fontFamily: 'Inter_400Regular', color: '#ffffff' },
  headerOnline: { fontFamily: 'Inter_400Regular', color: P.headerOnline },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  issueBanner: {
    flexDirection: 'row',
    backgroundColor: P.bannerBg,
    borderColor: P.bannerBorder,
    overflow: 'hidden',
  },
  issueBannerAccent: {
    backgroundColor: P.green,
    marginVertical: 10,
    marginLeft: 10,
    marginRight: 8,
  },
  issueBannerHeaderRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 4 },
  issueBannerLabel: { fontFamily: 'Parkinsans_500Medium', color: P.green, textTransform: 'capitalize' },
  issueBannerProduct: { fontFamily: 'Parkinsans_500Medium', color: P.muted, paddingLeft: 4 },
  issueBannerText: { fontFamily: 'Parkinsans_400Regular', color: P.body },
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
  adminAvatarSmall: {
    backgroundColor: P.iconBadgeBg,
    borderWidth: 1,
    borderColor: P.iconBadgeBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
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
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: P.cardBorder,
  },
  messageInput: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.title,
    borderColor: P.inputBorder,
    borderWidth: 1,
    backgroundColor: '#ffffff',
  },
  sendBtnOuter: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
