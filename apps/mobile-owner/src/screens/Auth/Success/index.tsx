import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { authStyles as styles } from '../styles';

const SuccessScreen: React.FC = () => {
  const router = useRouter();

  const handleContinue = () => {
    router.replace('/(main)/(tabs)/home');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
      
      <View style={styles.successContainer}>
        <View style={styles.successIcon}>
          <Ionicons name="checkmark" size={60} color="#FFFFFF" />
        </View>
        <Text style={styles.successTitle}>Success!</Text>
        <Text style={styles.successSubtitle}>Password reset successfully</Text>
        
        <TouchableOpacity
          style={[styles.primaryButton, styles.successButton]}
          onPress={handleContinue}
          activeOpacity={0.8}
        >
          <Text style={styles.primaryButtonText}>Continue to Dashboard</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default SuccessScreen;

