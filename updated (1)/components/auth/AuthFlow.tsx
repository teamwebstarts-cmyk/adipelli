import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import AuthLayout, { u } from './AuthLayout';
import { AUTH_ASSETS } from './authAssets';

const FIGMA_W = 428;

/** Same primary CTA raster as Store Setup, modals, checkout, etc. */
const CTA_BG = require('../../assets/images/cta-bg.png');

const C = {
  label: '#282727',
  placeholder: '#c7c7c7',
  inputText: 'rgba(0,0,0,0.8)',
  link: '#083b30',
  footerMuted: '#1c1b1f',
  otpMuted: '#3e4958',
};

function fieldShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

type Route =
  | { name: 'signIn' }
  | { name: 'signUp' }
  | { name: 'forgot' }
  | { name: 'verifyOtp' }
  | { name: 'newPassword' };

type Props = {
  onAuthenticated: () => void;
  /** Sign-in header / Android back → e.g. return to onboarding. */
  onExit?: () => void;
};

function formatOtptimer(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function AuthFieldRow(props: {
  sx: number;
  icon: ImageSourcePropType;
  suffix?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { sx, icon, suffix, children } = props;
  return (
    <View
      style={[
        styles.fieldRow,
        fieldShadow(),
        {
          height: u(55, sx),
          borderRadius: u(10, sx),
          paddingRight: suffix ? u(12, sx) : u(14, sx),
        },
      ]}
    >
      <Image
        source={icon}
        style={{
          width: u(24, sx),
          height: u(24, sx),
          marginLeft: u(15, sx),
        }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <View style={{ flex: 1, marginLeft: u(10, sx), justifyContent: 'center' }}>
        {children}
      </View>
      {suffix}
    </View>
  );
}

function OrDivider({ sx }: { sx: number }) {
  return (
    <View style={[styles.orRow, { marginVertical: u(18, sx) }]}>
      <Image
        source={AUTH_ASSETS.lineOrDivider}
        style={{ flex: 1, height: u(2, sx), maxHeight: 2 }}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
      />
      <Text style={[styles.orText, { marginHorizontal: u(14, sx) }]}>OR</Text>
      <Image
        source={AUTH_ASSETS.lineOrDivider}
        style={{ flex: 1, height: u(2, sx), maxHeight: 2 }}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

function PrimaryCta({
  sx,
  label,
  onPress,
}: {
  sx: number;
  label: string;
  onPress: () => void;
}) {
  return (
    <View style={{ marginTop: u(22, sx), width: '100%' }}>
      <Pressable
        onPress={onPress}
        style={{
          height: u(55, sx),
          borderRadius: u(10, sx),
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Image
          source={CTA_BG}
          style={StyleSheet.absoluteFillObject}
          resizeMode="stretch"
          accessibilityIgnoresInvertColors
        />
        <Text
          style={[
            styles.primaryCtaText,
            {
              fontSize: u(16, sx),
              letterSpacing: 1,
              zIndex: 1,
            },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </View>
  );
}

function GoogleCta({ sx, onPress }: { sx: number; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.googleRow,
        fieldShadow(),
        {
          marginTop: u(4, sx),
          height: u(55, sx),
          borderRadius: u(10, sx),
        },
      ]}
    >
      <Image
        source={AUTH_ASSETS.iconGoogle}
        style={{ width: u(24, sx), height: u(24, sx), marginRight: u(10, sx) }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <Text style={[styles.googleLabel, { fontSize: u(16, sx) }]}>
        Continue with Google
      </Text>
    </Pressable>
  );
}

export default function AuthFlow({ onAuthenticated, onExit }: Props) {
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_W;
  const [route, setRoute] = useState<Route>({ name: 'signIn' });

  const [email, setEmail] = useState('Designer.linkstores@gmail.com');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timerSec, setTimerSec] = useState(58);
  const otpRefs = useRef<(TextInput | null)[]>([]);

  const goBack = useCallback(() => {
    switch (route.name) {
      case 'signUp':
      case 'forgot':
        setRoute({ name: 'signIn' });
        break;
      case 'verifyOtp':
        setRoute({ name: 'forgot' });
        break;
      case 'newPassword':
        setRoute({ name: 'verifyOtp' });
        break;
      default:
        onExit?.();
    }
  }, [route.name, onExit]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route.name !== 'signIn') {
        goBack();
        return true;
      }
      if (onExit) {
        onExit();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [route.name, goBack, onExit]);

  useEffect(() => {
    if (route.name !== 'verifyOtp') return;
    setTimerSec(58);
    const t = setInterval(() => {
      setTimerSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [route.name]);

  const headerBack = route.name === 'signIn' ? () => onExit?.() : goBack;

  const layoutFor = (r: Route) => {
    switch (r.name) {
      case 'signUp':
        return { band: 196, titleSize: 32, subtitleLineHeightPt: 25 };
      case 'verifyOtp':
      case 'newPassword':
        return { band: 208, titleSize: 30, subtitleLineHeightPt: 27 };
      default:
        return { band: 208, titleSize: 30, subtitleLineHeightPt: 25 };
    }
  };

  const { band, titleSize, subtitleLineHeightPt } = layoutFor(route);

  const eyeBtn = (toggle: () => void) => (
    <Pressable
      onPress={toggle}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Toggle password visibility"
    >
      <Image
        source={AUTH_ASSETS.iconEye}
        style={{ width: u(24, sx), height: u(24, sx) }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
    </Pressable>
  );

  const signInView = (
    <>
      <Text style={[styles.label, { marginBottom: u(8, sx) }]}>Email Address</Text>
      <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconEnvelope}>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="email"
          placeholderTextColor={C.placeholder}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.input, { color: C.inputText, fontFamily: 'Parkinsans_500Medium' }]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Text style={[styles.label, { marginTop: u(20, sx), marginBottom: u(8, sx) }]}>
        Password
      </Text>
      <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconLock} suffix={eyeBtn(() => setShowPass(!showPass))}>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="enter password"
          placeholderTextColor={C.placeholder}
          secureTextEntry={!showPass}
          style={[styles.input, { color: password ? C.inputText : C.placeholder }]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Pressable
        style={{ alignSelf: 'flex-end', marginTop: u(12, sx) }}
        onPress={() => setRoute({ name: 'forgot' })}
      >
        <Text style={styles.forgotLink}>Forgot Password?</Text>
      </Pressable>

      <PrimaryCta sx={sx} label="SIGN IN" onPress={onAuthenticated} />
      <OrDivider sx={sx} />
      <GoogleCta sx={sx} onPress={onAuthenticated} />

      <View style={[styles.footerRow, { marginTop: u(28, sx) }]}>
        <Text style={styles.footerMuted}>Don’t have an account?</Text>
        <Pressable onPress={() => setRoute({ name: 'signUp' })}>
          <Text style={styles.footerLink}>Signup here</Text>
        </Pressable>
      </View>
    </>
  );

  const signUpView = (
    <>
      <Text style={[styles.label, { marginBottom: u(8, sx) }]}>First Name</Text>
      <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconPerson}>
        <TextInput
          value={firstName}
          onChangeText={setFirstName}
          placeholder="enter name"
          placeholderTextColor={C.placeholder}
          style={styles.input}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Text style={[styles.label, { marginTop: u(18, sx), marginBottom: u(8, sx) }]}>
        Last Name
      </Text>
      <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconPerson}>
        <TextInput
          value={lastName}
          onChangeText={setLastName}
          placeholder="enter name"
          placeholderTextColor={C.placeholder}
          style={styles.input}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Text style={[styles.label, { marginTop: u(18, sx), marginBottom: u(8, sx) }]}>
        Email Address
      </Text>
      <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconEnvelope}>
        <TextInput
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.input, { color: C.inputText, fontFamily: 'Parkinsans_500Medium' }]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Text style={[styles.label, { marginTop: u(18, sx), marginBottom: u(8, sx) }]}>
        Password
      </Text>
      <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconLock} suffix={eyeBtn(() => setShowPass(!showPass))}>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="enter password"
          placeholderTextColor={C.placeholder}
          secureTextEntry={!showPass}
          style={styles.input}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <PrimaryCta sx={sx} label="SIGN UP" onPress={onAuthenticated} />
      <OrDivider sx={sx} />
      <GoogleCta sx={sx} onPress={onAuthenticated} />

      <View style={[styles.footerRow, { marginTop: u(28, sx) }]}>
        <Text style={styles.footerMuted}>Already have an account?</Text>
        <Pressable onPress={() => setRoute({ name: 'signIn' })}>
          <Text style={styles.footerLink}>Sign In</Text>
        </Pressable>
      </View>
    </>
  );

  const forgotView = (
    <>
      <Text style={[styles.label, { marginBottom: u(8, sx) }]}>Email Address</Text>
      <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconEnvelope}>
        <TextInput
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.input, { color: C.inputText, fontFamily: 'Parkinsans_500Medium' }]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <PrimaryCta
        sx={sx}
        label="SEND CODE"
        onPress={() => setRoute({ name: 'verifyOtp' })}
      />

      <View style={[styles.footerRow, { marginTop: u(28, sx) }]}>
        <Text style={styles.footerMuted}>Remember Password? </Text>
        <Pressable onPress={() => setRoute({ name: 'signIn' })}>
          <Text style={styles.footerLink}>Sign In</Text>
        </Pressable>
      </View>
    </>
  );

  const setOtpDigit = (i: number, char: string) => {
    const d = char.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[i] = d;
    setOtp(next);
    if (d && i < 5) {
      otpRefs.current[i + 1]?.focus();
    }
  };

  const otpView = (
    <>
      <Text style={[styles.label, { marginBottom: u(10, sx) }]}>OTP</Text>
      <View style={[styles.otpRow, { width: '100%', marginBottom: u(22, sx) }]}>
        {otp.map((digit, i) => (
          <TextInput
            key={i}
            ref={(el) => {
              otpRefs.current[i] = el;
            }}
            value={digit}
            onChangeText={(t) => setOtpDigit(i, t)}
            keyboardType="number-pad"
            maxLength={1}
            selectTextOnFocus
            style={[
              styles.otpBox,
              fieldShadow(),
              {
                width: u(55, sx),
                height: u(55, sx),
                borderRadius: u(12, sx),
                fontSize: u(20, sx),
              },
            ]}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          />
        ))}
      </View>

      <PrimaryCta sx={sx} label="VERIFY" onPress={() => setRoute({ name: 'newPassword' })} />

      <Text
        style={[
          styles.timerText,
          { marginTop: u(16, sx), fontSize: u(14, sx) },
        ]}
      >
        {formatOtptimer(timerSec)}
      </Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: u(10, sx) }}>
        <Text style={[styles.otpHintPlain, { fontSize: u(16, sx) }]}>Didn’t get the code </Text>
        <Pressable onPress={() => setTimerSec(58)}>
          <Text style={[styles.otpLink, { fontSize: u(16, sx) }]}>Resend Code</Text>
        </Pressable>
      </View>

      <Pressable style={{ marginTop: u(12, sx), alignSelf: 'center' }} onPress={() => setRoute({ name: 'forgot' })}>
        <Text style={styles.changeEmail}>Change Email Address</Text>
      </Pressable>
    </>
  );

  const newPasswordView = (
    <>
      <Text style={[styles.label, { marginBottom: u(8, sx) }]}>New Password</Text>
      <AuthFieldRow
        sx={sx}
        icon={AUTH_ASSETS.iconLock}
        suffix={eyeBtn(() => setShowNewPass(!showNewPass))}
      >
        <TextInput
          value={newPass}
          onChangeText={setNewPass}
          placeholder="enter password"
          placeholderTextColor={C.placeholder}
          secureTextEntry={!showNewPass}
          style={styles.input}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Text style={[styles.label, { marginTop: u(18, sx), marginBottom: u(8, sx) }]}>
        Confirm Password
      </Text>
      <AuthFieldRow
        sx={sx}
        icon={AUTH_ASSETS.iconLock}
        suffix={eyeBtn(() => setShowConfirmPass(!showConfirmPass))}
      >
        <TextInput
          value={confirmPass}
          onChangeText={setConfirmPass}
          placeholder="enter password"
          placeholderTextColor={C.placeholder}
          secureTextEntry={!showConfirmPass}
          style={styles.input}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <PrimaryCta
        sx={sx}
        label="RESET PASSWORD"
        onPress={() => setRoute({ name: 'signIn' })}
      />
    </>
  );

  const titles: Record<Route['name'], { t: string; s: string }> = {
    signIn: {
      t: 'Sign In',
      s: 'Enter your credentials to access your account',
    },
    signUp: {
      t: 'Sign Up',
      s: 'Secure sign-up for a personalized experience.',
    },
    forgot: {
      t: 'Forgot Password',
      s: 'Enter your email and we will send a reset code.',
    },
    verifyOtp: {
      t: 'Verify OTP',
      s: 'Please enter 6 digit code sent to your email.',
    },
    newPassword: {
      t: 'Create New Password',
      s: 'Enter a new password to secure your account.',
    },
  };

  const body =
    route.name === 'signIn'
      ? signInView
      : route.name === 'signUp'
        ? signUpView
        : route.name === 'forgot'
          ? forgotView
          : route.name === 'verifyOtp'
            ? otpView
            : newPasswordView;

  return (
    <AuthLayout
      title={titles[route.name].t}
      subtitle={titles[route.name].s}
      onBack={headerBack}
      headerBandPt={band}
      titleFontSizePt={titleSize}
      subtitleLineHeightPt={subtitleLineHeightPt}
    >
      {body}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: C.label,
    letterSpacing: 0.16,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dddddd',
  },
  input: {
    flex: 1,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontSize: 16,
    color: C.inputText,
    fontFamily: 'Parkinsans_400Regular',
    textTransform: 'lowercase',
  },
  forgotLink: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: C.link,
    textDecorationLine: 'underline',
  },
  primaryCtaText: {
    color: '#ffffff',
    fontFamily: 'Parkinsans_500Medium',
    textTransform: 'uppercase',
    lineHeight: 23,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  orText: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: '#000000',
    textTransform: 'capitalize',
  },
  googleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dddddd',
  },
  googleLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#242424',
    textTransform: 'capitalize',
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    width: '100%',
    gap: 4,
  },
  footerMuted: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: C.footerMuted,
  },
  footerLink: {
    fontFamily: 'Parkinsans_600SemiBold',
    fontSize: 16,
    color: C.link,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  otpHintPlain: {
    fontFamily: 'Parkinsans_400Regular',
    color: C.footerMuted,
  },
  otpBox: {
    textAlign: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dddddd',
    fontFamily: 'Parkinsans_500Medium',
    color: C.inputText,
  },
  timerText: {
    alignSelf: 'center',
    fontFamily: 'Parkinsans_400Regular',
    color: C.otpMuted,
  },
  otpLink: {
    fontFamily: 'Parkinsans_500Medium',
    color: C.link,
    textDecorationLine: 'underline',
  },
  changeEmail: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: C.link,
    textDecorationLine: 'underline',
  },
});
