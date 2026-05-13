import React from 'react';

import {
  SettingsFlowBodyText,
  SettingsFlowContentCard,
  SettingsFlowFigmaScreen,
  useSettingsFlowLayout,
} from '../components/SettingsFlowFigmaScreen';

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
  const { sx, contentW, cardGap } = useSettingsFlowLayout();

  return (
    <SettingsFlowFigmaScreen
      title="Privacy Policy"
      subtitle="Your data protection"
      sectionKicker="LINK STORES - LEGAL"
    >
      {PRIVACY_SECTIONS.map((section, index) => (
        <SettingsFlowContentCard
          key={index}
          sx={sx}
          contentW={contentW}
          title={section.title}
          style={index > 0 ? { marginTop: cardGap } : undefined}
        >
          <SettingsFlowBodyText sx={sx} body={section.body} />
        </SettingsFlowContentCard>
      ))}
    </SettingsFlowFigmaScreen>
  );
};

export default PrivacyPolicyScreen;
