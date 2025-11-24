import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StoreVerificationStatus } from '../../types';
import { styles } from './styles';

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

export default StoreVerificationScreen;

