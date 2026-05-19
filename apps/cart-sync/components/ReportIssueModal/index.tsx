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
  LayoutAnimation,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { issueService } from '../../services';
import type { IIssue } from '@adipeli/shared-types/src/issue';
import { useFeedback } from '../FeedbackSystem';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import {
  REPORT_ISSUE_ASSETS,
  ReportIssueEmptyIcon,
  ReportIssueFlagIcon,
  SupportChatIcon,
} from '../ReportIssue/reportIssueAssets';
import {
  REPORT_ISSUE_FIGMA_W,
  REPORT_ISSUE_P as P,
  REPORT_ISSUE_STATUS as STATUS_CONFIG,
  formatIssueDate,
  reportIssueCardShadow,
  reportIssueStyles as sharedStyles,
  reportIssueU as u,
} from '../ReportIssue/reportIssueShared';
import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../../screens/constants/modalSheetLayout';

/** Figma 101:15208 — empty · 338:1620 — with issues. Chat is screen 338:2289 (`SupportChat`). */

export interface ReportIssueModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenChat: (issue: IIssue) => void;
  entityType: string;
  entityId: string;
  entityTitle?: string;
}

export function ReportIssueModal({
  visible,
  onClose,
  onOpenChat,
  entityType,
  entityId,
  entityTitle,
}: ReportIssueModalProps) {
  const feedback = useFeedback();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / REPORT_ISSUE_FIGMA_W;

  const sheetW = Math.min(u(MODAL_SHEET_MAX_WIDTH_PT, sx), screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2);
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;

  const [issues, setIssues] = useState<IIssue[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newDescription, setNewDescription] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const hasIssues = issues.length > 0;
  const isEmptyList = !loading && !hasIssues;
  const sheetH = isEmptyList
    ? Math.min(screenH * 0.82, Math.max(u(520, sx), screenH * 0.64))
    : Math.min(screenH * 0.9, Math.max(u(620, sx), screenH * 0.74));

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
      setNewDescription('');
    }
  }, [visible, fetchIssues]);

  const openChat = (issue: IIssue) => {
    onClose();
    onOpenChat(issue);
  };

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
      feedback.success('Issue reported successfully');
      openChat(created);
    } catch (err: unknown) {
      feedback.error(getUserFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.modalRoot, keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null]}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Dismiss" />
        <View style={styles.sheetOuter} pointerEvents="box-none">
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
                paddingBottom: insets.bottom,
              },
            ]}
          >
            <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
              <View style={[styles.handleBar, { width: u(60, sx), height: u(5, sx), borderRadius: u(100, sx) }]} />
            </View>

            <View style={{ paddingHorizontal: insetX, paddingTop: u(8, sx) }}>
              <Text
                style={[styles.sheetTitle, { fontSize: u(22, sx), lineHeight: u(33, sx) }]}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                Report An Issue
              </Text>
              <Text
                style={[styles.sheetSubtitle, { fontSize: u(15, sx), lineHeight: u(20, sx), marginTop: u(6, sx) }]}
                numberOfLines={2}
                {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
              >
                {entityTitle ?? 'Tell us what went wrong with this product'}
              </Text>
            </View>

            <ScrollView
              style={{ flex: 1, alignSelf: 'stretch' }}
              contentContainerStyle={{
                paddingHorizontal: insetX,
                paddingTop: u(16, sx),
                paddingBottom: u(20, sx),
              }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={[styles.formCard, { width: contentW, borderRadius: u(10, sx), padding: u(16, sx) }, reportIssueCardShadow()]}>
                <View style={styles.cardTitleRow}>
                  <View style={[styles.cardTitleIconWell, { width: u(32, sx), height: u(32, sx), borderRadius: u(8, sx) }]}>
                    <ReportIssueFlagIcon width={u(16, sx)} height={u(21, sx)} />
                  </View>
                  <Text style={[styles.cardTitle, { fontSize: u(16, sx), lineHeight: u(28, sx), marginLeft: u(10, sx) }]}>
                    Describe The Issue
                  </Text>
                </View>
                <Text style={[styles.cardHint, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(8, sx) }]}>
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
                  onChangeText={setNewDescription}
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
                  onPress={handleCreateIssue}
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
                  <Image source={REPORT_ISSUE_ASSETS.ctaBg} style={StyleSheet.absoluteFillObject} resizeMode="stretch" />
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
                <View
                  style={[styles.emptyCard, { width: contentW, borderRadius: u(10, sx), paddingVertical: u(32, sx) }, reportIssueCardShadow()]}
                >
                  <View style={[styles.emptyIconWell, { width: u(72, sx), height: u(72, sx) }]}>
                    <ReportIssueEmptyIcon width={u(56, sx)} height={u(56, sx)} />
                  </View>
                  <Text style={[styles.emptyTitle, { fontSize: u(16, sx), marginTop: u(12, sx) }]}>All Clear!</Text>
                  <Text
                    style={[
                      styles.emptySubtitle,
                      { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(6, sx), paddingHorizontal: u(16, sx) },
                    ]}
                  >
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
                      onPress={() => openChat(issue)}
                      style={[
                        styles.issueCard,
                        { width: contentW, borderRadius: u(10, sx), marginBottom: u(10, sx) },
                        reportIssueCardShadow(),
                      ]}
                    >
                      <View style={[styles.issueStrip, { backgroundColor: cfg.strip, width: u(4, sx) }]} />
                      <View style={{ flex: 1, padding: u(14, sx) }}>
                        <View style={styles.issueCardTop}>
                          <View
                            style={[
                              sharedStyles.statusPill,
                              { backgroundColor: cfg.bg, paddingHorizontal: u(10, sx), paddingVertical: u(4, sx) },
                            ]}
                          >
                            <View style={[sharedStyles.statusDot, { backgroundColor: cfg.strip }]} />
                            <Text style={[sharedStyles.statusPillText, { color: cfg.color, fontSize: u(12, sx) }]}>
                              {cfg.label}
                            </Text>
                          </View>
                          <Text style={[styles.issueDate, { fontSize: u(12, sx) }]}>{formatIssueDate(issue.createdAt)}</Text>
                        </View>
                        <Text
                          style={[styles.issuePreview, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(8, sx) }]}
                          numberOfLines={2}
                        >
                          {issue.description}
                        </Text>
                        <View style={[styles.issueCardFooter, { marginTop: u(10, sx) }]}>
                          <View style={styles.viewChatRow}>
                            <SupportChatIcon width={u(18, sx)} height={u(18, sx)} />
                            <Text style={[styles.viewChatText, { fontSize: u(13, sx), marginLeft: u(8, sx) }]}>
                              View Chat
                              {(issue.comments?.length ?? 0) > 0 ? ` · ${issue.comments!.length}` : ''}
                            </Text>
                          </View>
                          <Image
                            source={require('../../assets/images/cart/back-chevron-figma.png')}
                            style={{
                              width: u(10, sx),
                              height: u(8, sx),
                              transform: [{ rotate: '180deg' }],
                              tintColor: P.linkGreen,
                            }}
                            resizeMode="contain"
                          />
                        </View>
                      </View>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: P.overlay },
  sheetOuter: { alignItems: 'center' },
  sheet: { overflow: 'hidden' },
  handleWrap: { alignItems: 'center' },
  handleBar: { backgroundColor: P.handle },
  sheetTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: P.title,
    textTransform: 'capitalize',
  },
  sheetSubtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.subtitle,
    textTransform: 'capitalize',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center' },
  cardTitleIconWell: {
    backgroundColor: P.iconBadgeBg,
    borderWidth: 1,
    borderColor: P.iconBadgeBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.title,
    flex: 1,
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
  inputFooter: { flexDirection: 'row', justifyContent: 'flex-end' },
  charCount: { fontFamily: 'Parkinsans_400Regular', color: P.muted },
  submitBtn: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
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
  centered: { alignItems: 'center', paddingVertical: 24 },
  loadingText: { fontFamily: 'Parkinsans_400Regular', color: P.muted },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
    alignItems: 'center',
  },
  emptyIconWell: { alignItems: 'center', justifyContent: 'center' },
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
  issueStrip: { alignSelf: 'stretch' },
  issueCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  issueDate: { fontFamily: 'Parkinsans_400Regular', color: P.muted },
  issuePreview: { fontFamily: 'Parkinsans_400Regular', color: P.body },
  issueCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  viewChatRow: { flexDirection: 'row', alignItems: 'center' },
  viewChatText: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.linkGreen,
  },
});
