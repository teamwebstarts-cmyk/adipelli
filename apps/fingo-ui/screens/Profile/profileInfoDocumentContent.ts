export type InfoBulletBlock = {
  type: 'bullets';
  intro?: string;
  items: readonly string[];
  footer?: string;
};

export type InfoParagraphBlock = {
  type: 'paragraph';
  text: string;
};

export type InfoParagraphsBlock = {
  type: 'paragraphs';
  lines: readonly string[];
};

export type InfoSectionBlock = {
  type: 'section';
  title: string;
  subtitle?: string;
  body?: string;
  blocks?: readonly (InfoBulletBlock | InfoParagraphBlock | InfoParagraphsBlock)[];
};

export type InfoLinkBlock = {
  type: 'link';
  text: string;
};

export type InfoOrangeBulletsBlock = {
  type: 'orangeBullets';
  items: readonly string[];
};

export type InfoContentBlock =
  | InfoSectionBlock
  | InfoBulletBlock
  | InfoParagraphBlock
  | InfoParagraphsBlock
  | InfoLinkBlock
  | InfoOrangeBulletsBlock;

export type ProfileInfoDocumentConfig = {
  screenTitle: string;
  subtitle: string;
  cardTitle: string;
  lastUpdated?: string;
  blocks: readonly InfoContentBlock[];
};

const SHARED_SECTIONS: readonly InfoContentBlock[] = [
  {
    type: 'section',
    title: 'Description of Services',
    subtitle: 'FIND App',
    body: 'FIND helps users locate products available in nearby convenience stores, view store details, discover deals, and navigate to stores.',
  },
  {
    type: 'section',
    title: 'User Accounts',
    body: 'To access some features, users may need to create an account.',
    blocks: [
      {
        type: 'bullets',
        intro: 'Users agree to:',
        items: [
          'Provide accurate information',
          'Keep login credentials secure',
          'Be responsible for all activity under their account',
        ],
        footer:
          'We reserve the right to suspend or terminate accounts that violate these terms.',
      },
    ],
  },
  {
    type: 'section',
    title: 'Product Information',
    blocks: [
      {
        type: 'paragraphs',
        lines: [
          'Product availability, pricing, and stock information shown in the apps are provided by participating stores.',
        ],
      },
      {
        type: 'bullets',
        intro: 'We do not guarantee that:',
        items: [
          'Products will always be available',
          'Prices will remain accurate',
          'Stock levels are updated in real time',
        ],
        footer:
          'Users should confirm product availability directly with the store if necessary.',
      },
    ],
  },
  {
    type: 'section',
    title: 'Location Services',
    body: 'FIND may use your device location to show nearby stores and products. Users may disable location services at any time in their device settings, though some features may not function properly without location access.',
  },
  {
    type: 'section',
    title: 'Acceptable Use',
    blocks: [
      {
        type: 'bullets',
        intro: 'Users agree not to:',
        items: [
          'Use the apps for illegal activities',
          'Attempt to hack, disrupt, or damage the platform',
          'Upload false or misleading information',
          'Use automated systems to access the service without permission',
        ],
        footer:
          'Violation of these rules may result in account suspension or termination.',
      },
    ],
  },
  {
    type: 'section',
    title: 'Intellectual Property',
    blocks: [
      {
        type: 'bullets',
        intro: 'All content in the apps, including:',
        items: ['Logos', 'Design', 'Software', 'Branding'],
      },
    ],
  },
];

export const TERMS_DOCUMENT: ProfileInfoDocumentConfig = {
  screenTitle: 'Terms & Conditions',
  subtitle: 'Legal Information',
  cardTitle: 'Terms and conditions',
  lastUpdated: 'Last Updated: May 20, 2026',
  blocks: [
    {
      type: 'paragraphs',
      lines: [
        'Welcome to FIND. These Terms and Conditions govern your use of our mobile applications, services, and platform. By accessing or using our apps, you agree to be bound by these Terms.',
        'If you do not agree with any part of these terms, please do not use our apps.',
      ],
    },
    ...SHARED_SECTIONS,
  ],
};

export const PRIVACY_DOCUMENT: ProfileInfoDocumentConfig = {
  screenTitle: 'Privacy Policy',
  subtitle: 'Your Data & Privacy',
  cardTitle: 'Privacy Policy',
  lastUpdated: 'Last Updated: May 20, 2026',
  blocks: [
    {
      type: 'paragraphs',
      lines: [
        'Welcome to FIND. This Privacy Policy explains how we collect, use, store, and protect your information when you use our mobile applications, services, and platform.',
        'By using our apps, you agree to the practices described in this policy.',
      ],
    },
    {
      type: 'section',
      title: 'Information We Collect',
      blocks: [
        {
          type: 'bullets',
          items: [
            'Account information such as name and email',
            'Location data to show nearby stores and deals',
            'Usage data to improve app performance and features',
          ],
        },
      ],
    },
    {
      type: 'section',
      title: 'How We Use Information',
      blocks: [
        {
          type: 'bullets',
          items: [
            'Provide and personalize app features',
            'Show relevant stores, products, and offers',
            'Improve security, support, and product quality',
          ],
        },
      ],
    },
    ...SHARED_SECTIONS,
  ],
};

export const HELP_CENTER_DOCUMENT: ProfileInfoDocumentConfig = {
  screenTitle: 'Help Center',
  subtitle: 'Frequently Asked Questions',
  cardTitle: 'Help Center',
  lastUpdated: 'Last Updated: May 20, 2026',
  blocks: [
    {
      type: 'section',
      title: 'Getting Started',
      body: 'Download the FIND app, create an account, and allow location access to discover stores and deals near you.',
    },
    {
      type: 'section',
      title: 'Finding Products',
      body: 'Search for products or browse categories to see which nearby stores carry the items you need.',
    },
    {
      type: 'section',
      title: 'Deals & Rewards',
      body: 'Activate offers before purchase and follow each deal’s terms. Points and rewards may take time to appear in your account.',
    },
    {
      type: 'section',
      title: 'Account Help',
      blocks: [
        {
          type: 'bullets',
          items: [
            'Update profile details from Settings',
            'Reset your password from the sign-in screen',
            'Contact support if you cannot access your account',
          ],
        },
      ],
    },
    ...SHARED_SECTIONS,
  ],
};

export const CONTACT_SUPPORT_DOCUMENT: ProfileInfoDocumentConfig = {
  screenTitle: 'Contact Support',
  subtitle: 'We’re here to help',
  cardTitle: 'Email Support',
  blocks: [
    {
      type: 'paragraph',
      text: 'You can contact us anytime by email.',
    },
    {
      type: 'link',
      text: 'Findsupport@adipelli.com',
    },
    {
      type: 'paragraphs',
      lines: [
        'Please include the following information when contacting support:',
      ],
    },
    {
      type: 'orangeBullets',
      items: [
        'Your name',
        'Email associated with your account',
        'Description of the issue',
        'Screenshots (if possible)',
      ],
    },
    ...SHARED_SECTIONS,
  ],
};
