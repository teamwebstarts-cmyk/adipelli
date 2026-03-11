import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Linking,
} from 'react-native';
import { ArrowLeft, Mail, MessageSquare, Clock, AlertTriangle, Briefcase } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from './styles';

const ContactSupportScreen = () => {
  const navigation = useNavigation();

  const handleEmailPress = () => {
    Linking.openURL('mailto:findsupport@adipelli.com');
  };

  const handleBusinessEmailPress = () => {
    Linking.openURL('mailto:support@adipelli.com');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      <View style={styles.headerBg}>
        <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
        <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
        <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <ArrowLeft size={22} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Contact Support</Text>
            <Text style={styles.headerSubtitle}>We're here to help</Text>
          </View>
          <View style={styles.headerRight} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Intro Card */}
        <View style={styles.card}>
          <Text style={styles.cardBody}>
            If you need help using FIND, our support team is here to assist you.
          </Text>
        </View>

        {/* Email Support */}
        <Text style={styles.sectionTitle}>Email Support</Text>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconContainer}>
              <Mail size={20} color="#166534" />
            </View>
            <Text style={styles.cardTitle}>Email Support</Text>
          </View>
          <Text style={styles.cardBody}>
            You can contact us anytime by email.
          </Text>
          <TouchableOpacity onPress={handleEmailPress} activeOpacity={0.7}>
            <Text style={styles.emailLink}>findsupport@adipelli.com</Text>
          </TouchableOpacity>
          <Text style={[styles.cardBody, { marginTop: 12 }]}>
            Please include the following information when contacting support:
          </Text>
          <View style={styles.bulletList}>
            <Text style={styles.bulletItem}>• Your name</Text>
            <Text style={styles.bulletItem}>• Email associated with your account</Text>
            <Text style={styles.bulletItem}>• Description of the issue</Text>
            <Text style={styles.bulletItem}>• Screenshots (if possible)</Text>
          </View>
          <Text style={[styles.cardBody, { marginTop: 8, fontStyle: 'italic' }]}>
            This helps us resolve your issue faster.
          </Text>
        </View>

        {/* In-App Support */}
        <Text style={styles.sectionTitle}>In-App Support</Text>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconContainer}>
              <MessageSquare size={20} color="#166534" />
            </View>
            <Text style={styles.cardTitle}>In-App Support</Text>
          </View>
          <Text style={styles.cardBody}>
            You can also reach support directly inside the app.
          </Text>
          <View style={styles.stepsList}>
            <Text style={styles.stepItem}>1. Open the app</Text>
            <Text style={styles.stepItem}>2. Go to Settings</Text>
            <Text style={styles.stepItem}>3. Tap Help & Support</Text>
            <Text style={styles.stepItem}>4. Select Contact Support</Text>
          </View>
        </View>

        {/* Response Time */}
        <Text style={styles.sectionTitle}>Response Time</Text>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconContainer}>
              <Clock size={20} color="#166534" />
            </View>
            <Text style={styles.cardTitle}>Response Time</Text>
          </View>
          <Text style={styles.cardBody}>
            We usually respond within 24–48 hours.
          </Text>
        </View>

        {/* Report a Problem */}
        <Text style={styles.sectionTitle}>Report a Problem</Text>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconContainer}>
              <AlertTriangle size={20} color="#166534" />
            </View>
            <Text style={styles.cardTitle}>Report a Problem</Text>
          </View>
          <Text style={styles.cardBody}>
            If you find incorrect product or store information, you can report it directly from the app.
          </Text>
          <View style={styles.stepsList}>
            <Text style={styles.stepItem}>1. Open the product or store page</Text>
            <Text style={styles.stepItem}>2. Tap Report Issue</Text>
            <Text style={styles.stepItem}>3. Submit your feedback</Text>
          </View>
        </View>

        {/* Business & Partnerships */}
        <Text style={styles.sectionTitle}>Business & Partnerships</Text>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconContainer}>
              <Briefcase size={20} color="#166534" />
            </View>
            <Text style={styles.cardTitle}>Business & Partnerships</Text>
          </View>
          <Text style={styles.cardBody}>
            For business inquiries or partnerships, contact:
          </Text>
          <TouchableOpacity onPress={handleBusinessEmailPress} activeOpacity={0.7}>
            <Text style={styles.emailLink}>support@adipelli.com</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default ContactSupportScreen;
