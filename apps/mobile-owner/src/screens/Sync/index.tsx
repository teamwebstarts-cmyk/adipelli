import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { Wifi, WifiOff, RefreshCw, Check, AlertCircle } from 'lucide-react-native';
import { styles } from './styles';

const { width } = Dimensions.get('window');

interface SyncItem {
  id: number;
  name: string;
  status: 'pending' | 'completed';
}

const OfflineSyncScreen: React.FC = () => {
  const [isOnline, setIsOnline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncItems, setSyncItems] = useState<SyncItem[]>([
    { id: 1, name: 'Cart items', status: 'pending' },
    { id: 2, name: 'Inventory updates', status: 'pending' },
    { id: 3, name: 'Product details', status: 'pending' },
    { id: 4, name: 'Order history', status: 'pending' },
  ]);

  const pulseAnim = new Animated.Value(1);
  const rotateAnim = new Animated.Value(0);
  const progressAnim = new Animated.Value(0);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    if (isSyncing) {
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        })
      ).start();

      Animated.timing(progressAnim, {
        toValue: syncProgress,
        duration: 500,
        useNativeDriver: false,
      }).start();
    }
  }, [isSyncing, syncProgress]);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const handleGoOnline = () => {
    setIsOnline(true);
    setIsSyncing(true);
    setSyncProgress(0);

    const items = [...syncItems];
    let progress = 0;
    const interval = setInterval(() => {
      progress += 25;
      setSyncProgress(progress);

      const currentIndex = Math.floor(progress / 25) - 1;
      if (currentIndex >= 0 && currentIndex < items.length) {
        items[currentIndex].status = 'completed';
        setSyncItems([...items]);
      }

      if (progress >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          setIsSyncing(false);
        }, 500);
      }
    }, 1200);
  };

  const handleGoOffline = () => {
    setIsOnline(false);
    setIsSyncing(false);
    setSyncProgress(0);
    setSyncItems(syncItems.map(item => ({ ...item, status: 'pending' })));
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Connection Status</Text>
          <Text style={styles.headerSubtitle}>Manage offline & sync</Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {!isOnline && (
          <Animated.View style={[styles.offlineBanner, { transform: [{ scale: pulseAnim }] }]}>
            <View style={styles.bannerIcon}>
              <WifiOff color="#fff" size={20} />
            </View>
            <View style={styles.bannerContent}>
              <Text style={styles.bannerTitle}>You're Offline</Text>
              <Text style={styles.bannerText}>Changes will sync when you're back online</Text>
            </View>
          </Animated.View>
        )}

        {isOnline && !isSyncing && (
          <View style={styles.onlineBanner}>
            <View style={styles.bannerIconOnline}>
              <Wifi color="#fff" size={20} />
            </View>
            <View style={styles.bannerContent}>
              <Text style={styles.bannerTitleOnline}>You're Online</Text>
              <Text style={styles.bannerTextOnline}>All data is up to date</Text>
            </View>
          </View>
        )}

        {isSyncing && (
          <View style={styles.syncCard}>
            <View style={styles.syncHeader}>
              <Animated.View style={{ transform: [{ rotate: spin }] }}>
                <RefreshCw color="#7C3AED" size={28} />
              </Animated.View>
              <Text style={styles.syncTitle}>Syncing your data...</Text>
            </View>

            <Text style={styles.syncMessage}>Syncing your latest cart and inventory updates</Text>

            <View style={styles.progressContainer}>
              <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
            </View>

            <Text style={styles.progressText}>{syncProgress}% Complete</Text>

            <View style={styles.syncItemsList}>
              {syncItems.map(item => (
                <View key={item.id} style={styles.syncItem}>
                  <View
                    style={[
                      styles.syncItemIcon,
                      item.status === 'completed' && styles.syncItemIconCompleted,
                    ]}
                  >
                    {item.status === 'completed' ? (
                      <Check color="#fff" size={14} />
                    ) : (
                      <View style={styles.syncItemDot} />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.syncItemText,
                      item.status === 'completed' && styles.syncItemTextCompleted,
                    ]}
                  >
                    {item.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.infoCard}>
          <View style={styles.infoIconContainer}>
            <AlertCircle color="#7C3AED" size={24} />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Offline Mode</Text>
            <Text style={styles.infoText}>
              You can continue working offline. All your changes will be saved locally and automatically synced when
              you're back online.
            </Text>
          </View>
        </View>

        {!isOnline && (
          <View style={styles.pendingCard}>
            <Text style={styles.pendingTitle}>Pending Changes</Text>
            <View style={styles.pendingList}>
              <View style={styles.pendingItem}>
                <View style={styles.pendingDot} />
                <Text style={styles.pendingText}>3 cart updates</Text>
              </View>
              <View style={styles.pendingItem}>
                <View style={styles.pendingDot} />
                <Text style={styles.pendingText}>2 inventory changes</Text>
              </View>
              <View style={styles.pendingItem}>
                <View style={styles.pendingDot} />
                <Text style={styles.pendingText}>1 product detail edit</Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.demoSection}>
          <Text style={styles.demoTitle}>Demo Controls</Text>
          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={[styles.button, styles.offlineButton]}
              onPress={handleGoOffline}
              disabled={!isOnline && !isSyncing}
            >
              <WifiOff color="#fff" size={20} />
              <Text style={styles.buttonText}>Go Offline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.onlineButton]}
              onPress={handleGoOnline}
              disabled={isOnline || isSyncing}
            >
              <Wifi color="#fff" size={20} />
              <Text style={styles.buttonText}>Go Online & Sync</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default OfflineSyncScreen;

