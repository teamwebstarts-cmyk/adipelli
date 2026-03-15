import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
} from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from './styles';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;

const PRIVACY_SECTIONS: { title: string; body: string | string[] }[] = [
  {
    title: 'Introduction',
    body: 'LinkStores ("we", "our", or "us") respects your privacy and is committed to protecting your personal information. This Privacy Policy explains how information is collected, used, and protected when using the LinkStores mobile application.\n\nLinkStores is a platform designed to help convenience store owners connect with customers, manage store information, and increase business through digital tools.',
  },
  {
    title: '1. Information We Collect',
    body: [
      'Account Information: When store owners create an account, we may collect name, business name, email address, phone number, and store address.',
      'Store Information: To help customers discover stores, we may collect store location, store hours, product listings, and promotions or offers.',
      'Device Information: We may collect limited technical information such as device type, operating system, and app performance data. This information helps us improve app functionality.',
    ],
  },
  {
    title: '2. How We Use the Information',
    body: [
      'The information we collect may be used to:',
      'Display store information to customers',
      'Manage store listings and offers',
      'Improve platform performance',
      'Provide customer support',
      'Send important service notifications',
      'We do not sell or rent personal data to third parties.',
    ],
  },
  {
    title: '3. Information Sharing',
    body: [
      'We may share limited information with trusted service providers that help operate our platform, such as:',
      'Cloud hosting services',
      'SMS verification providers',
      'App analytics tools',
      'These partners only access information necessary to perform their services.',
    ],
  },
  {
    title: '4. Data Security',
    body: 'We use reasonable security measures to protect your information from unauthorized access, loss, or misuse. However, no online platform can guarantee complete security.',
  },
  {
    title: '5. Data Retention',
    body: [
      'We retain user information only as long as necessary to operate the service or comply with legal obligations.',
      'Users may request account deletion at any time.',
    ],
  },
  {
    title: '6. Your Rights',
    body: [
      'You may:',
      'Update your account information',
      'Request deletion of your account',
      'Contact us regarding privacy concerns',
    ],
  },
  {
    title: '7. Changes to This Policy',
    body: 'We may update this Privacy Policy from time to time. Any updates will be posted within the app or on our website.',
  },
  {
    title: '8. Contact Information',
    body: [
      'If you have questions about this Privacy Policy, please contact us:',
      'Email: support@linkstores.com',
      'App Name: LinkStores',
      'Location: United States',
    ],
  },
];

const PrivacyPolicyScreen = () => {
  const navigation = useNavigation();

  const renderBody = (body: string | string[]) => {
    if (typeof body === 'string') {
      return body.split('\n\n').map((para, i) => (
        <Text key={i} style={[styles.cardBody, i > 0 && { marginTop: 10 }]}>
          {para}
        </Text>
      ));
    }
    return (
      <View>
        {body.map((line, index) => {
          const isIntro =
            index === 0 &&
            (line.endsWith(':') || (line.endsWith('.') && line.length > 60));
          const displayLine = line.match(/^[•\-]\s*/)
            ? line
            : isIntro
              ? line
              : `• ${line}`;
          return (
            <View key={index} style={index > 0 ? styles.bulletRow : undefined}>
              <Text style={styles.cardBody}>{displayLine}</Text>
            </View>
          );
        })}
      </View>
    );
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
            <Text style={styles.headerTitle}>Privacy Policy</Text>
            <Text style={styles.headerSubtitle}>Your data protection</Text>
          </View>
          <View style={styles.placeholder} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Legal</Text>
          {PRIVACY_SECTIONS.map((section, index) => (
            <View key={index} style={styles.card}>
              <Text style={styles.cardTitle}>{section.title}</Text>
              {renderBody(section.body)}
            </View>
          ))}
        </View>
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

export default PrivacyPolicyScreen;
