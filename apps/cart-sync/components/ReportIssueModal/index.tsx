import React, { useState, useEffect, useCallback, useRef } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { issueService } from '../../services';
import type { IIssue } from '@adipeli/shared-types/src/issue';
import { useFeedback } from '../FeedbackSystem';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import { FigmaPrimaryButtonFill } from '../FigmaPrimaryButtonFill';
import {
  ReportIssueEmptyIcon,
} from '../ReportIssue/reportIssueAssets';
import {
  REPORT_ISSUE_FIGMA_W,
  REPORT_ISSUE_P as P,
  REPORT_ISSUE_STATUS as STATUS_CONFIG,
  formatIssueDate,
  formatIssueMessageCount,
  reportIssueCardShadow,
  reportIssueU as u,
} from '../ReportIssue/reportIssueShared';
import { ProductDetailShadowCard } from '../../screens/Inventory/ProductDetailShadowCard';
import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
  useStableModalLayout,
} from '../../screens/constants/modalSheetLayout';
import { useModalKeyboardInset } from '../../hooks/useModalKeyboardInset';

/** Figma 101:15208 — empty · 338:1620 — with issues · 338:1896/1927/1991 — card states. Chat: 338:2289 (`SupportChat`), 420:974 (admin/web). */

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
  const { width: screenW, height: screenH } = useStableModalLayout(visible);
  const insets = useSafeAreaInsets();
  const { keyboardHeight, keyboardBottomOffset } = useModalKeyboardInset(
    visible && Platform.OS === 'ios',
  );
  const sx = screenW / REPORT_ISSUE_FIGMA_W;
  const scrollRef = useRef<ScrollView>(null);
  const formScrollY = useRef(0);

  const sheetW = Math.min(u(MODAL_SHEET_MAX_WIDTH_PT, sx), screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2);
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;

  const [issues, setIssues] = useState<IIssue[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newDescription, setNewDescription] = useState('');

  const hasIssues = issues.length > 0;
  const isEmptyList = !loading && !hasIssues;
  const sheetKeyboardLift = Platform.OS === 'ios' ? keyboardBottomOffset : 0;
  const sheetMaxH = isEmptyList
    ? Math.min(screenH * 0.82, Math.max(u(520, sx), screenH * 0.64))
    : Math.min(screenH * 0.9, Math.max(u(620, sx), screenH * 0.74));
  const effectiveSheetMaxH =
    keyboardHeight > 0 && Platform.OS === 'ios'
      ? Math.min(sheetMaxH, screenH - keyboardHeight - u(24, sx))
      : sheetMaxH;
  const scrollBottomPad =
    Math.max(insets.bottom, u(12, sx)) + u(8, sx) + (keyboardHeight > 0 ? u(12, sx) : 0);

  const scrollToForm = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, formScrollY.current - u(16, sx)),
        animated: Platform.OS === 'ios',
      });
    });
  }, [sx]);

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

  useEffect(() => {
    if (Platform.OS === 'ios' && keyboardHeight > 0) {
      scrollToForm();
    }
  }, [keyboardHeight, scrollToForm]);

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
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Dismiss" />
        <View style={styles.sheetAvoid} pointerEvents="box-none">
          <View style={[styles.sheetOuter, { marginBottom: sheetKeyboardLift }]} pointerEvents="box-none">
            <LinearGradient
              colors={[P.sheetBgBottom, P.sheetBgTop]}
              locations={[0, 0.87]}
              style={[
                styles.sheet,
                {
                  width: sheetW,
                  maxHeight: effectiveSheetMaxH,
                  borderTopLeftRadius: u(20, sx),
                  borderTopRightRadius: u(20, sx),
                },
              ]}
            >
              <ScrollView
                ref={scrollRef}
                style={styles.sheetScroll}
                contentContainerStyle={{
                  paddingHorizontal: insetX,
                  paddingBottom: scrollBottomPad,
                  flexGrow: 1,
                }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
                nestedScrollEnabled={Platform.OS === 'android'}
                bounces={false}
              >
                <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
                  <View style={[styles.handleBar, { width: u(60, sx), height: u(5, sx), borderRadius: u(100, sx) }]} />
                </View>

                <View style={{ paddingTop: u(8, sx), alignItems: 'center' }}>
                  <Text
                    style={[styles.sheetTitle, { fontSize: u(22, sx), lineHeight: u(33, sx) }]}
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    Report An Issue
                  </Text>
                  <Text
                    style={[styles.sheetSubtitle, { fontSize: u(15, sx), lineHeight: u(20, sx), marginTop: u(6, sx) }]}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                  >
                    {entityTitle ?? 'Tell us what went wrong with this product'}
                  </Text>
                </View>

                <View
                  onLayout={(e) => {
                    formScrollY.current = e.nativeEvent.layout.y;
                  }}
                >
                  <ProductDetailShadowCard
                    shadow="block"
                    sx={sx}
                    style={{ width: contentW, marginTop: u(16, sx) }}
                    surfaceStyle={{ padding: u(16, sx) }}
                  >
                    <Text style={[styles.cardTitle, { fontSize: u(16, sx), lineHeight: u(24, sx) }]}>
                      Describe The Issue
                    </Text>
                    <Text style={[styles.cardHint, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(6, sx) }]}>
                      Our support team will respond as soon as possible
                    </Text>
                    <Text style={[styles.fieldLabel, { fontSize: u(14, sx), lineHeight: u(20, sx), marginTop: u(14, sx) }]}>
                      Description
                    </Text>
                    <TextInput
                      style={[
                        styles.descInput,
                        {
                          marginTop: u(8, sx),
                          minHeight: u(100, sx),
                          borderRadius: u(10, sx),
                          padding: u(12, sx),
                          fontSize: u(14, sx),
                          lineHeight: u(20, sx),
                        },
                      ]}
                      placeholder="What's wrong? Be as specific as possible..."
                      placeholderTextColor={P.placeholder}
                      value={newDescription}
                      onChangeText={setNewDescription}
                      onFocus={Platform.OS === 'ios' ? scrollToForm : undefined}
                      multiline
                      numberOfLines={4}
                      maxLength={500}
                      editable={!submitting}
                      textAlignVertical="top"
                    />
                    <Text style={[styles.charCount, { fontSize: u(12, sx), marginTop: u(8, sx) }]}>
                      {newDescription.length}/500
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Submit issue"
                      disabled={submitting || !newDescription.trim()}
                      onPress={handleCreateIssue}
                      style={[
                        styles.submitBtn,
                        {
                          alignSelf: 'flex-end',
                          minWidth: u(170, sx),
                          height: u(55, sx),
                          borderRadius: u(10, sx),
                          marginTop: u(12, sx),
                          paddingHorizontal: u(20, sx),
                          opacity: submitting || !newDescription.trim() ? 0.55 : 1,
                        },
                      ]}
                    >
                      <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                      {submitting ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Text style={[styles.submitBtnText, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>
                          SUBMIT ISSUE
                        </Text>
                      )}
                    </Pressable>
                  </ProductDetailShadowCard>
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
                          { width: contentW, borderRadius: u(10, sx), marginBottom: u(10, sx), padding: u(14, sx) },
                          reportIssueCardShadow(),
                        ]}
                      >
                        <View style={styles.issueStatusRow}>
                          <Ionicons
                            name="time-outline"
                            size={Math.round(u(14, sx))}
                            color={cfg.color}
                          />
                          <Text style={[styles.issueStatusText, { color: cfg.color, fontSize: u(13, sx), marginLeft: u(6, sx) }]}>
                            {cfg.label}
                          </Text>
                        </View>
                        <Text
                          style={[styles.issueTitle, { fontSize: u(15, sx), lineHeight: u(22, sx), marginTop: u(10, sx) }]}
                          numberOfLines={2}
                        >
                          {issue.description}
                        </Text>
                        <View style={[styles.issueCardFooter, { marginTop: u(12, sx) }]}>
                          <View style={styles.messageLinkRow}>
                            <Text style={[styles.messageLinkText, { fontSize: u(14, sx) }]}>
                              {formatIssueMessageCount(issue.comments)}
                            </Text>
                            <Image
                              source={require('../../assets/images/cart/back-chevron-figma.png')}
                              style={{
                                width: u(10, sx),
                                height: u(8, sx),
                                marginLeft: u(6, sx),
                                transform: [{ rotate: '180deg' }],
                                tintColor: P.linkGreen,
                              }}
                              resizeMode="contain"
                            />
                          </View>
                          <Text style={[styles.issueDate, { fontSize: u(12, sx) }]}>{formatIssueDate(issue.createdAt)}</Text>
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </ScrollView>
            </LinearGradient>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: P.overlay },
  sheetAvoid: { width: '100%', justifyContent: 'flex-end' },
  sheetOuter: { alignItems: 'center', zIndex: 1, elevation: 10 },
  sheet: { overflow: 'hidden' },
  sheetScroll: { flexGrow: 0 },
  handleWrap: { alignItems: 'center' },
  handleBar: { backgroundColor: P.handle },
  sheetTitle: {
    fontFamily: 'Parkinsans_700Bold',
    color: P.title,
    textAlign: 'center',
  },
  sheetSubtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.subtitle,
    textAlign: 'center',
  },
  cardTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.title,
  },
  cardHint: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.subtitle,
  },
  fieldLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.title,
  },
  descInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.inputBorder,
    fontFamily: 'Parkinsans_400Regular',
    color: P.title,
  },
  charCount: { fontFamily: 'Parkinsans_400Regular', color: P.muted },
  submitBtn: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  submitBtnText: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  sectionKicker: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: P.title,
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
  },
  emptySubtitle: {
    fontFamily: 'Parkinsans_400Regular',
    color: P.subtitle,
    textAlign: 'center',
  },
  issueCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: P.cardBorder,
  },
  issueStatusRow: { flexDirection: 'row', alignItems: 'center' },
  issueStatusText: { fontFamily: 'Parkinsans_500Medium' },
  issueTitle: { fontFamily: 'Parkinsans_600SemiBold', color: P.title },
  issueCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  messageLinkRow: { flexDirection: 'row', alignItems: 'center' },
  messageLinkText: {
    fontFamily: 'Parkinsans_500Medium',
    color: P.body,
  },
  issueDate: { fontFamily: 'Parkinsans_400Regular', color: P.muted },
});
