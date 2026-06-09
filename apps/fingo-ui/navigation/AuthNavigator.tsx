import { createNativeStackNavigator } from '@react-navigation/native-stack';

import CreatePasswordScreen from '@/screens/Auth/CreatePassword';
import ForgotPasswordScreen from '@/screens/Auth/ForgotPassword';
import PasswordResetSuccessScreen from '@/screens/Auth/PasswordResetSuccess';
import SignInScreen from '@/screens/Auth/SignIn';
import SignUpScreen from '@/screens/Auth/SignUp';
import VerifyOTPScreen from '@/screens/Auth/VerifyOTP';
import SplashScreen from '@/screens/Splash';

import type { AuthStackParamList } from './types';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="SignIn"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="VerifyOTP" component={VerifyOTPScreen} />
      <Stack.Screen name="CreatePassword" component={CreatePasswordScreen} />
      <Stack.Screen name="PasswordResetSuccess" component={PasswordResetSuccessScreen} />
    </Stack.Navigator>
  );
}
