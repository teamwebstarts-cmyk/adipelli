import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Sparkles, Info, Camera, Receipt, Lock } from 'lucide-react-native';
import { UserRole } from '@adipeli/shared-types/src/user';
import type { ITask, TaskLevel } from '@adipeli/shared-types/src/task';
import { TASK_LEVELS, normalizeTaskReward } from '@adipeli/shared-types/src/task';
import { styles } from './styles';
import { Header } from '../../components/Header';
import { ReceiptScanModal } from './ReceiptScanModal';
import { session, taskCustomerService, type RewardsWallet } from '../../services';

const tierLabels: Record<TaskLevel, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
};

function formatCash(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

const RewardsScreen = () => {
  const navigation = useNavigation();
  const [tier, setTier] = useState<TaskLevel>('bronze');
  const [wallet, setWallet] = useState<RewardsWallet | null>(null);
  const [tasks, setTasks] = useState<ITask[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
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

  const infoPress = () => {
    Alert.alert(
      'Rewards & Offers',
      'Tabs show your cashback balance per tier. Silver unlocks after $400 in rewards receipt spend this month (UTC); Gold after $800. When you unlock a tier, earlier balances roll up. Cashback is once per UTC day per tier when you hit that tier’s daily bar: Bronze 0.8% of the day’s total after 10 receipts or $200; Silver 1% after 15 receipts or $300; Gold 1.2% after 20 receipts or $400. Tasks are the same on every tab — only the balance and scan tier change.'
    );
  };

  const onTierPress = (t: TaskLevel) => {
    const us = wallet?.unlockSilver ?? false;
    const ug = wallet?.unlockGold ?? false;
    if (t === 'silver' && !us) {
      Alert.alert(
        'Silver locked',
        'Spend $400 on rewards receipt scans this calendar month (UTC) to unlock Silver. Your bronze cashback moves to Silver when it opens.'
      );
      return;
    }
    if (t === 'gold' && !ug) {
      Alert.alert(
        'Gold locked',
        'Spend $800 on rewards receipt scans this calendar month (UTC) to unlock Gold. Lower-tier balances roll up when Gold opens.'
      );
      return;
    }
    setTier(t);
  };

  return (
    <View style={styles.container}>
      <Header
        title="Rewards & Offers"
        icon={Sparkles}
        rightElement={
          <TouchableOpacity
            onPress={infoPress}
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
        <View style={styles.tabContainer}>
          {TASK_LEVELS.map((t) => {
            const locked =
              (t === 'silver' && !(wallet?.unlockSilver ?? false)) || (t === 'gold' && !(wallet?.unlockGold ?? false));
            const active = tier === t && !locked;
            return (
              <TouchableOpacity
                key={t}
                style={[styles.tab, active && styles.tabActive, locked && styles.tabLocked]}
                onPress={() => onTierPress(t)}
                activeOpacity={0.85}
              >
                <View style={styles.tabInner}>
                  {locked ? <Lock size={14} color="#9CA3AF" strokeWidth={2.4} /> : null}
                  <Text style={[styles.tabText, active && styles.tabTextActive, locked && styles.tabTextMuted]}>
                    {tierLabels[t]}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {accessMessage ? (
          <View style={styles.guestBanner}>
            <Text style={styles.guestBannerText}>{accessMessage}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.navToDigitalBtn}
          onPress={() => navigation.navigate('digital-receipts' as never)}
          activeOpacity={0.9}
        >
          <Receipt size={20} color="#166534" strokeWidth={2.2} />
          <Text style={styles.navToDigitalLabel}>Digital receipts</Text>
        </TouchableOpacity>

        <View style={styles.cashbackRow}>
          <View style={styles.cashbackCard}>
            <Text style={styles.cashbackLabel}>Cash back</Text>
            {loading && !wallet ? (
              <ActivityIndicator color="#166534" style={{ marginTop: 8 }} />
            ) : (
              <Text style={styles.cashbackValue}>{formatCash(cashbackForTier)}</Text>
            )}
          </View>
          <TouchableOpacity
            style={[styles.scanReceiptBtn, !canUseRewards && styles.scanReceiptBtnDisabled]}
            onPress={() => canUseRewards && setScanOpen(true)}
            activeOpacity={0.9}
            disabled={!canUseRewards}
          >
            <Camera size={20} color={canUseRewards ? '#fff' : '#9CA3AF'} strokeWidth={2.2} />
            <Text style={[styles.scanReceiptLabel, !canUseRewards && styles.scanReceiptLabelDisabled]}>Scan receipt</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.tasksSectionTitle}>Tasks</Text>

        {loading ? (
          <View style={styles.tasksLoading}>
            <ActivityIndicator size="small" color="#166534" />
          </View>
        ) : tasks.length === 0 ? (
          <View style={styles.emptyTasks}>
            <Text style={styles.emptyTasksText}>No active tasks right now.</Text>
          </View>
        ) : (
          <View style={styles.taskList}>
            {tasks.map((task) => (
              <View key={String(task._id)} style={styles.taskCard}>
                {task.image ? (
                  <Image source={{ uri: task.image }} style={styles.taskCardImage} resizeMode="cover" />
                ) : null}
                <View style={styles.taskCardBody}>
                  <Text style={styles.taskHeading}>{task.heading}</Text>
                  {task.subHeading ? <Text style={styles.taskSubHeading}>{task.subHeading}</Text> : null}
                  <Text style={styles.taskReward}>{normalizeTaskReward(task.reward)}</Text>
                  <Text style={styles.taskExpires}>
                    Expires {new Date(task.expiresAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  </Text>
                  {task.badge ? (
                    <View style={styles.badgeRow}>
                      <Text style={styles.badgePill}>{task.badge.toUpperCase()}</Text>
                    </View>
                  ) : null}
                  {task.storeTypeTags && task.storeTypeTags.length > 0 ? (
                    <View style={styles.tagsRow}>
                      {task.storeTypeTags.map((tag) => (
                        <Text key={tag} style={styles.tagChip}>
                          {tag.replace(/_/g, ' ')}
                        </Text>
                      ))}
                    </View>
                  ) : null}
                  <Text style={styles.taskDescription} numberOfLines={4}>
                    {task.description}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <ReceiptScanModal
        visible={scanOpen}
        rewardsTier={tier}
        onClose={() => setScanOpen(false)}
        onCompleted={() => {
          void refresh();
        }}
      />
    </View>
  );
};

export default RewardsScreen;
