import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Wifi, WifiOff, RefreshCw, Check, AlertCircle } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const OfflineSyncScreen = () => {
  const [isOnline, setIsOnline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncItems, setSyncItems] = useState([
    { id: 1, name: 'Cart items', status: 'pending' },
    { id: 2, name: 'Inventory updates', status: 'pending' },
    { id: 3, name: 'Product details', status: 'pending' },
    { id: 4, name: 'Order history', status: 'pending' },
  ]);

  const pulseAnim = new Animated.Value(1);
  const rotateAnim = new Animated.Value(0);
  const progressAnim = new Animated.Value(0);

  useEffect(() => {
    // Pulse animation for offline indicator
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
      // Rotate animation for sync icon
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        })
      ).start();

      // Progress animation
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

    // Simulate sync process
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
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Connection Status</Text>
          <Text style={styles.headerSubtitle}>Manage offline & sync</Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Banner */}
        {!isOnline && (
          <Animated.View
            style={[
              styles.offlineBanner,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <View style={styles.bannerIcon}>
              <WifiOff color="#fff" size={20} />
            </View>
            <View style={styles.bannerContent}>
              <Text style={styles.bannerTitle}>You're Offline</Text>
              <Text style={styles.bannerText}>
                Changes will sync when you're back online
              </Text>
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
              <Text style={styles.bannerTextOnline}>
                All data is up to date
              </Text>
            </View>
          </View>
        )}

        {/* Sync Progress Card */}
        {isSyncing && (
          <View style={styles.syncCard}>
            <View style={styles.syncHeader}>
              <Animated.View style={{ transform: [{ rotate: spin }] }}>
                <RefreshCw color="#7C3AED" size={28} />
              </Animated.View>
              <Text style={styles.syncTitle}>Syncing your data...</Text>
            </View>

            <Text style={styles.syncMessage}>
              Syncing your latest cart and inventory updates
            </Text>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <Animated.View
                style={[
                  styles.progressBar,
                  { width: progressWidth },
                ]}
              />
            </View>

            <Text style={styles.progressText}>{syncProgress}% Complete</Text>

            {/* Sync Items List */}
            <View style={styles.syncItemsList}>
              {syncItems.map((item) => (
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

        {/* Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoIconContainer}>
            <AlertCircle color="#7C3AED" size={24} />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Offline Mode</Text>
            <Text style={styles.infoText}>
              You can continue working offline. All your changes will be saved
              locally and automatically synced when you're back online.
            </Text>
          </View>
        </View>

        {/* Pending Changes */}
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

        {/* Demo Controls */}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7FC',
  },
  header: {
    backgroundColor: '#7C3AED',
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    flexDirection: 'column',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  offlineBanner: {
    backgroundColor: '#EF4444',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  onlineBanner: {
    backgroundColor: '#10B981',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  bannerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bannerIconOnline: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bannerContent: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 2,
  },
  bannerTitleOnline: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 2,
  },
  bannerText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 18,
  },
  bannerTextOnline: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  syncCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  syncHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  syncTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginLeft: 12,
  },
  syncMessage: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  progressContainer: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#7C3AED',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7C3AED',
    textAlign: 'center',
    marginBottom: 20,
  },
  syncItemsList: {
    gap: 12,
  },
  syncItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  syncItemIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  syncItemIconCompleted: {
    backgroundColor: '#10B981',
  },
  syncItemDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#9CA3AF',
  },
  syncItemText: {
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '500',
  },
  syncItemTextCompleted: {
    color: '#10B981',
    textDecorationLine: 'line-through',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#7C3AED',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3E8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 6,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  pendingCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  pendingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
  pendingList: {
    gap: 12,
  },
  pendingItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pendingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
    marginRight: 12,
  },
  pendingText: {
    fontSize: 15,
    color: '#4B5563',
    fontWeight: '500',
  },
  demoSection: {
    marginBottom: 40,
  },
  demoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 16,
    textAlign: 'center',
  },
  buttonGroup: {
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 8,
  },
  offlineButton: {
    backgroundColor: '#EF4444',
  },
  onlineButton: {
    backgroundColor: '#10B981',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
})

export default OfflineSyncScreen;
