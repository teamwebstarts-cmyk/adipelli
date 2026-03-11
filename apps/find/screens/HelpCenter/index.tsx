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

const FAQ_DATA: { question: string; answer: string | string[] }[] = [
  {
    question: '1. What is FIND?',
    answer:
      'FIND is an app that helps you quickly locate products in nearby convenience stores. You can search for items, see which stores have them in stock, compare prices, and discover deals and rewards.',
  },
  {
    question: '2. How does FIND work?',
    answer: [
      'Open the app',
      'Search for a product (example: Red Bull, Marlboro, Snacks)',
      'The app shows nearby stores that sell the product',
      'You can see availability, deals, and directions to the store',
    ],
  },
  {
    question: '3. Do I need an account to use FIND?',
    answer: [
      'You can browse products and stores without an account.',
      'Creating an account allows you to:',
      'Save favorite stores',
      'Receive deals and promotions',
      'Earn rewards points',
    ],
  },
  {
    question: '4. How do I search for products?',
    answer: [
      'You can search by:',
      'Product name',
      'Brand name',
      'Category (Drinks, Snacks, Cigarettes, etc.)',
      'The app will show nearby stores where the item is available.',
    ],
  },
  {
    question: '5. How does the app know which stores are near me?',
    answer:
      "FIND uses your phone's location services to show stores close to you. You can also search for stores in other locations.",
  },
  {
    question: '6. Can I see if a product is in stock?',
    answer: [
      'Yes. Stores connected to FIND update their inventory, so you can see if products are:',
      'In stock',
      'Low stock',
      'Out of stock',
    ],
  },
  {
    question: '7. Can I get directions to a store?',
    answer:
      'Yes. Tap Get Directions, and the app will open navigation using your phone\'s map service.',
  },
  {
    question: '8. Does FIND offer rewards or discounts?',
    answer: [
      'Yes. Some stores offer:',
      'Special discounts',
      'Loyalty rewards',
      'Limited-time deals',
      'You will receive notifications when deals are available near you.',
    ],
  },
  {
    question: '9. Is FIND free to use?',
    answer: 'Yes. FIND is completely free for customers.',
  },
  {
    question: '10. How do I report incorrect product information?',
    answer: [
      'If a product listing is incorrect:',
      'Open the product page',
      'Tap Report Issue',
      'Submit your feedback',
      'This helps us keep the app accurate.',
    ],
  },
  {
    question: '11. Can I save my favorite stores?',
    answer:
      'Yes. You can tap the heart icon on a store to save it as a favorite for quick access.',
  },
  {
    question: '12. How do I contact support?',
    answer: [
      'You can contact support through:',
      'The Help section in the app',
      'Email support',
      'Feedback form',
    ],
  },
];

const HelpCenterScreen = () => {
  const navigation = useNavigation();

  const renderAnswer = (answer: string | string[]) => {
    if (typeof answer === 'string') {
      return <Text style={styles.faqAnswer}>{answer}</Text>;
    }
    return (
      <View>
        {answer.map((line, index) => {
          const isIntroLine =
            index === 0 && (line.endsWith(':') || line.length > 50);
          const displayLine =
            line.match(/^[•\-]\s*/) ? line : isIntroLine ? line : `• ${line}`;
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
            <Text style={styles.headerTitle}>Help Center</Text>
            <Text style={styles.headerSubtitle}>Frequently Asked Questions</Text>
          </View>
          <View style={styles.headerRight} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.sectionTitle}>FIND App – FAQ</Text>
        {FAQ_DATA.map((faq, index) => (
          <View key={index} style={styles.faqCard}>
            <Text style={styles.faqQuestion}>{faq.question}</Text>
            {renderAnswer(faq.answer)}
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

export default HelpCenterScreen;
