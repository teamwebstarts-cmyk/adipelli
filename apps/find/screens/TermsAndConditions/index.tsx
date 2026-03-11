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

const getLastUpdated = () =>
  new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

const TERMS_SECTIONS: { title: string; body: string | string[] }[] = [
  {
    title: 'Terms and Conditions',
    body: `Last Updated: ${getLastUpdated()}\n\nWelcome to FIND. These Terms and Conditions govern your use of our mobile applications, services, and platform. By accessing or using our apps, you agree to be bound by these Terms.\n\nIf you do not agree with any part of these terms, please do not use our apps.`,
  },
  {
    title: '1. Description of Services',
    body: [
      'FIND App',
      'FIND helps users locate products available in nearby convenience stores, view store details, discover deals, and navigate to stores.',
    ],
  },
  {
    title: '2. User Accounts',
    body: [
      'To access some features, users may need to create an account.',
      'Users agree to:',
      'Provide accurate information',
      'Keep login credentials secure',
      'Be responsible for all activity under their account',
      'We reserve the right to suspend or terminate accounts that violate these terms.',
    ],
  },
  {
    title: '4. Product Information',
    body: [
      'Product availability, pricing, and stock information shown in the apps are provided by participating stores.',
      'We do not guarantee that:',
      'Products will always be available',
      'Prices will remain accurate',
      'Stock levels are updated in real time',
      'Users should confirm product availability directly with the store if necessary.',
    ],
  },
  {
    title: '5. Location Services',
    body: 'FIND may use your device location to show nearby stores and products. Users may disable location services at any time in their device settings, though some features may not function properly without location access.',
  },
  {
    title: '6. Acceptable Use',
    body: [
      'Users agree not to:',
      'Use the apps for illegal activities',
      'Attempt to hack, disrupt, or damage the platform',
      'Upload false or misleading information',
      'Use automated systems to access the service without permission',
      'Violation of these rules may result in account suspension or termination.',
    ],
  },
  {
    title: '7. Intellectual Property',
    body: [
      'All content in the apps, including:',
      'Logos',
      'Design',
      'Software',
      'Branding',
      'Features',
      'are the property of FIND and are protected by intellectual property laws.',
      'Users may not copy, distribute, or reproduce any part of the apps without permission.',
    ],
  },
  {
    title: '8. Third-Party Services',
    body: [
      'The apps may integrate with third-party services such as:',
      'Map and navigation services',
      'Analytics tools',
      'Cloud infrastructure providers',
      'We are not responsible for the policies or actions of third-party services.',
    ],
  },
  {
    title: '9. Limitation of Liability',
    body: [
      'FIND is provided "as is" without warranties of any kind.',
      'We are not responsible for:',
      'Errors in store information',
      'Product availability issues',
      'Store transactions between users and stores',
      'Any damages resulting from the use of the apps',
    ],
  },
  {
    title: '10. Account Termination',
    body: [
      'We may suspend or terminate access to the apps if users:',
      'Violate these Terms',
      'Abuse the platform',
      'Provide fraudulent information',
      'Users may also request account deletion at any time.',
    ],
  },
  {
    title: '11. Changes to the Terms',
    body: 'We may update these Terms from time to time. Updates will be posted in the app or on our website. Continued use of the apps after updates means you accept the revised Terms.',
  },
];

const TermsAndConditionsScreen = () => {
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
            <Text style={styles.headerTitle}>Terms & Conditions</Text>
            <Text style={styles.headerSubtitle}>Legal Information</Text>
          </View>
          <View style={styles.headerRight} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.sectionTitle}>Legal</Text>
        {TERMS_SECTIONS.map((section, index) => (
          <View key={index} style={styles.card}>
            <Text style={styles.cardTitle}>{section.title}</Text>
            {renderBody(section.body)}
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

export default TermsAndConditionsScreen;
