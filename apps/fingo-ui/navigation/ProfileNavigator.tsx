import { createNativeStackNavigator } from '@react-navigation/native-stack';

import ContactUsScreen from '@/screens/Profile/ContactUs';
import HelpCenterScreen from '@/screens/Profile/HelpCenter';
import MyFavouritesScreen from '@/screens/Profile/MyFavourites';
import MyWalletScreen from '@/screens/Profile/MyWallet';
import WithdrawScreen from '@/screens/Profile/Withdraw';
import ReferralScreen from '@/screens/Profile/Referral';
import ReferralHistoryScreen from '@/screens/Profile/ReferralHistory';
import PrivacyScreen from '@/screens/Profile/Privacy';
import ProfileScreen from '@/screens/Profile/Profile';
import RatingScreen from '@/screens/Profile/Rating';
import RatingSubmittedScreen from '@/screens/Profile/RatingSubmitted';
import TermsScreen from '@/screens/Profile/Terms';

import type { ProfileStackParamList } from './types';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="MyFavourites" component={MyFavouritesScreen} />
      <Stack.Screen name="Referral" component={ReferralScreen} />
      <Stack.Screen name="ReferralHistory" component={ReferralHistoryScreen} />
      <Stack.Screen name="MyWallet" component={MyWalletScreen} />
      <Stack.Screen name="Withdraw" component={WithdrawScreen} />
      <Stack.Screen name="Terms" component={TermsScreen} />
      <Stack.Screen name="Privacy" component={PrivacyScreen} />
      <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
      <Stack.Screen name="ContactUs" component={ContactUsScreen} />
      <Stack.Screen name="Rating" component={RatingScreen} />
      <Stack.Screen name="RatingSubmitted" component={RatingSubmittedScreen} />
    </Stack.Navigator>
  );
}
