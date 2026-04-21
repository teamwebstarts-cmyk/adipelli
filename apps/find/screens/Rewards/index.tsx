import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  RefreshControl,
  Modal,
  Pressable,
  Platform,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Sparkles,
  Info,
  Camera,
  Receipt,
  Lock,
  ChevronRight,
  Gift,
  Medal,
  Clock,
  CheckCircle2,
  ChevronUp,
  Store,
  X,
  ListChecks,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UserRole } from '@adipeli/shared-types/src/user';
import type { TaskLevel } from '@adipeli/shared-types/src/task';
import { TASK_LEVELS, normalizeTaskReward } from '@adipeli/shared-types/src/task';
import Svg, { Circle } from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { styles } from './styles';
import { Header } from '../../components/Header';
import { session, taskCustomerService, type RewardsWallet } from '../../services';
import type { TaskWithProgress } from '../../services/task';

/** Explicit height so ScrollView + flex children get a real layout (maxHeight-only sheets often collapse). */
const TASK_DETAIL_SHEET_HEIGHT = Math.round(Dimensions.get('window').height * 0.72);

const tierLabels: Record<TaskLevel, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
};

/** Accent colors for tier pills — warm metallics, readable on light backgrounds */
const tierAccent: Record<TaskLevel, { activeBg: string; activeBorder: string; chipBg: string; chipText: string }> = {
  bronze: { activeBg: '#B45309', activeBorder: '#D97706', chipBg: 'rgba(254, 243, 199, 0.95)', chipText: '#92400E' },
  silver: { activeBg: '#475569', activeBorder: '#64748B', chipBg: 'rgba(241, 245, 249, 0.95)', chipText: '#334155' },
  gold: { activeBg: '#A16207', activeBorder: '#CA8A04', chipBg: 'rgba(254, 249, 195, 0.95)', chipText: '#854D0E' },
};

const walletGradientColors: [string, string, string] = ['#064E3B', '#166534', '#22C55E'];

function formatCash(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

/** Task is finished for the current automation window (reward applied / marked fulfilled). */
function isCustomerTaskFullyDone(task: TaskWithProgress): boolean {
  const p = task.progress;
  if (!p || !p.progressTarget || p.progressTarget <= 0) return false;
  if (p.status === 'rewarded') return true;
  return p.status === 'completed' && (p.progressPercent >= 100 || p.progressValue >= p.progressTarget);
}

function taskProgressPercent(task: TaskWithProgress): number {
  if (!task.progress || task.progress.progressTarget <= 0) return 0;
  const pct = task.progress.progressPercent ?? (task.progress.progressValue / task.progress.progressTarget) * 100;
  return Math.min(100, Math.max(0, pct || 0));
}

function taskProgressText(task: TaskWithProgress): string {
  if (!task.progress || task.progress.progressTarget <= 0) return 'Not started';
  const current = Math.min(task.progress.progressValue, task.progress.progressTarget);
  return `${current}/${task.progress.progressTarget}`;
}

/** Progress ring geometry — keep in sync with `taskCompactProgressRing` / SVG in task rows */
const TASK_ROW_RING = { size: 56, cx: 28, cy: 28, r: 22, stroke: 3.5 } as const;
const TASK_ROW_RING_LEN = 2 * Math.PI * TASK_ROW_RING.r;

/** Highest tier the member has unlocked (balances roll up when a higher tier unlocks). */
function getHighestUnlockedTier(wallet: RewardsWallet | null): TaskLevel {
  if (!wallet) return 'bronze';
  if (wallet.unlockGold) return 'gold';
  if (wallet.unlockSilver) return 'silver';
  return 'bronze';
}

/** Lower tiers are finished once a higher tier is unlocked — tabs are non-interactive. */
function isTierSuperseded(t: TaskLevel, wallet: RewardsWallet | null): boolean {
  if (!wallet) return false;
  if (t === 'bronze') return !!(wallet.unlockSilver || wallet.unlockGold);
  if (t === 'silver') return !!wallet.unlockGold;
  return false;
}

function isCoffeeTask(task: TaskWithProgress): boolean {
  const hay = `${task.heading || ''} ${task.subHeading || ''} ${task.description || ''}`.toLowerCase();
  return hay.includes('coffee') || hay.includes('streak');
}

type RewardsScreenNavigation = NativeStackNavigationProp<{
  'rewards-how-it-works': undefined;
  'rewards-locked-tier': { tier: TaskLevel };
  'rewards-receipt-scan': { rewardsTier: TaskLevel };
  'digital-receipts': undefined;
}>;

const RewardsScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RewardsScreenNavigation>();
  const [wallet, setWallet] = useState<RewardsWallet | null>(null);
  const [tasks, setTasks] = useState<TaskWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithProgress | null>(null);
  const [taskDetailOpen, setTaskDetailOpen] = useState(false);
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [accessMessage, setAccessMessage] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  const loadWalletAndTasks = useCallback(async () => {
    const user = await session.getUser();
    if (!user?._id) {
      setAccessMessage('Sign in to see rewards and cash back.');
      setWallet(null);
      setTasks([]);
      return;
    }
    if (user.role !== UserRole.CUSTOMER) {
      setAccessMessage('Rewards are for customer accounts only.');
      setWallet(null);
      setTasks([]);
      return;
    }
    setAccessMessage(null);
    const [w, list] = await Promise.all([
      taskCustomerService.getWallet(),
      taskCustomerService.listAllAvailable(),
    ]);
    setWallet(w);
    setTasks(list);
  }, []);

  /** Always show the member's current tier (highest unlocked); receipt scans use this tier. */
  const activeTier = useMemo(() => getHighestUnlockedTier(wallet), [wallet]);

  const refresh = useCallback(async () => {
    const user = await session.getUser();
    if (!user?._id || user.role !== UserRole.CUSTOMER) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      await loadWalletAndTasks();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      if (msg) {
        setAccessMessage(msg);
      }
      setWallet(null);
      setTasks([]);
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadWalletAndTasks]);

  useFocusEffect(
    useCallback(() => {
      if (!hasLoadedRef.current) setLoading(true);
      void refresh();
    }, [refresh])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refresh();
  }, [refresh]);

  const cashbackForTier = wallet ? (wallet.totalCashback ?? wallet.bronze + wallet.silver + wallet.gold) : 0;

  const canUseRewards = !accessMessage;

  const openRewardsInfo = useCallback(() => {
    navigation.navigate('rewards-how-it-works');
  }, [navigation]);

  const openTaskDetail = useCallback((task: TaskWithProgress) => {
    setSelectedTask(task);
    setTaskDetailOpen(true);
  }, []);
  const closeTaskDetail = useCallback(() => setTaskDetailOpen(false), []);

  const selectedTaskDone = selectedTask ? isCustomerTaskFullyDone(selectedTask) : false;
  const selectedTaskPercent = selectedTask ? (selectedTaskDone ? 100 : taskProgressPercent(selectedTask)) : 0;

  const onTierPress = (t: TaskLevel) => {
    if (isTierSuperseded(t, wallet)) return;
    const us = wallet?.unlockSilver ?? false;
    const ug = wallet?.unlockGold ?? false;
    if (t === 'silver' && !us) {
      navigation.navigate('rewards-locked-tier', { tier: 'silver' });
      return;
    }
    if (t === 'gold' && !ug) {
      navigation.navigate('rewards-locked-tier', { tier: 'gold' });
      return;
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Rewards & Offers"
        subtitle="Cash back & tasks"
        icon={Sparkles}
        rightElement={
          <TouchableOpacity
            onPress={openRewardsInfo}
            style={[styles.backBtn, { marginRight: 0 }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Rewards info"
          >
            <Info size={22} color="#fff" />
          </TouchableOpacity>
        }
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#166534" />}
      >
        {accessMessage ? (
          <View style={styles.guestBanner}>
            <View style={styles.guestBannerIconWrap}>
              <Gift size={22} color="#B45309" strokeWidth={2.2} />
            </View>
            <Text style={styles.guestBannerText}>{accessMessage}</Text>
          </View>
        ) : null}

        {canUseRewards ? (
          <LinearGradient colors={walletGradientColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroCard}>
            <View style={styles.heroCardDecor1} />
            <View style={styles.heroCardDecor2} />
            <View style={styles.heroCardTopRow}>
              <View style={styles.heroCardTitleRow}>
                <Sparkles size={18} color="rgba(255,255,255,0.95)" strokeWidth={2.2} />
                <Text style={styles.heroCardKicker}>Your balance</Text>
              </View>
              <View style={[styles.tierChip, { backgroundColor: tierAccent[activeTier].chipBg }]}>
                <Medal size={12} color={tierAccent[activeTier].chipText} strokeWidth={2.4} />
                <Text style={[styles.tierChipText, { color: tierAccent[activeTier].chipText }]}>{tierLabels[activeTier]}</Text>
              </View>
            </View>
            {loading && !wallet ? (
              <ActivityIndicator color="#fff" style={styles.heroLoading} />
            ) : (
              <Text style={styles.heroAmount}>{formatCash(cashbackForTier)}</Text>
            )}
            <Text style={styles.heroHint}>Scan receipts to earn cash back.</Text>
            <TouchableOpacity
              style={[styles.heroScanBtn, !canUseRewards && styles.heroScanBtnDisabled]}
              onPress={() =>
                canUseRewards && navigation.navigate('rewards-receipt-scan', { rewardsTier: activeTier })
              }
              activeOpacity={0.9}
              disabled={!canUseRewards}
            >
              <Camera size={20} color="#166534" strokeWidth={2.2} />
              <Text style={styles.heroScanBtnText}>Scan receipt</Text>
            </TouchableOpacity>
          </LinearGradient>
        ) : null}

        {canUseRewards ? (
          <View style={styles.tabContainer}>
            {TASK_LEVELS.map((t) => {
              const locked =
                (t === 'silver' && !(wallet?.unlockSilver ?? false)) || (t === 'gold' && !(wallet?.unlockGold ?? false));
              const superseded = isTierSuperseded(t, wallet);
              const active = activeTier === t && !locked && !superseded;
              const accent = tierAccent[t];
              return (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.tab,
                    !active && !superseded && styles.tabIdleOutline,
                    active && { backgroundColor: accent.activeBg, borderColor: accent.activeBorder },
                    locked && !superseded && styles.tabLocked,
                    superseded && styles.tabSuperseded,
                  ]}
                  onPress={() => onTierPress(t)}
                  activeOpacity={superseded ? 1 : 0.85}
                  disabled={superseded}
                  accessibilityState={{ disabled: superseded, selected: active }}
                >
                  <View style={styles.tabInner}>
                    {superseded ? (
                      <CheckCircle2 size={14} color="#94A3B8" strokeWidth={2.4} />
                    ) : locked ? (
                      <Lock size={14} color={active ? '#E5E7EB' : '#9CA3AF'} strokeWidth={2.4} />
                    ) : null}
                    <Text
                      style={[
                        styles.tabText,
                        active && styles.tabTextOnAccent,
                        !active && !locked && !superseded && styles.tabTextIdle,
                        locked && !active && !superseded && styles.tabTextMuted,
                        superseded && styles.tabTextSuperseded,
                      ]}
                    >
                      {tierLabels[t]}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.navToDigitalBtn}
          onPress={() => navigation.navigate('digital-receipts')}
          activeOpacity={0.9}
        >
          <View style={styles.navToDigitalLeft}>
            <View style={styles.navToDigitalIconBg}>
              <Receipt size={20} color="#166534" strokeWidth={2.2} />
            </View>
            <View style={styles.navToDigitalTextCol}>
              <Text style={styles.navToDigitalLabel}>Digital receipts</Text>
              <Text style={styles.navToDigitalSub}>Past scans</Text>
            </View>
          </View>
          <ChevronRight size={20} color="#94A3B8" strokeWidth={2.2} />
        </TouchableOpacity>

        <View style={styles.tasksSectionCard}>
          <LinearGradient
            colors={['#ECFDF5', '#D1FAE5', '#F0FDF4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.tasksSectionHeaderGradient}
          >
            <View style={styles.tasksSectionHeaderRow}>
              <View style={styles.tasksSectionIconCircle}>
                <Gift size={24} color="#166534" strokeWidth={2.1} />
              </View>
              <View style={styles.tasksSectionHeaderText}>
                <Text style={styles.tasksSectionKicker}>Perks</Text>
                <Text style={styles.tasksSectionTitle}>Offers & tasks</Text>
                <Text style={styles.tasksSectionSubtitle}>Finish tasks for extra rewards</Text>
              </View>
            </View>
            {!loading && tasks.length > 0 ? (
              <View style={styles.tasksSectionCountPill}>
                <Text style={styles.tasksSectionCountText}>
                  {tasks.filter((t) => !isCustomerTaskFullyDone(t)).length} open
                  {tasks.length > 1 ? ` · ${tasks.length} total` : ''}
                </Text>
              </View>
            ) : null}
          </LinearGradient>

          <View style={styles.tasksSectionBody}>
            {loading ? (
              <View style={styles.tasksLoadingInner}>
                <ActivityIndicator size="small" color="#166534" />
              </View>
            ) : tasks.length === 0 ? (
              <View style={styles.emptyTasksInner}>
                <View style={styles.emptyTasksIconWrap}>
                  <Gift size={28} color="#166534" strokeWidth={1.8} />
                </View>
                <Text style={styles.emptyTasksTitle}>You are all set</Text>
                <Text style={styles.emptyTasksText}>New offers will show up when stores add them.</Text>
              </View>
            ) : (
              <View style={styles.taskListInner}>
                {(showAllTasks ? tasks : tasks.slice(0, 4)).map((task, taskIdx, taskArr) => {
                  const taskDone = isCustomerTaskFullyDone(task);
                  const percent = taskDone ? 100 : taskProgressPercent(task);
                  const isLastRow = taskIdx === taskArr.length - 1;
                  return (
                    <TouchableOpacity
                      key={String(task._id)}
                      style={[
                        styles.taskCompactCard,
                        taskDone && styles.taskCompactCardDone,
                        isLastRow && styles.taskCompactCardLast,
                      ]}
                      onPress={() => openTaskDetail(task)}
                      activeOpacity={0.88}
                    >
                      <View style={styles.taskCompactIconWrap}>
                        {task.image ? (
                          <Image source={{ uri: task.image }} style={styles.taskCompactIconImage} resizeMode="cover" />
                        ) : (
                          <Gift size={22} color="#166534" strokeWidth={2.1} />
                        )}
                      </View>
                      <View style={styles.taskCompactContent}>
                        <Text style={[styles.taskCompactHeading, taskDone && styles.taskCompactHeadingDone]} numberOfLines={2}>
                          {task.heading}
                        </Text>
                        <View style={styles.taskCompactStatusRow}>
                          <View style={[styles.taskCompactRewardPill, taskDone && styles.taskCompactRewardPillDone]}>
                            <Sparkles size={14} color={taskDone ? '#94A3B8' : '#D97706'} strokeWidth={2.2} />
                            <Text
                              style={[styles.taskCompactRewardText, taskDone && styles.taskCompactRewardTextDone]}
                              numberOfLines={1}
                            >
                              {normalizeTaskReward(task.reward)}
                            </Text>
                          </View>
                          <View style={[styles.taskCompactStatusPill, taskDone && styles.taskCompactStatusPillDone]}>
                            {taskDone ? (
                              <CheckCircle2 size={12} color="#166534" strokeWidth={2.4} />
                            ) : (
                              <Clock size={12} color="#047857" strokeWidth={2.3} />
                            )}
                            <Text style={[styles.taskCompactStatusText, taskDone && styles.taskCompactStatusTextDone]}>
                              {taskDone ? 'Done' : 'Active'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.taskCompactSub} numberOfLines={2}>
                          {task.subHeading || task.description}
                        </Text>
                      </View>
                      <View style={styles.taskCompactProgressWrap}>
                        <View style={styles.taskCompactProgressRing}>
                          <Svg
                            width={TASK_ROW_RING.size}
                            height={TASK_ROW_RING.size}
                            viewBox={`0 0 ${TASK_ROW_RING.size} ${TASK_ROW_RING.size}`}
                            style={styles.taskCompactProgressSvg}
                          >
                            <Circle
                              cx={TASK_ROW_RING.cx}
                              cy={TASK_ROW_RING.cy}
                              r={TASK_ROW_RING.r}
                              stroke="#E8EEF4"
                              strokeWidth={TASK_ROW_RING.stroke}
                              fill="none"
                            />
                            <Circle
                              cx={TASK_ROW_RING.cx}
                              cy={TASK_ROW_RING.cy}
                              r={TASK_ROW_RING.r}
                              stroke={taskDone ? '#22C55E' : '#15803D'}
                              strokeWidth={TASK_ROW_RING.stroke}
                              fill="none"
                              strokeLinecap="round"
                              strokeDasharray={TASK_ROW_RING_LEN}
                              strokeDashoffset={TASK_ROW_RING_LEN * (1 - percent / 100)}
                              transform={`rotate(-90 ${TASK_ROW_RING.cx} ${TASK_ROW_RING.cy})`}
                            />
                          </Svg>
                          <Text
                            style={styles.taskCompactProgressValue}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.7}
                            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                          >
                            {task.progress && task.progress.progressTarget > 0
                              ? taskProgressText(task)
                              : taskDone
                                ? 'Done'
                                : '—'}
                          </Text>
                        </View>
                      </View>
                      <ChevronRight size={18} color="#94A3B8" strokeWidth={2.2} style={styles.taskCompactChevron} />
                    </TouchableOpacity>
                  );
                })}
                {tasks.length > 4 ? (
                  <TouchableOpacity style={styles.taskShowAllBtn} onPress={() => setShowAllTasks((p) => !p)} activeOpacity={0.85}>
                    <Text style={styles.taskShowAllText}>{showAllTasks ? 'Show less' : 'View all tasks'}</Text>
                    <ChevronUp
                      size={14}
                      color="#166534"
                      strokeWidth={2.2}
                      style={!showAllTasks ? { transform: [{ rotate: '180deg' }] } : undefined}
                    />
                  </TouchableOpacity>
                ) : null}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={taskDetailOpen && !!selectedTask}
        transparent
        animationType="slide"
        onRequestClose={closeTaskDetail}
      >
        <View style={styles.taskDetailBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeTaskDetail}
            accessibilityRole="button"
            accessibilityLabel="Dismiss offer details"
          />
          <View
            style={[
              styles.taskDetailSheet,
              { paddingBottom: Math.max(insets.bottom, 14), height: TASK_DETAIL_SHEET_HEIGHT },
            ]}
          >
            <View style={styles.taskDetailHandleWrap}>
              <View style={styles.taskDetailHandle} />
            </View>
            <View style={styles.taskDetailHeadBar}>
              <View style={styles.taskDetailHeadIconCircle}>
                <Gift size={22} color="#166534" strokeWidth={2.1} />
              </View>
              <View style={styles.taskDetailHeadTextBlock}>
                <Text style={styles.taskDetailHeadKicker}>Task</Text>
                <Text style={styles.taskDetailHeadTitle} numberOfLines={1}>
                  Offer
                </Text>
              </View>
              <Pressable
                onPress={closeTaskDetail}
                style={styles.taskDetailCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <X size={20} color="#475569" strokeWidth={2.2} />
              </Pressable>
            </View>
            {selectedTask ? (
              <ScrollView
                style={styles.taskDetailScroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.taskDetailScrollContent}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                bounces
              >
                <View
                  style={[
                    styles.taskDetailStatusPill,
                    selectedTaskDone ? styles.taskDetailStatusPillDone : styles.taskDetailStatusPillActive,
                  ]}
                >
                  {selectedTaskDone ? (
                    <CheckCircle2 size={15} color="#166534" strokeWidth={2.4} />
                  ) : (
                    <Clock size={15} color="#047857" strokeWidth={2.3} />
                  )}
                  <Text
                    style={[
                      styles.taskDetailStatusPillText,
                      selectedTaskDone && styles.taskDetailStatusPillTextDone,
                    ]}
                  >
                    {selectedTaskDone ? 'Done' : 'Active'}
                  </Text>
                </View>

                <View style={styles.taskDetailHeroWrap}>
                  {isCoffeeTask(selectedTask) ? (
                    <View style={styles.taskDetailHeroImageCard}>
                      {selectedTask.image ? (
                        <Image source={{ uri: selectedTask.image }} style={styles.taskDetailHeroImage} resizeMode="cover" />
                      ) : (
                        <View style={styles.taskDetailCoffeeFallback}>
                          <Gift size={34} color="#166534" strokeWidth={2.2} />
                          <Text style={styles.taskDetailCoffeeFallbackText}>Coffee offer</Text>
                        </View>
                      )}
                    </View>
                  ) : (
                    <View style={styles.taskDetailBarcodeRow}>
                      <View style={styles.taskDetailOfferImageCard}>
                        {selectedTask.image ? (
                          <Image source={{ uri: selectedTask.image }} style={styles.taskDetailOfferImage} resizeMode="cover" />
                        ) : (
                          <View style={styles.taskDetailOfferImageFallback}>
                            <Gift size={20} color="#166534" strokeWidth={2.2} />
                          </View>
                        )}
                      </View>
                      <View style={styles.taskDetailQrCard}>
                        <QRCode
                          value={`TASK-${String(selectedTask._id).slice(-10).toUpperCase()}`}
                          size={52}
                          color="#111827"
                          backgroundColor="#FFFFFF"
                        />
                      </View>
                    </View>
                  )}
                </View>

                <Text style={styles.taskDetailTitle}>{selectedTask.heading}</Text>
                {!!selectedTask.subHeading ? (
                  <Text style={styles.taskDetailSubtitle}>{selectedTask.subHeading}</Text>
                ) : null}

                <LinearGradient
                  colors={['#FFFBEB', '#FEF9C3']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.taskDetailRewardBanner}
                >
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.taskDetailRewardBannerLabel}>Reward</Text>
                    <Text style={styles.taskDetailRewardBannerValue} numberOfLines={3}>
                      {normalizeTaskReward(selectedTask.reward)}
                    </Text>
                  </View>
                  <View style={styles.taskDetailRewardSparkle}>
                    <Sparkles size={24} color="#CA8A04" strokeWidth={2} />
                  </View>
                </LinearGradient>

                <View style={styles.taskDetailStepsCard}>
                  <View style={styles.taskDetailStepsHead}>
                    <ListChecks size={18} color="#166534" strokeWidth={2.2} />
                    <Text style={styles.taskDetailHowTitle}>How it works</Text>
                  </View>
                  {[
                    'Scan receipts from eligible stores.',
                    'Reach the task goal to get the reward.',
                    'We add the reward when you finish.',
                  ].map((step, idx) => (
                    <View key={String(idx)} style={styles.taskDetailStepRow}>
                      <View style={styles.taskDetailStepNum}>
                        <Text style={styles.taskDetailStepNumText}>{idx + 1}</Text>
                      </View>
                      <Text style={styles.taskDetailStepText}>{step}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.taskDetailMetaCard}>
                  <Clock size={18} color="#64748B" strokeWidth={2.2} />
                  <View style={styles.taskDetailMetaTextCol}>
                    <Text style={styles.taskDetailMetaLabel}>Expires</Text>
                    <Text style={styles.taskDetailMetaText}>
                      {new Date(selectedTask.expiresAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                    </Text>
                  </View>
                </View>

                {selectedTask.storeTypeTags && selectedTask.storeTypeTags.length > 0 ? (
                  <View style={styles.taskDetailTagsSection}>
                    <Text style={styles.taskDetailSectionLabel}>Stores</Text>
                    <View style={styles.taskDetailTags}>
                      {selectedTask.storeTypeTags.map((tag) => (
                        <View key={tag} style={styles.taskDetailTagChip}>
                          <Store size={11} color="#166534" strokeWidth={2.1} />
                          <Text style={styles.taskDetailTagText}>{tag.replace(/_/g, ' ')}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}

                <View style={styles.taskDetailProgressCard}>
                  <View style={styles.taskDetailProgressRow}>
                    <Text style={styles.taskDetailProgressLabel}>Progress</Text>
                    <Text style={styles.taskDetailProgressValue}>
                      {selectedTask.progress && selectedTask.progress.progressTarget > 0
                        ? taskProgressText(selectedTask)
                        : selectedTaskDone
                          ? 'Done'
                          : '—'}
                    </Text>
                  </View>
                  <View style={styles.taskDetailProgressTrack}>
                    <LinearGradient
                      colors={selectedTaskDone ? ['#22C55E', '#16A34A'] : ['#15803D', '#22C55E']}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={[styles.taskDetailProgressFill, { width: `${selectedTaskPercent}%` }]}
                    />
                  </View>
                </View>

                {selectedTaskDone ? (
                  <View style={styles.taskDetailCompletedBanner}>
                    <CheckCircle2 size={22} color="#166534" strokeWidth={2.2} />
                    <Text style={styles.taskDetailCompletedText}>Offer finished — reward applied.</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.taskDetailCtaWrap}
                    activeOpacity={0.92}
                    onPress={() => {
                      closeTaskDetail();
                      navigation.navigate('rewards-receipt-scan', { rewardsTier: activeTier });
                    }}
                  >
                    <LinearGradient
                      colors={['#065F46', '#166534', '#15803D']}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.taskDetailCta}
                    >
                      <View style={styles.taskDetailCtaRow}>
                        <Camera size={21} color="#FFFFFF" strokeWidth={2.2} />
                        <Text style={styles.taskDetailCtaText}>Scan receipt</Text>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default RewardsScreen;
