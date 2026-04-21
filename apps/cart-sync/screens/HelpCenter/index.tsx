import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SettingsFlowHeader } from '../../components/SettingsFlowHeader';
import { styles } from './styles';

const FAQ_DATA: { question: string; answer: string | string[] }[] = [
  {
    question: '1. What is Link Stores?',
    answer:
      'Link Stores is a platform that connects convenience stores and customers in one app. Store owners can manage inventory, promote products, and increase sales, while customers can find nearby stores, deals, and rewards.',
  },
  {
    question: '2. Who can use Link Stores?',
    answer: [
      'Convenience store owners',
      'Gas station stores',
      'Small retail stores',
      'Customers looking for nearby products and deals.',
    ],
  },
  {
    question: '3. How do I add my store to Link Stores?',
    answer: [
      'Create a store owner account',
      'Go to My Stores',
      'Tap Add Store',
      'Enter store details like name, address, and contact information',
      'Submit for verification',
      'Once approved, your store will appear in the app.',
    ],
  },
  {
    question: '4. How do I add products to my store?',
    answer: [
      'Scan the barcode',
      'Search by UPC or product name',
      'Add products manually',
      'This allows quick inventory management.',
    ],
  },
  {
    question: '5. Can I track my store inventory?',
    answer: [
      'Yes. Link Stores allows store owners to:',
      'Track stock levels',
      'Get low stock alerts',
      'Update inventory instantly',
      'View product categories',
    ],
  },
  {
    question: '6. Can customers see my store products?',
    answer: [
      'Yes. Customers can:',
      'Search for products',
      'See if items are in stock',
      'View nearby stores selling the product',
      'Get directions to the store',
    ],
  },
  {
    question: '7. Can I create offers or promotions?',
    answer: [
      'Yes. Store owners can create:',
      'Special discounts',
      'Loyalty rewards',
      'Promotional deals',
      'Customers will receive notifications about these offers.',
    ],
  },
  {
    question: '8. How does the rewards system work?',
    answer:
      'Customers earn points when they purchase products from stores on the platform. Points can be redeemed for discounts, special deals, and loyalty rewards.',
  },
  {
    question: '9. Is Link Stores free to use?',
    answer:
      'Basic features are free for both store owners and customers. Premium features may be added in the future for advanced analytics and promotions.',
  },
  {
    question: '10. How do I contact support?',
    answer: [
      'If you need help, you can contact us through:',
      'In-app support',
      'Email support',
      'Help center inside the app',
      'Support team will respond as soon as possible.',
    ],
  },
];

const HelpCenterScreen = () => {
  const renderAnswer = (answer: string | string[]) => {
    if (typeof answer === 'string') {
      return <Text style={styles.faqAnswer}>{answer}</Text>;
    }
    return (
      <View>
        {answer.map((line, index) => {
          const isIntroLine =
            index === 0 &&
            (line.endsWith(':') || line.startsWith('Once ') || line.startsWith('This ') || line.startsWith('Support '));
          const displayLine = line.match(/^[•\-]\s*/) ? line : isIntroLine ? line : `• ${line}`;
          return (
            <View key={index} style={index > 0 ? styles.faqBullet : undefined}>
              <Text style={styles.faqAnswer}>{displayLine}</Text>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      <SettingsFlowHeader title="Help Center" subtitle="FAQs and guides" />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Link Stores – FAQ</Text>
          {FAQ_DATA.map((faq, index) => (
            <View key={index} style={styles.faqCard}>
              <Text style={styles.faqQuestion}>{faq.question}</Text>
              {renderAnswer(faq.answer)}
            </View>
          ))}
        </View>
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

export default HelpCenterScreen;
