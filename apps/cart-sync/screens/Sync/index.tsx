import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SyncItem } from '../../types/product';
import { styles } from './styles';

const OfflineSyncScreen: React.FC = () => {
  const [isOnline, setIsOnline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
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

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    // Refresh sync status - trigger sync if online
    if (isOnline && !isSyncing) {
      handleGoOnline();
    }
    // Simulate refresh delay
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1000);
  }, [isOnline, isSyncing]);

  const getStatusIcon = (status: SyncItem['status']) => {
    switch (status) {
      case 'completed':
        return <Ionicons name="checkmark-circle" size={24} color="#10B981" />;
      case 'syncing':
        return <Ionicons name="sync" size={24} color="#166534" />;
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

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={isRefreshing} 
            onRefresh={onRefresh} 
            colors={['#166534']}
            tintColor="#166534"
          />
        }
      >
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
                <Ionicons name="cloud-offline-outline" size={20} color="#166534" />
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
          <Ionicons name="information-circle-outline" size={24} color="#166534" />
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

export default OfflineSyncScreen;

