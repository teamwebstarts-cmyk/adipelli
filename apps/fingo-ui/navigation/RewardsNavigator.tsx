import { createNativeStackNavigator } from '@react-navigation/native-stack';

import RewardsScreen from '@/screens/Rewards/Rewards';
import SavedReceiptsScreen from '@/screens/Rewards/SavedReceipts';
import HowRewardsWorkScreen from '@/screens/Rewards/HowRewardsWork';
import ScanReceiptScreen from '@/screens/Rewards/ScanReceipt';
import RewardsDetailScreen from '@/screens/Rewards/RewardsDetail';
import ReceiptDetailsScreen from '@/screens/Rewards/ReceiptDetails';
import RewardsGoldScreen from '@/screens/Rewards/RewardsGold';
import RewardsSilverScreen from '@/screens/Rewards/RewardsSilver';

import type { RewardsStackParamList } from './types';

const Stack = createNativeStackNavigator<RewardsStackParamList>();

const modalScreenOptions = {
  presentation: 'transparentModal' as const,
  animation: 'slide_from_bottom' as const,
  headerShown: false,
  contentStyle: { backgroundColor: 'transparent' },
};

export default function RewardsNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="Rewards" component={RewardsScreen} />
      <Stack.Screen name="SavedReceipts" component={SavedReceiptsScreen} />
      <Stack.Screen name="ReceiptDetails" component={ReceiptDetailsScreen} />
      <Stack.Screen name="HowRewardsWork" component={HowRewardsWorkScreen} />
      <Stack.Screen name="ScanReceipt" component={ScanReceiptScreen} />
      <Stack.Screen
        name="RewardsSilver"
        component={RewardsSilverScreen}
        options={modalScreenOptions}
      />
      <Stack.Screen
        name="RewardsGold"
        component={RewardsGoldScreen}
        options={modalScreenOptions}
      />
      <Stack.Screen
        name="RewardsDetail"
        component={RewardsDetailScreen}
        options={modalScreenOptions}
      />
    </Stack.Navigator>
  );
}
