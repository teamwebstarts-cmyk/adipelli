import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from './styles';

const PRIVACY_SECTIONS: { title: string; body: string | string[] }[] = [
  {
    title: 'Privacy Policy',
    body: 'Last Updated: March 2026\n\nWelcome to FIND. Your privacy is important to us. This Privacy Policy explains how we collect, use, and protect your information when you use our mobile applications.',
  },
  {
    title: '1. Information We Collect',
    body: 'We may collect the following types of information:',
  },
  {
    title: 'Personal Information',
    body: 'When you create an account, we may collect: Name, Email address, Phone number.',
  },
  {
    title: 'Location Information',
    body: [
      'Our apps may collect your device location to help you:',
      'Discover nearby convenience stores',
      'Find deals and offers close to you',
      'Location data is only used while using the app and to improve user experience.',
    ],
  },
  {
    title: 'Device Information',
    body: [
      'We may collect:',
      'Device type',
      'Operating system',
      'App usage data',
      'This helps us improve app performance and fix technical issues.',
    ],
  },
  {
    title: '2. How We Use Your Information',
    body: [
      'We use the collected information to:',
      'Provide nearby store listings',
      'Show deals and loyalty rewards',
      'Improve app functionality',
      'Send important notifications related to the service',
      'Prevent fraud and ensure security',
      'We do not sell your personal data to third parties.',
    ],
  },
  {
    title: '3. Sharing Information',
    body: [
      'We may share limited information with:',
      'Store Partners',
      'Participating convenience stores may receive necessary information to provide rewards or promotions.',
      'Service Providers',
      'We may use trusted third-party services for: SMS verification, Cloud storage, App analytics. These providers only access data required to perform their services.',
    ],
  },
  {
    title: '4. Data Security',
    body: 'We take reasonable steps to protect your information using industry-standard security measures. However, no system is completely secure, and we cannot guarantee absolute security.',
  },
  {
    title: "5. Children's Privacy",
    body: 'Our apps are not intended for users under the age of 13. We do not knowingly collect personal information from children.',
  },
  {
    title: '6. Your Privacy Rights',
    body: [
      'You may:',
      'Request deletion of your account',
      'Update your personal information',
      'Contact us about data concerns',
      'To do this, please contact us using the information below.',
    ],
  },
  {
    title: '7. Changes to This Policy',
    body: 'We may update this Privacy Policy from time to time. Updates will be posted within the app or on our website.',
  },
  {
    title: '8. Contact Us',
    body: 'If you have questions about this Privacy Policy, please contact us:\n\nEmail: findsupport@adipelli.com\nCompany: FIND\nLocation: United States',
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
          const displayLine =
            line.match(/^[•\-]\s*/) ? line : isIntro ? line : `• ${line}`;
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
            <Text style={styles.headerTitle}>Privacy Policy</Text>
            <Text style={styles.headerSubtitle}>Your data & privacy</Text>
          </View>
          <View style={styles.headerRight} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.sectionTitle}>Privacy</Text>
        {PRIVACY_SECTIONS.map((section, index) => (
          <View key={index} style={styles.card}>
            <Text style={styles.cardTitle}>{section.title}</Text>
            {renderBody(section.body)}
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

export default PrivacyPolicyScreen;
