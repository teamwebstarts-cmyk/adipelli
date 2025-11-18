import React, { useState } from 'react';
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
import { useRouter } from 'expo-router';
import { StoreVerificationStatus } from '../../types';

const StoreVerificationScreen: React.FC = () => {
  const [verificationStatus, setVerificationStatus] = useState<StoreVerificationStatus>('pending');
  const [feedbackMessage] = useState(
    'Your business license document is unclear. Please upload a high-quality image showing all details clearly.'
  );
  const router = useRouter();

  const getStatusIcon = () => {
    switch (verificationStatus) {
      case 'pending':
        return { name: 'time-outline' as const, color: '#F59E0B', bgColor: '#FFF4E6' };
      case 'approved':
        return { name: 'checkmark-circle' as const, color: '#10B981', bgColor: '#E8F5E9' };
      case 'rejected':
        return { name: 'close-circle' as const, color: '#EF4444', bgColor: '#FFEBEE' };
    }
  };

  const getStatusTitle = () => {
    switch (verificationStatus) {
      case 'pending':
        return 'Verification Pending';
      case 'approved':
        return 'Store Approved!';
      case 'rejected':
        return 'Verification Rejected';
    }
  };

  const getStatusDescription = () => {
    switch (verificationStatus) {
      case 'pending':
        return 'Your store verification is currently under review. This process typically takes 24-48 hours. We will notify you once the review is complete.';
      case 'approved':
        return 'Congratulations! Your store has been successfully verified. You can now start selling on our platform.';
      case 'rejected':
        return 'Unfortunately, your store verification was not approved. Please review the feedback below and resubmit your documents.';
    }
  };

  const handleAction = () => {
    if (verificationStatus === 'approved') {
      router.replace('/(main)/(tabs)/home');
    } else if (verificationStatus === 'rejected') {
      router.back();
    }
  };

  const statusIcon = getStatusIcon();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F5FF" />
      
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Verification Status</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.iconContainer}>
          <View style={[styles.statusIcon, { backgroundColor: statusIcon.bgColor }]}>
            <Ionicons name={statusIcon.name} size={48} color={statusIcon.color} />
          </View>
        </View>

        <Text style={styles.statusTitle}>{getStatusTitle()}</Text>
        <Text style={styles.statusDescription}>{getStatusDescription()}</Text>

        {verificationStatus === 'rejected' && (
          <View style={styles.feedbackContainer}>
            <View style={styles.feedbackHeader}>
              <Ionicons name="information-circle" size={20} color="#3B82F6" />
              <Text style={styles.feedbackTitle}>Feedback</Text>
            </View>
            <Text style={styles.feedbackMessage}>{feedbackMessage}</Text>
          </View>
        )}

        <View style={styles.timelineContainer}>
          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, styles.timelineDotActive]} />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineTitle}>Documents Submitted</Text>
              <Text style={styles.timelineDate}>Nov 14, 2025 - 10:30 AM</Text>
            </View>
          </View>

          <View style={styles.timelineLine} />

          <View style={styles.timelineItem}>
            <View
              style={[
                styles.timelineDot,
                verificationStatus !== 'pending' && styles.timelineDotActive,
              ]}
            />
            <View style={styles.timelineContent}>
              <Text
                style={[
                  styles.timelineTitle,
                  verificationStatus === 'pending' && styles.timelineTitleInactive,
                ]}>
                Under Review
              </Text>
              <Text style={styles.timelineDate}>
                {verificationStatus !== 'pending'
                  ? 'Nov 15, 2025 - 02:15 PM'
                  : 'Pending'}
              </Text>
            </View>
          </View>

          <View style={styles.timelineLine} />

          <View style={styles.timelineItem}>
            <View
              style={[
                styles.timelineDot,
                verificationStatus === 'approved' && styles.timelineDotActive,
              ]}
            />
            <View style={styles.timelineContent}>
              <Text
                style={[
                  styles.timelineTitle,
                  verificationStatus !== 'approved' && styles.timelineTitleInactive,
                ]}>
                {verificationStatus === 'approved' ? 'Approved' : 'Final Decision'}
              </Text>
              <Text style={styles.timelineDate}>
                {verificationStatus === 'approved'
                  ? 'Nov 15, 2025 - 04:30 PM'
                  : 'Pending'}
              </Text>
            </View>
          </View>
        </View>

        {/* Demo controls */}
        <View style={styles.demoContainer}>
          <Text style={styles.demoTitle}>Demo: Switch Status</Text>
          <View style={styles.demoButtons}>
            {(['pending', 'approved', 'rejected'] as const).map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.demoButton,
                  verificationStatus === status && styles.demoButtonActive,
                ]}
                onPress={() => setVerificationStatus(status)}>
                <Text style={styles.demoButtonText}>{status}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {(verificationStatus === 'approved' || verificationStatus === 'rejected') && (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              verificationStatus === 'rejected' && styles.actionButtonWarning,
            ]}
            onPress={handleAction}>
            <Text style={styles.actionButtonText}>
              {verificationStatus === 'approved' ? 'Go to Dashboard' : 'Resubmit Documents'}
            </Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5FF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  iconContainer: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 24,
  },
  statusIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  statusDescription: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 32,
    marginBottom: 32,
  },
  feedbackContainer: {
    backgroundColor: '#EFF6FF',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  feedbackTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E40AF',
    marginLeft: 8,
  },
  feedbackMessage: {
    fontSize: 14,
    color: '#1E40AF',
    lineHeight: 20,
  },
  timelineContainer: {
    paddingHorizontal: 40,
    marginBottom: 32,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
    marginRight: 12,
    marginTop: 2,
  },
  timelineDotActive: {
    backgroundColor: '#7C3AED',
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  timelineTitleInactive: {
    color: '#9CA3AF',
  },
  timelineDate: {
    fontSize: 13,
    color: '#6B7280',
  },
  timelineLine: {
    width: 2,
    height: 32,
    backgroundColor: '#E5E7EB',
    marginLeft: 7,
    marginVertical: 4,
  },
  demoContainer: {
    marginHorizontal: 20,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 32,
  },
  demoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
  },
  demoButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  demoButton: {
    flex: 1,
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    alignItems: 'center',
  },
  demoButtonActive: {
    backgroundColor: '#7C3AED',
  },
  demoButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    textTransform: 'capitalize',
  },
  buttonContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  actionButton: {
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionButtonWarning: {
    backgroundColor: '#F59E0B',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default StoreVerificationScreen;

