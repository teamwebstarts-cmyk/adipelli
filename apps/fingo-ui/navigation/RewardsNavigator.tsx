import { createNativeStackNavigator } from '@react-navigation/native-stack';

import RewardsScreen from '@/screens/Rewards/Rewards';
import RewardsDetailScreen from '@/screens/Rewards/RewardsDetail';
import RewardsGoldScreen from '@/screens/Rewards/RewardsGold';
import RewardsSilverScreen from '@/screens/Rewards/RewardsSilver';

import type { RewardsStackParamList } from './types';

const Stack = createNativeStackNavigator<RewardsStackParamList>();

export default function RewardsNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="Rewards" component={RewardsScreen} />
      <Stack.Screen name="RewardsSilver" component={RewardsSilverScreen} />
      <Stack.Screen name="RewardsGold" component={RewardsGoldScreen} />
      <Stack.Screen name="RewardsDetail" component={RewardsDetailScreen} />
    </Stack.Navigator>
  );
}
