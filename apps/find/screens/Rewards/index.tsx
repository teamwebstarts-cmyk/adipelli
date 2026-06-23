import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UserRole } from '@adipeli/shared-types/src/user';
import type { TaskLevel } from '@adipeli/shared-types/src/task';
import { RewardsScreenSkeleton } from '@/components/skeleton/RewardsScreenSkeleton';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { fetchWithCache, queryKeys, queryTTL } from '../../hooks/query';
import {
  session,
  taskCustomerService,
  type RewardsWallet,
} from '../../services';
import type { TaskWithProgress } from '../../services/task';
import { REWARDS_SHARED_LAYOUT, type RewardTier } from './shared/rewardsSharedAssets';
import { RewardsFigmaMain } from './RewardsFigmaMain';
import Toast, { ToastType } from '../../components/Toast';
import { isLatestRequest } from '@/utils/refreshRace';
import {
  RewardsTaskDetailSheet,
  type RewardsTaskModalData,
} from './shared/rewardsTaskModalFigmaUi';
import {
  isCustomerTaskFullyDone,
  taskProgressPercent,
  taskProgressValues,
  buildTierModalContent,
} from './rewardsDataMappers';
import {
  RewardsTierDetailSheet,
} from './shared/rewardsTierModalFigmaUi';

function taskProgressText(task: TaskWithProgress): string {
  const { current, goal } = taskProgressValues(task);
  if (goal <= 0) return 'Not started';
  return `${current}/${goal}`;
}

/** Highest tier the member has unlocked (balances roll up when a higher tier unlocks). */
function getHighestUnlockedTier(wallet: RewardsWallet | null): TaskLevel {
  if (!wallet) return 'bronze';
  if (wallet.unlockGold) return 'gold';
  if (wallet.unlockSilver) return 'silver';
  return 'bronze';
}

type RewardsScreenNavigation = NativeStackNavigationProp<{
  'rewards-how-it-works': undefined;
  'rewards-locked-tier': { tier: TaskLevel };
  'rewards-receipt-scan': { rewardsTier: TaskLevel };
  'digital-receipts': undefined;
}>;

const RewardsScreen = () => {
  const insets = useSafeAreaInsets();
  const { u } = useFigmaScale(REWARDS_SHARED_LAYOUT.frameWidth);
  const navigation = useNavigation<RewardsScreenNavigation>();
  const [wallet, setWallet] = useState<RewardsWallet | null>(null);
  const [tasks, setTasks] = useState<TaskWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithProgress | null>(null);
  const [taskDetailOpen, setTaskDetailOpen] = useState(false);
  const [tierModalOpen, setTierModalOpen] = useState(false);
  const [lockedTier, setLockedTier] = useState<'silver' | 'gold' | null>(null);
  const [accessMessage, setAccessMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'info' });
  const hasLoadedRef = useRef(false);
  const refreshRequestIdRef = useRef(0);

  const showFeedback = useCallback((message: string, type: ToastType = 'error') => {
    setToast({ visible: true, message, type });
  }, []);

  const loadWalletAndTasks = useCallback(async (requestId?: number) => {
    const user = await session.getUser();
    if (requestId != null && !isLatestRequest(requestId, refreshRequestIdRef.current)) return;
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
      fetchWithCache(
        queryKeys.tasksWallet(),
        () => taskCustomerService.getWallet(),
        { staleTime: queryTTL.short },
      ),
      fetchWithCache(
        queryKeys.availableTasks(),
        () => taskCustomerService.listAllAvailable(),
        { staleTime: queryTTL.short },
      ),
    ]);
    if (requestId != null && !isLatestRequest(requestId, refreshRequestIdRef.current)) return;
    setWallet(w as RewardsWallet);
    setTasks(list as TaskWithProgress[]);
  }, []);

  /** Always show the member's current tier (highest unlocked); receipt scans use this tier. */
  const activeTier = useMemo(() => getHighestUnlockedTier(wallet), [wallet]);

  const refresh = useCallback(async () => {
    const requestId = ++refreshRequestIdRef.current;
    const user = await session.getUser();
    if (!isLatestRequest(requestId, refreshRequestIdRef.current)) return;
    if (!user?._id || user.role !== UserRole.CUSTOMER) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      await loadWalletAndTasks(requestId);
      if (!isLatestRequest(requestId, refreshRequestIdRef.current)) return;
      hasLoadedRef.current = true;
    } catch (e: unknown) {
      if (!isLatestRequest(requestId, refreshRequestIdRef.current)) return;
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Unable to load rewards. Please check your connection.';
      showFeedback(msg, 'error');
      setWallet(null);
      setTasks([]);
    } finally {
      if (!isLatestRequest(requestId, refreshRequestIdRef.current)) return;
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadWalletAndTasks, showFeedback]);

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

  const openRewardsInfo = useCallback(() => {
    navigation.navigate('rewards-how-it-works');
  }, [navigation]);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.getParent()?.navigate('HomeTab' as never);
  }, [navigation]);

  const openTaskDetail = useCallback((task: TaskWithProgress) => {
    setSelectedTask(task);
    setTaskDetailOpen(true);
  }, []);
  const closeTaskDetail = useCallback(() => {
    setTaskDetailOpen(false);
    setSelectedTask(null);
  }, []);

  const closeTierModal = useCallback(() => {
    setTierModalOpen(false);
    setLockedTier(null);
  }, []);

  const tierModalContent = useMemo(() => {
    if (!lockedTier) return null;
    return buildTierModalContent(lockedTier, wallet);
  }, [lockedTier, wallet]);

  const selectedTaskModal = useMemo((): RewardsTaskModalData | null => {
    if (!selectedTask) return null;
    const done = isCustomerTaskFullyDone(selectedTask);
    const expired =
      selectedTask.progress?.status === 'expired' ||
      (selectedTask.expiresAt ? new Date(selectedTask.expiresAt).getTime() < Date.now() : false);
    return {
      heading: selectedTask.heading,
      subHeading: selectedTask.subHeading || selectedTask.description,
      expiresDate: new Date(selectedTask.expiresAt).toLocaleDateString(undefined, { dateStyle: 'medium' }),
      progressText:
        selectedTask.progress && selectedTask.progress.progressTarget > 0
          ? taskProgressText(selectedTask)
          : done
            ? 'Done'
            : expired
              ? 'Expired'
              : '—',
      progressPercent: done ? 100 : taskProgressPercent(selectedTask),
      done,
      expired,
    };
  }, [selectedTask]);

  const onTierPress = useCallback(
    (tier: RewardTier) => {
      const us = wallet?.unlockSilver ?? false;
      const ug = wallet?.unlockGold ?? false;
      if (tier === 'silver' && !us) {
        setLockedTier('silver');
        setTierModalOpen(true);
        return;
      }
      if (tier === 'gold' && !ug) {
        setLockedTier('gold');
        setTierModalOpen(true);
      }
    },
    [wallet],
  );

  const handleScan = useCallback(() => {
    if (!accessMessage) {
      navigation.navigate('rewards-receipt-scan', { rewardsTier: activeTier });
    }
  }, [accessMessage, activeTier, navigation]);

  if (loading && !refreshing && wallet === null && !accessMessage) {
    return <RewardsScreenSkeleton />;
  }

  return (
    <View style={{ flex: 1 }}>
      <RewardsFigmaMain
        wallet={wallet}
        tasks={tasks}
        loading={loading}
        refreshing={refreshing}
        accessMessage={accessMessage}
        onRefresh={onRefresh}
        onHelp={openRewardsInfo}
        onScan={handleScan}
        onSavedReceipts={() => navigation.navigate('digital-receipts')}
        onTaskPress={openTaskDetail}
        onTierPress={onTierPress}
        onBack={handleBack}
      />

      <RewardsTaskDetailSheet
        u={u}
        visible={taskDetailOpen}
        bottomInset={insets.bottom}
        task={selectedTaskModal}
        onClose={closeTaskDetail}
        onScanPress={() => {
          closeTaskDetail();
          navigation.navigate('rewards-receipt-scan', { rewardsTier: activeTier });
        }}
      />

      <RewardsTierDetailSheet
        u={u}
        visible={tierModalOpen}
        bottomInset={insets.bottom}
        content={tierModalContent}
        onClose={closeTierModal}
        onEarnCoins={() => {
          closeTierModal();
          navigation.navigate('rewards-receipt-scan', { rewardsTier: activeTier });
        }}
        onExclusiveOffers={closeTierModal}
      />

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

export default RewardsScreen;
