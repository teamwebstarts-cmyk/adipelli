import React, { useCallback, useEffect, useState, type ComponentType } from 'react';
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
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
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
  X,
  Layers,
  CalendarDays,
  Percent,
  ListChecks,
  CheckCircle2,
  ChevronUp,
  Store,
} from 'lucide-react-native';
import { UserRole } from '@adipeli/shared-types/src/user';
import type { TaskLevel } from '@adipeli/shared-types/src/task';
import { TASK_LEVELS, normalizeTaskReward } from '@adipeli/shared-types/src/task';
import Svg, { Circle } from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { styles } from './styles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../components/Header';
import { ReceiptScanModal } from './ReceiptScanModal';
import { session, taskCustomerService, type RewardsWallet } from '../../services';
import type { TaskWithProgress } from '../../services/task';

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

type GuidelineBlock = { title: string; lines: string[] };

const REWARDS_GUIDELINES: { sectionTitle: string; icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; blocks: GuidelineBlock[] }[] = [
  {
    sectionTitle: 'Tier tabs',
    icon: Layers,
    blocks: [
      {
        title: 'What you see',
        lines: [
          'Bronze, Silver, and Gold each have their own cash back balance.',
          'Tap a tier to view that balance. Receipt scans use the tier you have selected when you open the camera.',
        ],
      },
    ],
  },
  {
    sectionTitle: 'Unlocking Silver & Gold',
    icon: Medal,
    blocks: [
      {
        title: 'Silver',
        lines: ['Spend $400 on rewards receipt scans in the current calendar month (UTC).', 'When Silver unlocks, your Bronze balance rolls into Silver.'],
      },
      {
        title: 'Gold',
        lines: ['Spend $800 on rewards receipt scans in the current calendar month (UTC).', 'When Gold unlocks, lower-tier balances roll up into Gold.'],
      },
    ],
  },
  {
    sectionTitle: 'Daily cash back (per tier)',
    icon: Percent,
    blocks: [
      {
        title: 'How it works',
        lines: [
          'Cash back applies at most once per UTC day for each tier, after you pass that tier’s “daily bar” for the day.',
          'The daily bar = minimum receipts or minimum spend that day (see below).',
        ],
      },
      {
        title: 'Bronze — 0.8%',
        lines: ['After 10 receipts or $200 in total spend that UTC day.'],
      },
      {
        title: 'Silver — 1%',
        lines: ['After 15 receipts or $300 in total spend that UTC day.'],
      },
      {
        title: 'Gold — 1.2%',
        lines: ['After 20 receipts or $400 in total spend that UTC day.'],
      },
    ],
  },
  {
    sectionTitle: 'Offers & tasks',
    icon: ListChecks,
    blocks: [
      {
        title: 'Same tasks, different tab',
        lines: [
          'Task list is the same on every tier tab.',
          'Only your displayed balance and which tier your receipt scan counts toward change when you switch tabs.',
        ],
      },
    ],
  },
];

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

function isCoffeeTask(task: TaskWithProgress): boolean {
  const hay = `${task.heading || ''} ${task.subHeading || ''} ${task.description || ''}`.toLowerCase();
  return hay.includes('coffee') || hay.includes('streak');
}

const LOCKED_TIER_COPY = {
  silver: {
    title: 'Silver locked',
    subtitle: 'Unlock with monthly receipt spend',
    introKicker: 'How to unlock',
    introGradient: ['#F1F5F9', '#E2E8F0'] as const,
    introIconGradient: ['#475569', '#64748B'] as const,
    introBody:
      'Spend $400 on rewards receipt scans in the current calendar month (UTC) to unlock Silver and access the Silver cash back balance.',
    bullets: [
      'When Silver unlocks, your Bronze cash back balance rolls into Silver.',
      'Keep scanning while you qualify; then use the Silver tab for that balance.',
    ],
  },
  gold: {
    title: 'Gold locked',
    subtitle: 'Top tier — unlock with spend',
    introKicker: 'How to unlock',
    introGradient: ['#FFFBEB', '#FEF3C7'] as const,
    introIconGradient: ['#A16207', '#CA8A04'] as const,
    introBody:
      'Spend $800 on rewards receipt scans in the current calendar month (UTC) to unlock Gold and access the Gold cash back balance.',
    bullets: [
      'When Gold unlocks, lower-tier balances roll up into Gold.',
      'Keep scanning — rewards receipt spend this month (UTC) counts toward the $800 unlock.',
    ],
  },
} as const;

const RewardsScreen = () => {
  const navigation = useNavigation();
  const [tier, setTier] = useState<TaskLevel>('bronze');
  const [wallet, setWallet] = useState<RewardsWallet | null>(null);
  const [tasks, setTasks] = useState<TaskWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [lockedTierModal, setLockedTierModal] = useState<null | 'silver' | 'gold'>(null);
  const [selectedTask, setSelectedTask] = useState<TaskWithProgress | null>(null);
  const [taskDetailOpen, setTaskDetailOpen] = useState(false);
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [accessMessage, setAccessMessage] = useState<string | null>(null);

  const loadWalletAndTasks = useCallback(async () => {
    const user = await session.getUser();
    if (!user?._id) {
      setAccessMessage('Sign in to see your rewards, tasks, and cashback.');
      setWallet(null);
      setTasks([]);
      return;
    }
    if (user.role !== UserRole.CUSTOMER) {
      setAccessMessage('Rewards & Offers is available for customer accounts.');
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

  useEffect(() => {
    if (!wallet) return;
    const us = wallet.unlockSilver ?? false;
    const ug = wallet.unlockGold ?? false;
    setTier((prev) => {
      if (prev === 'gold' && !ug) return us ? 'silver' : 'bronze';
      if (prev === 'silver' && !us) return 'bronze';
      return prev;
    });
  }, [wallet]);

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
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadWalletAndTasks]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void refresh();
    }, [refresh])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refresh();
  }, [refresh]);

  const cashbackForTier = wallet
    ? tier === 'bronze'
      ? wallet.bronze
      : tier === 'silver'
        ? wallet.silver
        : wallet.gold
    : 0;

  const canUseRewards = !accessMessage;

  const openRewardsInfo = useCallback(() => setInfoModalOpen(true), []);
  const closeRewardsInfo = useCallback(() => setInfoModalOpen(false), []);
  const closeLockedTierModal = useCallback(() => setLockedTierModal(null), []);
  const openTaskDetail = useCallback((task: TaskWithProgress) => {
    setSelectedTask(task);
    setTaskDetailOpen(true);
  }, []);
  const closeTaskDetail = useCallback(() => setTaskDetailOpen(false), []);

  const selectedTaskDone = selectedTask ? isCustomerTaskFullyDone(selectedTask) : false;
  const selectedTaskPercent = selectedTask ? (selectedTaskDone ? 100 : taskProgressPercent(selectedTask)) : 0;

  const onTierPress = (t: TaskLevel) => {
    const us = wallet?.unlockSilver ?? false;
    const ug = wallet?.unlockGold ?? false;
    if (t === 'silver' && !us) {
      setLockedTierModal('silver');
      return;
    }
    if (t === 'gold' && !ug) {
      setLockedTierModal('gold');
      return;
    }
    setTier(t);
  };

  return (
    <View style={styles.container}>
      <Header
        title="Rewards & Offers"
        subtitle="Cash back, tiers & member tasks"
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
              <View style={[styles.tierChip, { backgroundColor: tierAccent[tier].chipBg }]}>
                <Medal size={12} color={tierAccent[tier].chipText} strokeWidth={2.4} />
                <Text style={[styles.tierChipText, { color: tierAccent[tier].chipText }]}>{tierLabels[tier]}</Text>
              </View>
            </View>
            {loading && !wallet ? (
              <ActivityIndicator color="#fff" style={styles.heroLoading} />
            ) : (
              <Text style={styles.heroAmount}>{formatCash(cashbackForTier)}</Text>
            )}
            <Text style={styles.heroHint}>Scan qualifying receipts to grow your cash back.</Text>
            <TouchableOpacity
              style={[styles.heroScanBtn, !canUseRewards && styles.heroScanBtnDisabled]}
              onPress={() => canUseRewards && setScanOpen(true)}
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
              const active = tier === t && !locked;
              const accent = tierAccent[t];
              return (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.tab,
                    !active && styles.tabIdleOutline,
                    active && { backgroundColor: accent.activeBg, borderColor: accent.activeBorder },
                    locked && styles.tabLocked,
                  ]}
                  onPress={() => onTierPress(t)}
                  activeOpacity={0.85}
                >
                  <View style={styles.tabInner}>
                    {locked ? <Lock size={14} color={active ? '#E5E7EB' : '#9CA3AF'} strokeWidth={2.4} /> : null}
                    <Text
                      style={[
                        styles.tabText,
                        active && styles.tabTextOnAccent,
                        !active && !locked && styles.tabTextIdle,
                        locked && !active && styles.tabTextMuted,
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
          onPress={() => navigation.navigate('digital-receipts' as never)}
          activeOpacity={0.9}
        >
          <View style={styles.navToDigitalLeft}>
            <View style={styles.navToDigitalIconBg}>
              <Receipt size={20} color="#166534" strokeWidth={2.2} />
            </View>
            <View style={styles.navToDigitalTextCol}>
              <Text style={styles.navToDigitalLabel}>Digital receipts</Text>
              <Text style={styles.navToDigitalSub}>View past scans & history</Text>
            </View>
          </View>
          <ChevronRight size={20} color="#94A3B8" strokeWidth={2.2} />
        </TouchableOpacity>

        <View style={styles.tasksSectionCard}>
          <View style={styles.tasksSectionHeaderRow}>
            <View style={styles.tasksSectionIconCircle}>
              <Gift size={22} color="#166534" strokeWidth={2.2} />
            </View>
            <View style={styles.tasksSectionHeaderText}>
              <Text style={styles.tasksSectionTitle}>Offers & tasks</Text>
              <Text style={styles.tasksSectionSubtitle}>Complete tasks to unlock extra rewards</Text>
            </View>
            {tasks.length > 4 ? (
              <TouchableOpacity style={styles.tasksSectionViewAllBtn} onPress={() => setShowAllTasks(true)} activeOpacity={0.85}>
                <Text style={styles.tasksSectionViewAllText}>View all</Text>
              </TouchableOpacity>
            ) : null}
          </View>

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
                <Text style={styles.emptyTasksTitle}>You are all caught up</Text>
                <Text style={styles.emptyTasksText}>New offers and tasks will appear here when stores add them.</Text>
              </View>
            ) : (
              <View style={styles.taskListInner}>
                {(showAllTasks ? tasks : tasks.slice(0, 4)).map((task) => {
                  const taskDone = isCustomerTaskFullyDone(task);
                  const percent = taskDone ? 100 : taskProgressPercent(task);
                  return (
                    <TouchableOpacity
                      key={String(task._id)}
                      style={[styles.taskCompactCard, taskDone && styles.taskCompactCardDone]}
                      onPress={() => openTaskDetail(task)}
                      activeOpacity={0.9}
                    >
                      <View style={styles.taskCompactIconWrap}>
                        {task.image ? (
                          <Image source={{ uri: task.image }} style={styles.taskCompactIconImage} resizeMode="cover" />
                        ) : (
                          <Gift size={20} color="#166534" strokeWidth={2.2} />
                        )}
                      </View>
                      <View style={styles.taskCompactContent}>
                        <Text style={[styles.taskCompactHeading, taskDone && styles.taskCompactHeadingDone]} numberOfLines={2}>
                          {task.heading}
                        </Text>
                        <View style={[styles.taskCompactRewardPill, taskDone && styles.taskCompactRewardPillDone]}>
                          <Sparkles size={13} color="#15803D" strokeWidth={2.2} />
                          <Text style={styles.taskCompactRewardText}>{normalizeTaskReward(task.reward)}</Text>
                        </View>
                        <Text style={styles.taskCompactSub} numberOfLines={2}>
                          {task.subHeading || task.description}
                        </Text>
                      </View>
                      <View style={styles.taskCompactProgressWrap}>
                        <View style={styles.taskCompactProgressRing}>
                          <Svg width={52} height={52} viewBox="0 0 52 52" style={styles.taskCompactProgressSvg}>
                            <Circle cx="26" cy="26" r="20" stroke="#E2E8F0" strokeWidth="4" fill="none" />
                            <Circle
                              cx="26"
                              cy="26"
                              r="20"
                              stroke="#166534"
                              strokeWidth="4"
                              fill="none"
                              strokeLinecap="round"
                              strokeDasharray={2 * Math.PI * 20}
                              strokeDashoffset={2 * Math.PI * 20 * (1 - percent / 100)}
                              transform="rotate(-90 26 26)"
                            />
                          </Svg>
                          <Text style={styles.taskCompactProgressValue}>
                            {task.progress && task.progress.progressTarget > 0
                              ? taskProgressText(task)
                              : taskDone
                                ? 'Done'
                                : '--'}
                          </Text>
                        </View>
                      </View>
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

      <ReceiptScanModal
        visible={scanOpen}
        rewardsTier={tier}
        onClose={() => setScanOpen(false)}
        onCompleted={() => {
          void refresh();
        }}
      />

      <Modal
        visible={taskDetailOpen && !!selectedTask}
        transparent
        animationType="slide"
        onRequestClose={closeTaskDetail}
      >
        <Pressable style={styles.taskDetailBackdrop} onPress={closeTaskDetail}>
          <Pressable style={styles.taskDetailSheet} onPress={() => {}}>
            {selectedTask ? (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.taskDetailScrollContent}>
                <View style={styles.taskDetailHandle} />
                {isCoffeeTask(selectedTask) ? (
                  <View style={styles.taskDetailHeroImageCard}>
                    {selectedTask.image ? (
                      <Image source={{ uri: selectedTask.image }} style={styles.taskDetailHeroImage} resizeMode="cover" />
                    ) : (
                      <View style={styles.taskDetailCoffeeFallback}>
                        <Gift size={34} color="#166534" strokeWidth={2.2} />
                        <Text style={styles.taskDetailCoffeeFallbackText}>Coffee task</Text>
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
                <Text style={styles.taskDetailTitle}>{selectedTask.heading}</Text>
                {!!selectedTask.subHeading && <Text style={styles.taskDetailSubtitle}>{selectedTask.subHeading}</Text>}
                <Text style={styles.taskDetailHowTitle}>How it works:</Text>
                <Text style={styles.taskDetailHowLine}>1. Scan your receipts.</Text>
                <Text style={styles.taskDetailHowLine}>2. Reach the target to unlock reward.</Text>
                <Text style={styles.taskDetailHowLine}>3. Reward is applied automatically when completed.</Text>

                <View style={styles.taskDetailMetaRow}>
                  <Clock size={14} color="#6B7280" strokeWidth={2.2} />
                  <Text style={styles.taskDetailMetaText}>
                    Expires {new Date(selectedTask.expiresAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  </Text>
                </View>

                {selectedTask.storeTypeTags && selectedTask.storeTypeTags.length > 0 ? (
                  <View>
                    <Text style={styles.taskDetailSectionLabel}>Eligible store</Text>
                    <View style={styles.taskDetailTags}>
                      {selectedTask.storeTypeTags.map((tag) => (
                        <View key={tag} style={styles.taskDetailTagChip}>
                          <Store size={11} color="#111827" strokeWidth={2.1} />
                          <Text style={styles.taskDetailTagText}>{tag.replace(/_/g, ' ')}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}

                <View style={styles.taskDetailProgressRow}>
                  <Text style={styles.taskDetailProgressLabel}>Progress</Text>
                  <Text style={styles.taskDetailProgressValue}>
                    {selectedTask.progress && selectedTask.progress.progressTarget > 0
                      ? taskProgressText(selectedTask)
                      : selectedTaskDone
                        ? 'Done'
                        : '--'}
                  </Text>
                </View>
                <View style={styles.taskDetailProgressTrack}>
                  <View style={[styles.taskDetailProgressFill, { width: `${selectedTaskPercent}%` }]} />
                </View>

                <TouchableOpacity
                  style={styles.taskDetailCta}
                  activeOpacity={0.88}
                  onPress={() => {
                    closeTaskDetail();
                    setScanOpen(true);
                  }}
                >
                  <Text style={styles.taskDetailCtaText}>Scan to Progress</Text>
                </TouchableOpacity>
              </ScrollView>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={infoModalOpen}
        animationType="slide"
        {...(Platform.OS === 'ios' ? { presentationStyle: 'pageSheet' as const } : {})}
        onRequestClose={closeRewardsInfo}
      >
        <SafeAreaView style={styles.infoModalSafe} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.infoModalBody}>
            <LinearGradient
              colors={['#022C22', '#064E3B', '#166534']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.infoModalHeaderGradient}
            >
              <View style={styles.infoModalHeaderGlow} />
              <View style={styles.infoModalHeaderGlow2} />
              <View style={styles.infoModalHandle} />
              <View style={styles.infoModalHeaderRow}>
                <View style={styles.infoModalHeaderTextCol}>
                  <View style={styles.infoModalTitleRow}>
                    <View style={styles.infoModalTitleBadge}>
                      <Sparkles size={14} color="#FFFFFF" strokeWidth={2.4} />
                    </View>
                    <Text style={styles.infoModalTitle}>How rewards work</Text>
                  </View>
                  <Text style={styles.infoModalSubtitle}>Tiers, cash back & member tasks</Text>
                </View>
                <Pressable
                  onPress={closeRewardsInfo}
                  style={({ pressed }) => [styles.infoModalClose, pressed && styles.infoModalClosePressed]}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                >
                  <X size={20} color="#FFFFFF" strokeWidth={2.2} />
                </Pressable>
              </View>
            </LinearGradient>
            <ScrollView
              style={styles.infoModalScroll}
              contentContainerStyle={styles.infoModalScrollContent}
              showsVerticalScrollIndicator
              keyboardShouldPersistTaps="handled"
            >
            <LinearGradient
              colors={['#ECFDF5', '#D1FAE5']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.infoModalIntro}
            >
              <View style={styles.infoModalIntroIcon}>
                <LinearGradient
                  colors={['#166534', '#15803D']}
                  style={styles.infoModalIntroIconInner}
                >
                  <Sparkles size={20} color="#FFFFFF" strokeWidth={2.2} />
                </LinearGradient>
              </View>
              <View style={styles.infoModalIntroCopy}>
                <Text style={styles.infoModalIntroKicker}>Quick overview</Text>
                <Text style={styles.infoModalIntroText}>
                  Switch Bronze, Silver, or Gold tabs to see each balance. Scan receipts for cash back and complete tasks for
                  extra rewards.
                </Text>
              </View>
            </LinearGradient>

            {REWARDS_GUIDELINES.map((section) => {
              const SectionIcon = section.icon;
              return (
                <View key={section.sectionTitle} style={styles.infoSectionCard}>
                  <View style={styles.infoSectionTitleRow}>
                    <LinearGradient colors={['#166534', '#15803D']} style={styles.infoSectionIconWrap}>
                      <SectionIcon size={18} color="#FFFFFF" strokeWidth={2.2} />
                    </LinearGradient>
                    <Text style={styles.infoSectionTitle}>{section.sectionTitle}</Text>
                  </View>
                  {section.blocks.map((block) => (
                    <View key={`${section.sectionTitle}-${block.title}`} style={styles.infoBlock}>
                      <Text style={styles.infoBlockTitle}>{block.title}</Text>
                      {block.lines.map((line, lineIdx) => (
                        <View key={`${block.title}-${lineIdx}`} style={styles.infoBulletRow}>
                          <View style={styles.infoBulletIconWrap}>
                            <CheckCircle2 size={17} color="#15803D" strokeWidth={2.4} />
                          </View>
                          <Text style={styles.infoBulletText}>{line}</Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              );
            })}

            <View style={styles.infoUtcNote}>
              <LinearGradient colors={['#FEF3C7', '#FFFBEB']} style={styles.infoUtcIconRing}>
                <CalendarDays size={18} color="#B45309" strokeWidth={2.2} />
              </LinearGradient>
              <View style={styles.infoUtcNoteCopy}>
                <Text style={styles.infoUtcNoteLabel}>Time zone</Text>
                <Text style={styles.infoUtcNoteText}>
                  Monthly spend limits and “per day” rules use <Text style={styles.infoUtcBold}>UTC</Text> (Coordinated Universal Time), not your local clock.
                </Text>
              </View>
            </View>
            </ScrollView>
            <View style={styles.infoModalFooter}>
              <Pressable
                onPress={closeRewardsInfo}
                style={({ pressed }) => [styles.infoModalGotItWrap, pressed && styles.infoModalGotItPressed]}
              >
                <LinearGradient
                  colors={['#166534', '#15803D', '#22C55E']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.infoModalGotIt}
                >
                  <Text style={styles.infoModalGotItText}>Got it</Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={lockedTierModal !== null}
        animationType="slide"
        {...(Platform.OS === 'ios' ? { presentationStyle: 'pageSheet' as const } : {})}
        onRequestClose={closeLockedTierModal}
      >
        {lockedTierModal ? (
          <SafeAreaView style={styles.infoModalSafe} edges={['top', 'left', 'right', 'bottom']}>
            <View style={styles.infoModalBody}>
              <LinearGradient
                colors={['#022C22', '#064E3B', '#166534']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.infoModalHeaderGradient}
              >
                <View style={styles.infoModalHeaderGlow} />
                <View style={styles.infoModalHeaderGlow2} />
                <View style={styles.infoModalHandle} />
                <View style={styles.infoModalHeaderRow}>
                  <View style={styles.infoModalHeaderTextCol}>
                    <View style={styles.infoModalTitleRow}>
                      <View style={styles.infoModalTitleBadge}>
                        <Lock size={14} color="#FFFFFF" strokeWidth={2.4} />
                      </View>
                      <Text style={styles.infoModalTitle}>{LOCKED_TIER_COPY[lockedTierModal].title}</Text>
                    </View>
                    <Text style={styles.infoModalSubtitle}>{LOCKED_TIER_COPY[lockedTierModal].subtitle}</Text>
                  </View>
                  <Pressable
                    onPress={closeLockedTierModal}
                    style={({ pressed }) => [styles.infoModalClose, pressed && styles.infoModalClosePressed]}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                  >
                    <X size={20} color="#FFFFFF" strokeWidth={2.2} />
                  </Pressable>
                </View>
              </LinearGradient>
              <ScrollView
                style={styles.infoModalScroll}
                contentContainerStyle={styles.infoModalScrollContent}
                showsVerticalScrollIndicator
                keyboardShouldPersistTaps="handled"
              >
                <LinearGradient
                  colors={[...LOCKED_TIER_COPY[lockedTierModal].introGradient]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.infoModalIntro,
                    lockedTierModal === 'silver' ? styles.lockedTierIntroSilver : styles.lockedTierIntroGold,
                  ]}
                >
                  <View style={styles.infoModalIntroIcon}>
                    <LinearGradient
                      colors={[...LOCKED_TIER_COPY[lockedTierModal].introIconGradient]}
                      style={styles.infoModalIntroIconInner}
                    >
                      <Lock size={20} color="#FFFFFF" strokeWidth={2.2} />
                    </LinearGradient>
                  </View>
                  <View style={styles.infoModalIntroCopy}>
                    <Text
                      style={[
                        styles.infoModalIntroKicker,
                        lockedTierModal === 'silver' ? styles.lockedTierKickerSilver : styles.lockedTierKickerGold,
                      ]}
                    >
                      {LOCKED_TIER_COPY[lockedTierModal].introKicker}
                    </Text>
                    <Text
                      style={[
                        styles.infoModalIntroText,
                        lockedTierModal === 'silver' ? styles.lockedTierIntroTextSilver : styles.lockedTierIntroTextGold,
                      ]}
                    >
                      {LOCKED_TIER_COPY[lockedTierModal].introBody}
                    </Text>
                  </View>
                </LinearGradient>

                <View style={styles.infoSectionCard}>
                  <View style={styles.infoSectionTitleRow}>
                    <LinearGradient colors={['#166534', '#15803D']} style={styles.infoSectionIconWrap}>
                      <CheckCircle2 size={18} color="#FFFFFF" strokeWidth={2.2} />
                    </LinearGradient>
                    <Text style={styles.infoSectionTitle}>What happens next</Text>
                  </View>
                  {LOCKED_TIER_COPY[lockedTierModal].bullets.map((line, idx) => (
                    <View key={String(idx)} style={styles.infoBulletRow}>
                      <View style={styles.infoBulletIconWrap}>
                        <CheckCircle2 size={17} color="#15803D" strokeWidth={2.4} />
                      </View>
                      <Text style={styles.infoBulletText}>{line}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.infoUtcNote}>
                  <LinearGradient colors={['#FEF3C7', '#FFFBEB']} style={styles.infoUtcIconRing}>
                    <CalendarDays size={18} color="#B45309" strokeWidth={2.2} />
                  </LinearGradient>
                  <View style={styles.infoUtcNoteCopy}>
                    <Text style={styles.infoUtcNoteLabel}>Calendar month</Text>
                    <Text style={styles.infoUtcNoteText}>
                      Spend targets are for the <Text style={styles.infoUtcBold}>current calendar month in UTC</Text>, not your
                      local date alone.
                    </Text>
                  </View>
                </View>
              </ScrollView>
              <View style={styles.infoModalFooter}>
                <Pressable
                  onPress={closeLockedTierModal}
                  style={({ pressed }) => [styles.infoModalGotItWrap, pressed && styles.infoModalGotItPressed]}
                >
                  <LinearGradient
                    colors={['#166534', '#15803D', '#22C55E']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.infoModalGotIt}
                  >
                    <Text style={styles.infoModalGotItText}>Got it</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            </View>
          </SafeAreaView>
        ) : null}
      </Modal>
    </View>
  );
};

export default RewardsScreen;
