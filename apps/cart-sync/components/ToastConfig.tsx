import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BaseToast, ErrorToast, BaseToastProps } from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';

export const toastConfig = {
  success: (props: BaseToastProps) => (
    <View style={styles.successToast}>
      <View style={styles.iconContainer}>
        <View style={styles.successIconBg}>
          <Ionicons name="checkmark-circle" size={28} color="#FFFFFF" />
        </View>
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.successTitle} numberOfLines={1}>
          {props.text1}
        </Text>
        {props.text2 && (
          <Text style={styles.successSubtitle} numberOfLines={2}>
            {props.text2}
          </Text>
        )}
      </View>
    </View>
  ),
  error: (props: BaseToastProps) => (
    <View style={styles.errorToast}>
      <View style={styles.iconContainer}>
        <View style={styles.errorIconBg}>
          <Ionicons name="close-circle" size={28} color="#FFFFFF" />
        </View>
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.errorTitle} numberOfLines={1}>
          {props.text1}
        </Text>
        {props.text2 && (
          <Text style={styles.errorSubtitle} numberOfLines={2}>
            {props.text2}
          </Text>
        )}
      </View>
    </View>
  ),
  info: (props: BaseToastProps) => (
    <View style={styles.infoToast}>
      <View style={styles.iconContainer}>
        <View style={styles.infoIconBg}>
          <Ionicons name="information-circle" size={28} color="#FFFFFF" />
        </View>
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.infoTitle} numberOfLines={1}>
          {props.text1}
        </Text>
        {props.text2 && (
          <Text style={styles.infoSubtitle} numberOfLines={2}>
            {props.text2}
          </Text>
        )}
      </View>
    </View>
  ),
};

const styles = StyleSheet.create({
  // Success Toast
  successToast: {
    width: '90%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  successIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  successSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
    lineHeight: 18,
  },
  
  // Error Toast
  errorToast: {
    width: '90%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  errorIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  errorSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
    lineHeight: 18,
  },
  
  // Info Toast
  infoToast: {
    width: '90%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#8B5CF6',
  },
  infoIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  infoSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
    lineHeight: 18,
  },

  // Common
  iconContainer: {
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
  },
});

