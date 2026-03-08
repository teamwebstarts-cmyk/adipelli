import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Linking,
} from 'react-native';
import { ChevronLeft, Mail, Smartphone, Clock, AlertTriangle, Briefcase } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from './styles';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;

const SUPPORT_EMAIL = 'findsupport@adipelli.com';
const BUSINESS_EMAIL = 'support@adipelli.com';

const ContactSupportScreen = () => {
  const navigation = useNavigation();

  const handleEmailPress = (email: string) => {
    Linking.openURL(`mailto:${email}`);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      <View style={styles.header}>
        <View style={styles.headerPattern}>
          <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
          <View
            style={[
              styles.headerCircle,
              { bottom: -20, right: 50, width: 80, height: 80 },
            ]}
          />
        </View>
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <ChevronLeft
              size={isSmallScreen ? 20 : 24}
              color="#FFFFFF"
              strokeWidth={2.5}
            />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Contact Support</Text>
            <Text style={styles.headerSubtitle}>We're here to help</Text>
          </View>
          <View style={styles.placeholder} />
        </View>
      </View>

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
