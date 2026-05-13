import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import {
  SETTINGS_FLOW_COLORS,
  SettingsFlowFigmaScreen,
  contentCardShadow,
  u,
  useSettingsFlowLayout,
} from '../components/SettingsFlowFigmaScreen';

export type FAQBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'bullets'; lines: string[] };

export type FAQItem = {
  question: string;
  blocks: FAQBlock[];
};

export const HELP_CENTER_FAQ_ITEMS: FAQItem[] = [
  {
    question: '1. What is link stores?',
    blocks: [
      {
        type: 'paragraph',
        text:
          'Link Stores is a platform that connects convenience stores and customers in one app. Store owners can manage inventory, promote products, and increase sales, while customers can find nearby stores, deals, and rewards.',
      },
    ],
  },
  {
    question: '2. Who can use Link Stores?',
    blocks: [
      {
        type: 'bullets',
        lines: [
          'Convenience store owners',
          'Gas station stores',
          'Small retail stores',
          'Customers looking for nearby products and deals.',
        ],
      },
    ],
  },
  {
    question: '3. How do i add my store to link stores?',
    blocks: [
      {
        type: 'bullets',
        lines: [
          'Create a store owner account',
          'Go to My Stores',
          'Tap Add Store',
          'Enter store details like name, address, and contact information',
          'Submit for verification',
          'Once approved, your store will appear in the app.',
        ],
      },
    ],
  },
  {
    question: '4. How do I add products to my store?',
    blocks: [
      {
        type: 'bullets',
        lines: [
          'Scan the barcode',
          'Search by UPC or product name',
          'Add products manually',
          'This allows quick inventory management.',
        ],
      },
    ],
  },
  {
    question: '5. Can I track my store inventory?',
    blocks: [
      {
        type: 'bullets',
        lines: [
          'Yes. Link Stores allows store owners to:',
          'Track stock levels',
          'Get low stock alerts',
          'Update inventory instantly',
          'View product categories',
        ],
      },
    ],
  },
  {
    question: '6. Can customers see my store products?',
    blocks: [
      {
        type: 'bullets',
        lines: [
          'Yes. Customers can:',
          'Search for products',
          'See if items are in stock',
          'View nearby stores selling the product',
          'Get directions to the store',
        ],
      },
    ],
  },
  {
    question: '7. Can I create offers or promotions?',
    blocks: [
      {
        type: 'bullets',
        lines: [
          'Yes. Store owners can create:',
          'Special discounts',
          'Loyalty rewards',
          'Promotional deals',
          'Customers will receive notifications about these offers.',
        ],
      },
    ],
  },
  {
    question: '8. How does the rewards system work?',
    blocks: [
      {
        type: 'paragraph',
        text:
          'Customers earn points when they purchase products from stores on the platform. Points can be redeemed for discounts, special deals, and loyalty rewards.',
      },
    ],
  },
  {
    question: '9. Is Link Stores free to use?',
    blocks: [
      {
        type: 'paragraph',
        text:
          'Basic features are free for both store owners and customers. Premium features may be added in the future for advanced analytics and promotions.',
      },
    ],
  },
  {
    question: '10. How do I contact support?',
    blocks: [
      {
        type: 'bullets',
        lines: [
          'If you need help, you can contact us through:',
          'In-app support',
          'Email support',
          'Help center inside the app',
          'Support team will respond as soon as possible.',
        ],
      },
    ],
  },
];

function FAQCard({
  sx,
  contentW,
  item,
  style,
}: {
  sx: number;
  contentW: number;
  item: FAQItem;
  style?: object;
}) {
  const radius = u(10, sx);
  return (
    <View
      style={[
        {
          width: contentW,
          alignSelf: 'center',
          borderRadius: radius,
          borderWidth: 1,
          borderColor: SETTINGS_FLOW_COLORS.cardBorder,
          backgroundColor: '#ffffff',
          overflow: 'hidden',
        },
        contentCardShadow(sx),
        style,
      ]}
    >
      <View
        style={{
          backgroundColor: SETTINGS_FLOW_COLORS.titleStripBg,
          paddingVertical: u(15, sx),
          paddingHorizontal: u(14, sx),
        }}
      >
        <Text
          style={[
            styles.questionText,
            { fontSize: u(12, sx), lineHeight: u(17, sx) },
          ]}
        >
          {item.question}
        </Text>
      </View>

      <View style={{ paddingHorizontal: u(14, sx), paddingTop: u(12, sx), paddingBottom: u(14, sx) }}>
        {item.blocks.map((block, i) =>
          block.type === 'paragraph' ? (
            <Text
              key={i}
              style={[
                styles.answerText,
                { fontSize: u(12, sx), lineHeight: u(17, sx) },
              ]}
            >
              {block.text}
            </Text>
          ) : (
            <View key={i}>
              {block.lines.map((line, j) => (
                <Text
                  key={j}
                  style={[
                    styles.answerText,
                    {
                      fontSize: u(12, sx),
                      lineHeight: u(17, sx),
                      marginTop: j > 0 ? u(4, sx) : 0,
                    },
                  ]}
                >
                  • {line}
                </Text>
              ))}
            </View>
          ),
        )}
      </View>
    </View>
  );
}

type Props = {
  onBack?: () => void;
};

export default function HelpCenterScreen({ onBack }: Props) {
  const { sx, contentW, cardGap } = useSettingsFlowLayout();

  return (
    <SettingsFlowFigmaScreen
      title="Help Center"
      subtitle="FAQ's and guides"
      sectionKicker="LINK STORES - FAQ"
      onBack={onBack}
    >
      {HELP_CENTER_FAQ_ITEMS.map((item, index) => (
        <FAQCard
          key={index}
          sx={sx}
          contentW={contentW}
          item={item}
          style={index > 0 ? { marginTop: cardGap } : undefined}
        />
      ))}
    </SettingsFlowFigmaScreen>
  );
}

const styles = StyleSheet.create({
  questionText: {
    fontFamily: 'Parkinsans_500Medium',
    color: SETTINGS_FLOW_COLORS.titleText,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  answerText: {
    fontFamily: 'Parkinsans_400Regular',
    color: SETTINGS_FLOW_COLORS.bodyMuted,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
});
