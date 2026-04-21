import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Linking,
} from 'react-native';
import { Mail, Smartphone, Clock, AlertTriangle, Briefcase } from 'lucide-react-native';
import { SettingsFlowHeader } from '../../components/SettingsFlowHeader';
import { styles } from './styles';

const SUPPORT_EMAIL = 'findsupport@adipelli.com';
const BUSINESS_EMAIL = 'support@adipelli.com';

const ContactSupportScreen = () => {
  const handleEmailPress = (email: string) => {
    Linking.openURL(`mailto:${email}`);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      <SettingsFlowHeader title="Contact Support" subtitle="We're here to help" />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Intro */}
        <View style={styles.section}>
          <View style={styles.card}>
            <Text style={styles.cardBody}>
              If you need help using Link Stores, our support team is here to assist you.
            </Text>
          </View>
        </View>

        {/* Email Support */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Email Support</Text>
          <View style={styles.card}>
            <View style={styles.cardIconRow}>
              <View style={styles.iconContainer}>
                <Mail size={20} color="#166534" strokeWidth={2} />
              </View>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>You can contact us anytime by email</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => handleEmailPress(SUPPORT_EMAIL)}>
              <Text style={styles.emailLink}>{SUPPORT_EMAIL}</Text>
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
            <Text style={[styles.cardBody, { marginTop: 8 }]}>
              This helps us resolve your issue faster.
            </Text>
          </View>
        </View>

        {/* In-App Support */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>In-App Support</Text>
          <View style={styles.card}>
            <View style={styles.cardIconRow}>
              <View style={styles.iconContainer}>
                <Smartphone size={20} color="#166534" strokeWidth={2} />
              </View>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>Reach support directly inside the app</Text>
              </View>
            </View>
            <View style={styles.bulletList}>
              <Text style={styles.bulletItem}>1. Open the app</Text>
              <Text style={styles.bulletItem}>2. Go to Settings</Text>
              <Text style={styles.bulletItem}>3. Tap Help & Support</Text>
              <Text style={styles.bulletItem}>4. Select Contact Support</Text>
            </View>
          </View>
        </View>

        {/* Response Time */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Response Time</Text>
          <View style={styles.card}>
            <View style={styles.cardIconRow}>
              <View style={styles.iconContainer}>
                <Clock size={20} color="#166534" strokeWidth={2} />
              </View>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardBody}>
                  We usually respond within 24–48 hours.
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Report a Problem */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Report a Problem</Text>
          <View style={styles.card}>
            <View style={styles.cardIconRow}>
              <View style={styles.iconContainer}>
                <AlertTriangle size={20} color="#166534" strokeWidth={2} />
              </View>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>Report incorrect information</Text>
              </View>
            </View>
            <Text style={[styles.cardBody, { marginTop: 8 }]}>
              If you find incorrect product or store information, you can report it directly from the app.
            </Text>
            <View style={styles.bulletList}>
              <Text style={styles.bulletItem}>1. Open the product or store page</Text>
              <Text style={styles.bulletItem}>2. Tap Report Issue</Text>
              <Text style={styles.bulletItem}>3. Submit your feedback</Text>
            </View>
          </View>
        </View>

        {/* Business & Partnerships */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Business & Partnerships</Text>
          <View style={styles.card}>
            <View style={styles.cardIconRow}>
              <View style={styles.iconContainer}>
                <Briefcase size={20} color="#166534" strokeWidth={2} />
              </View>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>For business inquiries or partnerships</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => handleEmailPress(BUSINESS_EMAIL)}>
              <Text style={styles.emailLink}>{BUSINESS_EMAIL}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

export default ContactSupportScreen;
