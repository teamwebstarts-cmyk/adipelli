import { useState } from 'react';
import { Platform, Pressable, Text, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../../navigation/RootNavigator';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import AuthLayout from '../AuthLayout';
import { AUTH_ASSETS } from '../authAssets';
import {
  AuthFieldRow,
  authStyles,
  EyeToggle,
  GoogleCta,
  OrDivider,
  PrimaryCta,
} from '../authFigmaUi';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export default function SignInScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u } = useFigmaScale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <AuthLayout title="Sign In" subtitle="Enter your credentials to access your account">
      <Text style={[authStyles.label, { fontSize: u(16), marginBottom: u(10) }]}>
        Email Address
      </Text>
      <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconEmail}>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="email"
          placeholderTextColor="#c7c7c7"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            email ? authStyles.inputFilled : authStyles.inputPlaceholder,
            { fontSize: u(16) },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Text
        style={[
          authStyles.label,
          { fontSize: u(16), marginTop: u(14), marginBottom: u(10) },
        ]}
      >
        Password
      </Text>
      <AuthFieldRow
        sx={sx}
        icon={AUTH_ASSETS.iconLock}
        suffix={<EyeToggle sx={sx} onPress={() => setShowPassword((v) => !v)} />}
      >
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="enter password"
          placeholderTextColor="#c7c7c7"
          secureTextEntry={!showPassword}
          style={[
            password ? authStyles.inputFilled : authStyles.inputPlaceholder,
            { fontSize: u(16) },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Pressable
        style={{ alignSelf: 'flex-end', marginTop: u(11) }}
        onPress={() => navigation.navigate('ForgotPassword')}
      >
        <Text style={[authStyles.forgotLink, { fontSize: u(16) }]}>Forgot Password?</Text>
      </Pressable>

      <PrimaryCta sx={sx} label="Sign in" onPress={() => { }} />

      <OrDivider sx={sx} />
      <GoogleCta sx={sx} onPress={() => { }} />
    </AuthLayout>
  );
}
