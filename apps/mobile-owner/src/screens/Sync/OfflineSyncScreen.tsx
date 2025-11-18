import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SyncItem } from '../../types/product';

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

  const handleGoOnline = () => {
    setIsOnline(true);
    setIsSyncing(true);
    
    // Simulate sync process
    let progress = 0;
    const interval = setInterval(() => {
      progress += 25;
      setSyncProgress(progress);
      
      // Update sync items
      setSyncItems(prevItems =>
        prevItems.map((item, index) => {
          const completedCount = Math.floor(progress / 25);
          if (index < completedCount) {
            return { ...item, status: 'completed' };
          } else if (index === completedCount) {
            return { ...item, status: 'syncing' };
          }
          return item;
        })
      );
      
      if (progress >= 100) {
        clearInterval(interval);
        setIsSyncing(false);
      }
    }, 1000);
  };

  const handleGoOffline = () => {
    setIsOnline(false);
    setSyncProgress(0);
    setIsSyncing(false);
    setSyncItems(prevItems =>
      prevItems.map(item => ({ ...item, status: 'pending' }))
    );
  };

  const getStatusIcon = (status: SyncItem['status']) => {
    switch (status) {
      case 'completed':
        return <Ionicons name="checkmark-circle" size={24} color="#10B981" />;
      case 'syncing':
        return <Ionicons name="sync" size={24} color="#7C3AED" />;
      case 'error':
        return <Ionicons name="alert-circle" size={24} color="#EF4444" />;
      default:
        return <Ionicons name="ellipse-outline" size={24} color="#9CA3AF" />;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Sync Status</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Card */}
        <View style={styles.statusCard}>
          <View style={[styles.statusIcon, { backgroundColor: isOnline ? '#D1FAE5' : '#FEE2E2' }]}>
            <Ionicons 
              name={isOnline ? "wifi" : "wifi-off"} 
              size={32} 
              color={isOnline ? "#10B981" : "#EF4444"} 
            />
          </View>
          <Text style={styles.statusTitle}>
            {isOnline ? 'Online' : 'Offline Mode'}
          </Text>
          <Text style={styles.statusDescription}>
            {isOnline 
              ? 'All data is synced with the cloud'
              : 'Working offline. Your data will sync when you go online'}
          </Text>
        </View>

        {/* Sync Progress */}
        {isSyncing && (
          <View style={styles.progressCard}>
            <Text style={styles.progressTitle}>Syncing...</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${syncProgress}%` }]} />
            </View>
            <Text style={styles.progressText}>{syncProgress}% Complete</Text>
          </View>
        )}

        {/* Sync Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Status</Text>
          {syncItems.map((item) => (
            <View key={item.id} style={styles.syncItem}>
              {getStatusIcon(item.status)}
              <View style={styles.syncItemInfo}>
                <Text style={styles.syncItemName}>{item.name}</Text>
                <Text style={styles.syncItemStatus}>
                  {item.status === 'completed' ? 'Synced' :
                   item.status === 'syncing' ? 'Syncing...' :
                   item.status === 'error' ? 'Error' : 'Pending'}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          {!isOnline ? (
            <TouchableOpacity 
              style={[styles.actionButton, styles.primaryButton]}
              onPress={handleGoOnline}
              disabled={isSyncing}
            >
              <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Go Online & Sync</Text>
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity 
                style={[styles.actionButton, styles.outlineButton]}
                onPress={handleGoOffline}
                disabled={isSyncing}
              >
                <Ionicons name="cloud-offline-outline" size={20} color="#7C3AED" />
                <Text style={styles.outlineButtonText}>Go Offline</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.actionButton, styles.primaryButton]}
                onPress={handleGoOnline}
                disabled={isSyncing}
              >
                <Ionicons name="refresh-outline" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Sync Now</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Info Section */}
        <View style={styles.infoCard}>
          <Ionicons name="information-circle-outline" size={24} color="#7C3AED" />
          <View style={styles.infoText}>
            <Text style={styles.infoTitle}>About Offline Mode</Text>
            <Text style={styles.infoDescription}>
              When offline, you can still view products and manage inventory. 
              Changes will automatically sync when you reconnect.
            </Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statusIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  statusDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#7C3AED',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'right',
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  syncItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  syncItemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  syncItemName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 2,
  },
  syncItemStatus: {
    fontSize: 13,
    color: '#6B7280',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#7C3AED',
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#7C3AED',
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  outlineButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#7C3AED',
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#F3E8FF',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6D28D9',
    marginBottom: 4,
  },
  infoDescription: {
    fontSize: 13,
    color: '#7C3AED',
    lineHeight: 18,
  },
});

export default OfflineSyncScreen;

