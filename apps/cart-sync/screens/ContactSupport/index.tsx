import React from 'react';
import { Linking } from 'react-native';

import {
  SettingsFlowBodyText,
  SettingsFlowContentCard,
  SettingsFlowFigmaScreen,
  SettingsFlowLink,
  useSettingsFlowLayout,
} from '../components/SettingsFlowFigmaScreen';

const SUPPORT_EMAIL = 'findsupport@adipelli.com';
const BUSINESS_EMAIL = 'support@adipelli.com';

const SECTIONS: { title: string; body: string | string[]; email?: string }[] = [
  {
    title: 'Get in touch',
    body:
      'If you need help using Link Stores, our support team is here to assist you.',
  },
  {
    title: 'Email Support',
    body: [
      'You can contact us anytime by email.',
      'Please include the following information when contacting support:',
      'Your name',
      'Email associated with your account',
      'Description of the issue',
      'Screenshots (if possible)',
      'This helps us resolve your issue faster.',
    ],
    email: SUPPORT_EMAIL,
  },
  {
    title: 'In-App Support',
    body: [
      'Reach support directly inside the app:',
      'Open the app',
      'Go to Settings',
      'Tap Help Center or Contact Support',
      'Select Contact Support',
    ],
  },
  {
    title: 'Response Time',
    body: 'We usually respond within 24–48 hours.',
  },
  {
    title: 'Report a Problem',
    body: [
      'If you find incorrect product or store information, you can report it directly from the app.',
      'Open the product or store page',
      'Tap Report Issue',
      'Submit your feedback',
    ],
  },
  {
    title: 'Business & Partnerships',
    body: 'For business inquiries or partnerships, contact us by email:',
    email: BUSINESS_EMAIL,
  },
];

const ContactSupportScreen = () => {
  const { sx, contentW, cardGap } = useSettingsFlowLayout();

  const handleEmailPress = (email: string) => {
    Linking.openURL(`mailto:${email}`);
  };

  return (
    <SettingsFlowFigmaScreen
      title="Contact Support"
      subtitle="We're here to help"
      sectionKicker="LINK STORES - SUPPORT"
    >
      {SECTIONS.map((section, index) => (
        <SettingsFlowContentCard
          key={index}
          sx={sx}
          contentW={contentW}
          title={section.title}
          style={index > 0 ? { marginTop: cardGap } : undefined}
        >
          <SettingsFlowBodyText sx={sx} body={section.body} />
          {section.email ? (
            <SettingsFlowLink
              sx={sx}
              label={section.email}
              onPress={() => handleEmailPress(section.email!)}
            />
          ) : null}
        </SettingsFlowContentCard>
      ))}
    </SettingsFlowFigmaScreen>
  );
};

export default ContactSupportScreen;
