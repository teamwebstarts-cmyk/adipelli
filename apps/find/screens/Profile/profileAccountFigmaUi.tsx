import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  AuthFieldRow,
  EyeToggle,
  OtpInputRow,
  OtpTimer,
  ResendCodeRow,
  authStyles,
} from '@/screens/Auth/authFigmaUi';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { FIGMA_SHADOWS } from '@/theme/figmaTheme';

import {
  PROFILE_ACCOUNT_SHEET_COPY,
  PROFILE_ACCOUNT_SHEET_ICONS,
  PROFILE_ACCOUNT_SHEET_LAYOUT,
} from './profileAccountSheetAssets';

type ScaleProps = { u: (n: number) => number; sx: number };

export type ProfileAccountSheetBindings = {
  newEmail: string;
  onNewEmailChange: (value: string) => void;
  emailError: string;
  isSendingEmailCode: boolean;
  onSendEmailCode: () => void;
  accountOtp: string;
  onAccountOtpChange: (value: string) => void;
  otpError: string;
  otpCountdown: number;
  onResendOtp: () => void;
  isVerifyingOtp: boolean;
  onVerifyOtp: () => void;
  pendingEmail: string;
  oldPassword: string;
  onOldPasswordChange: (value: string) => void;
  newPassword: string;
  onNewPasswordChange: (value: string) => void;
  confirmPassword: string;
  onConfirmPasswordChange: (value: string) => void;
  passwordError: string;
  isUpdatingPassword: boolean;
  onUpdatePassword: () => void;
};

function SheetHandle({ u }: { u: (n: number) => number }) {
  const L = PROFILE_ACCOUNT_SHEET_LAYOUT;
  return (
    <View
      style={{
        alignSelf: 'center',
        width: u(L.handleWidth),
        height: u(L.handleHeight),
        borderRadius: u(100),
        backgroundColor: L.handleColor,
        marginTop: u(12),
      }}
    />
  );
}



function HeroIconBadge({
  u,
  Icon,
  iconWidth,
  iconHeight,
}: {
  u: (n: number) => number;
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  iconWidth: number;
  iconHeight: number;
}) {
  const L = PROFILE_ACCOUNT_SHEET_LAYOUT;
  const outer = u(L.heroOuterSize);
  const inner = u(L.heroInnerSize);

  return (
    <View
      style={{
        width: outer,
        height: outer,
        borderRadius: outer / 2,
        backgroundColor: L.heroOuterBg,
        borderWidth: 1,
        borderColor: L.heroBorder,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
      }}
    >
      <View
        style={{
          width: inner,
          height: inner,
          borderRadius: inner / 2,
          backgroundColor: L.heroInnerBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon width={u(iconWidth)} height={u(iconHeight)} />
      </View>
    </View>
  );
}

function SheetDualButtons({
  u,
  primaryLabel,
  onCancel,
  onPrimary,
}: {
  u: (n: number) => number;
  primaryLabel: string;
  onCancel: () => void;
  onPrimary: () => void;
}) {
  const L = PROFILE_ACCOUNT_SHEET_LAYOUT;
  const copy = PROFILE_ACCOUNT_SHEET_COPY;

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: u(L.contentWidth),
        alignSelf: 'center',
        marginTop: u(24),
      }}
    >
      <Pressable
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel={copy.cancel}
        style={{
          width: u(L.buttonWidth),
          height: u(L.buttonHeight),
          borderRadius: u(L.cancelRadius),
          borderWidth: 1,
          borderColor: L.cancelBorder,
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(16),
            letterSpacing: u(1),
            color: '#191818',
            textTransform: 'uppercase',
          }}
        >
          {copy.cancel}
        </Text>
      </Pressable>

      <View style={{ width: u(L.buttonWidth), height: u(L.buttonHeight) }}>
        <Pressable
          onPress={onPrimary}
          accessibilityRole="button"
          accessibilityLabel={primaryLabel}
          style={[
            FIGMA_SHADOWS.primaryButtonGlow,
            {
              width: u(L.buttonWidth),
              height: u(L.buttonHeight),
              borderRadius: u(L.primaryRadius),
              backgroundColor: L.primaryBg,
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(16),
              letterSpacing: u(1),
              color: '#ffffff',
              textTransform: 'uppercase',
            }}
          >
            {primaryLabel}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function AccountMenuRow({
  u,
  label,
  Icon,
  onPress,
  showDivider,
}: {
  u: (n: number) => number;
  label: string;
  Icon: React.ComponentType<{ width?: number; height?: number }>;
  onPress: () => void;
  showDivider?: boolean;
}) {
  const L = PROFILE_ACCOUNT_SHEET_LAYOUT;
  const Chevron = PROFILE_ACCOUNT_SHEET_ICONS.chevron;

  return (
    <>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          height: u(68),
          paddingHorizontal: u(14),
        }}
      >
        <View
          style={{
            width: u(L.accountRowIconSize),
            height: u(L.accountRowIconSize),
            borderRadius: u(L.accountRowIconRadius),
            backgroundColor: L.accountRowIconBg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon width={u(18)} height={u(18)} />
        </View>
        <Text
          style={{
            flex: 1,
            marginLeft: u(10),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(16),
            color: '#070606',
          }}
        >
          {label}
        </Text>
        <Chevron width={u(9)} height={u(15)} />
      </Pressable>
      {showDivider ? (
        <View
          style={{
            height: StyleSheet.hairlineWidth,
            backgroundColor: '#eeeeee',
            marginHorizontal: u(14),
          }}
        />
      ) : null}
    </>
  );
}

function ProfileAccountSheetPanel({
  u,
  sx,
  screenWidth,
  bottomInset,
  onClose,
  onChangeEmail,
  onChangePassword,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  onClose: () => void;
  onChangeEmail: () => void;
  onChangePassword: () => void;
}) {
  const L = PROFILE_ACCOUNT_SHEET_LAYOUT;
  const copy = PROFILE_ACCOUNT_SHEET_COPY;
  const EmailIcon = PROFILE_ACCOUNT_SHEET_ICONS.email;
  const LockIcon = PROFILE_ACCOUNT_SHEET_ICONS.lock;
  const sheetWidth = u(L.sheetWidth);

  return (
    <View
      style={{
        position: 'absolute',
        left: (screenWidth - sheetWidth) / 2,
        bottom: bottomInset + u(L.sheetBottom),
        width: sheetWidth,
      }}
    >
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: u(L.sheetRadius),
          minHeight: u(L.accountSheetHeight),
          paddingBottom: u(8),
        }}
      >
        <SheetHandle u={u} />
        <View style={{ marginTop: u(16) }}>
          <PROFILE_ACCOUNT_SHEET_ICONS.accountHero width={u(75)} height={u(75)} style={{ alignSelf: 'center' }} />
        </View>
        <Text
          style={{
            marginTop: u(16),
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.accountTitleSize),
            lineHeight: u(33),
            color: '#070606',
            textAlign: 'center',
            textTransform: 'capitalize',
          }}
        >
          {copy.accountTitle}
        </Text>
        <Text
          style={{
            marginTop: u(8),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.accountSubtitleSize),
            lineHeight: u(20),
            color: '#2a2929',
            textAlign: 'center',
            paddingHorizontal: u(24),
          }}
        >
          {copy.accountSubtitle}
        </Text>

        <View
          style={{
            width: u(L.contentWidth),
            alignSelf: 'center',
            marginTop: u(20),
            borderWidth: 1,
            borderColor: L.accountMenuBorder,
            borderRadius: u(L.accountMenuRadius),
            backgroundColor: '#ffffff',
            overflow: 'hidden',
          }}
        >
          <AccountMenuRow
            u={u}
            label={copy.changeEmail}
            Icon={EmailIcon}
            onPress={onChangeEmail}
            showDivider
          />
          <AccountMenuRow
            u={u}
            label={copy.changePassword}
            Icon={LockIcon}
            onPress={onChangePassword}
          />
        </View>
      </View>
    </View>
  );
}

function ChangeEmailSheetPanel({
  u,
  sx,
  screenWidth,
  bottomInset,
  bindings,
  onClose,
  onSendCode,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  bindings: ProfileAccountSheetBindings;
  onClose: () => void;
  onSendCode: () => void;
}) {
  const L = PROFILE_ACCOUNT_SHEET_LAYOUT;
  const copy = PROFILE_ACCOUNT_SHEET_COPY;
  const EmailIcon = PROFILE_ACCOUNT_SHEET_ICONS.email;
  const sheetWidth = u(L.sheetWidth);

  return (
    <View
      style={{
        position: 'absolute',
        left: (screenWidth - sheetWidth) / 2,
        bottom: bottomInset + u(L.sheetBottom),
        width: sheetWidth,
      }}
    >
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: u(L.sheetRadius),
          minHeight: u(L.formSheetEmailHeight),
          paddingBottom: u(8),
        }}
      >
        <SheetHandle u={u} />
        <View style={{ marginTop: u(16) }}>
          <HeroIconBadge u={u} Icon={EmailIcon} iconWidth={25.5} iconHeight={27.3} />
        </View>
        <Text
          style={{
            marginTop: u(16),
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.formTitleSize),
            lineHeight: u(33),
            color: '#070606',
            textAlign: 'center',
            textTransform: 'capitalize',
          }}
        >
          {copy.emailTitle}
        </Text>
        <Text
          style={{
            marginTop: u(8),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.formSubtitleSize),
            lineHeight: u(20),
            color: '#2a2929',
            textAlign: 'center',
            paddingHorizontal: u(24),
          }}
        >
          {copy.emailSubtitle}
        </Text>

        <Text
          style={{
            marginTop: u(24),
            marginLeft: u(L.sheetPadX),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.fieldLabelSize),
            color: '#282727',
            letterSpacing: u(0.16),
          }}
        >
          {copy.emailLabel}
        </Text>

        {bindings.emailError ? (
          <Text
            style={{
              color: '#DC2626',
              fontSize: u(12),
              marginTop: u(8),
              paddingHorizontal: u(L.sheetPadX),
            }}
          >
            {bindings.emailError}
          </Text>
        ) : null}

        <View style={{ marginTop: u(12), paddingHorizontal: u(L.sheetPadX) }}>
          <AuthFieldRow
            sx={sx}
            iconElement={<EmailIcon width={u(21)} height={u(23)} />}
            heightPt={L.fieldHeight}
            iconInsetLeft={20}
          >
            <TextInput
              value={bindings.newEmail}
              onChangeText={bindings.onNewEmailChange}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={copy.emailPlaceholder}
              placeholderTextColor="rgba(0,0,0,0.4)"
              style={{
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(16),
                color: 'rgba(0,0,0,0.8)',
                paddingVertical: 0,
                textTransform: 'lowercase',
              }}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            />
          </AuthFieldRow>
        </View>

        <SheetDualButtons
          u={u}
          primaryLabel={bindings.isSendingEmailCode ? 'Sending…' : copy.sendCode}
          onCancel={onClose}
          onPrimary={onSendCode}
        />
      </View>
    </View>
  );
}

function PasswordField({
  u,
  sx,
  label,
  value,
  onChangeText,
  visible,
  onToggleVisible,
}: ScaleProps & {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  visible: boolean;
  onToggleVisible: () => void;
}) {
  const L = PROFILE_ACCOUNT_SHEET_LAYOUT;
  const LockIcon = PROFILE_ACCOUNT_SHEET_ICONS.lock;
  const EyeIcon = PROFILE_ACCOUNT_SHEET_ICONS.eye;
  const EyeOffIcon = PROFILE_ACCOUNT_SHEET_ICONS.eyeOff;
  const copy = PROFILE_ACCOUNT_SHEET_COPY;

  return (
    <View style={{ marginBottom: u(16) }}>
      <Text
        style={{
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.fieldLabelSize),
          color: '#282727',
          letterSpacing: u(0.16),
          marginBottom: u(12),
        }}
      >
        {label}
      </Text>
      <AuthFieldRow
        sx={sx}
        iconElement={<LockIcon width={u(21)} height={u(24)} />}
        heightPt={L.fieldHeight}
        iconInsetLeft={20}
        suffix={
          <EyeToggle
            sx={sx}
            visible={visible}
            onPress={onToggleVisible}
            iconElement={<EyeIcon width={u(24)} height={u(24)} />}
            iconElementOff={<EyeOffIcon width={u(24)} height={u(24)} />}
          />
        }
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!visible}
          placeholder={copy.passwordPlaceholder}
          placeholderTextColor="#c7c7c7"
          autoCapitalize="none"
          autoCorrect={false}
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(16),
            color: '#191818',
            paddingVertical: 0,
            textTransform: 'lowercase',
          }}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>
    </View>
  );
}

const OTP_LENGTH = 6;
const RESEND_SECONDS = 58;

function VerifyOtpSheetPanel({
  u,
  sx,
  screenWidth,
  bottomInset,
  bindings,
  onClose,
  onBackToEmail,
  onVerify,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  bindings: ProfileAccountSheetBindings;
  onClose: () => void;
  onBackToEmail: () => void;
  onVerify: () => void;
}) {
  const L = PROFILE_ACCOUNT_SHEET_LAYOUT;
  const copy = PROFILE_ACCOUNT_SHEET_COPY;
  const EmailIcon = PROFILE_ACCOUNT_SHEET_ICONS.email;
  const sheetWidth = u(L.sheetWidth);

  return (
    <View
      style={{
        position: 'absolute',
        left: (screenWidth - sheetWidth) / 2,
        bottom: bottomInset + u(L.sheetBottom),
        width: sheetWidth,
      }}
    >
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: u(L.sheetRadius),
          minHeight: u(L.formSheetOtpHeight),
          paddingBottom: u(8),
        }}
      >
        <SheetHandle u={u} />
        <View style={{ marginTop: u(16) }}>
          <HeroIconBadge u={u} Icon={EmailIcon} iconWidth={25.5} iconHeight={27.3} />
        </View>
        <Text
          style={{
            marginTop: u(16),
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.formTitleSize),
            lineHeight: u(33),
            color: '#070606',
            textAlign: 'center',
            textTransform: 'capitalize',
          }}
        >
          {copy.verifyOtpTitle}
        </Text>
        <Text
          style={{
            marginTop: u(8),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.formSubtitleSize),
            lineHeight: u(20),
            color: '#2a2929',
            textAlign: 'center',
            paddingHorizontal: u(24),
            opacity: 0.7,
          }}
        >
          {copy.verifyOtpSubtitle}
          <Text
            onPress={onBackToEmail}
            accessibilityRole="link"
            accessibilityLabel={copy.verifyOtpChange}
            style={authStyles.changeLink}
          >
            {' '}
            {copy.verifyOtpChange}
          </Text>
        </Text>

        <Text
          style={{
            marginTop: u(20),
            marginLeft: u(L.sheetPadX),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.fieldLabelSize),
            color: '#282727',
            letterSpacing: u(0.16),
          }}
        >
          {copy.verifyOtpLabel}
        </Text>

        <View style={{ marginTop: u(12), paddingHorizontal: u(L.sheetPadX) }}>
          {bindings.otpError ? (
            <Text style={{ color: '#DC2626', fontSize: u(12), marginTop: u(4) }}>{bindings.otpError}</Text>
          ) : null}
          <OtpInputRow
            sx={sx}
            value={bindings.accountOtp}
            onChange={bindings.onAccountOtpChange}
            length={OTP_LENGTH}
            boxSize={L.otpBoxSize}
            boxGap={L.otpBoxGap}
            boxRadius={L.otpBoxRadius}
            digitFontSize={L.otpDigitFontSize}
            digitLineHeight={L.otpDigitLineHeight}
            marginBottom={0}
          />
        </View>

        <SheetDualButtons
          u={u}
          primaryLabel={bindings.isVerifyingOtp ? 'Verifying…' : copy.verifyOtp}
          onCancel={onBackToEmail}
          onPrimary={onVerify}
        />

        <OtpTimer sx={sx} seconds={bindings.otpCountdown} marginTop={15} />
        <ResendCodeRow
          sx={sx}
          onPress={bindings.onResendOtp}
          disabled={bindings.otpCountdown > 0}
          marginTop={17}
        />
      </View>
    </View>
  );
}

function ChangePasswordSheetPanel({
  u,
  sx,
  screenWidth,
  bottomInset,
  bindings,
  onClose,
  onUpdate,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  bindings: ProfileAccountSheetBindings;
  onClose: () => void;
  onUpdate: () => void;
}) {
  const L = PROFILE_ACCOUNT_SHEET_LAYOUT;
  const copy = PROFILE_ACCOUNT_SHEET_COPY;
  const LockIcon = PROFILE_ACCOUNT_SHEET_ICONS.lock;
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const sheetWidth = u(L.sheetWidth);

  return (
    <View
      style={{
        position: 'absolute',
        left: (screenWidth - sheetWidth) / 2,
        bottom: bottomInset + u(L.sheetBottom),
        width: sheetWidth,
      }}
    >
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: u(L.sheetRadius),
          minHeight: u(L.formSheetPasswordHeight),
          paddingBottom: u(8),
        }}
      >
        <SheetHandle u={u} />
        <View style={{ marginTop: u(16) }}>
          <HeroIconBadge u={u} Icon={LockIcon} iconWidth={23.4} iconHeight={28.4} />
        </View>
        <Text
          style={{
            marginTop: u(16),
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.formTitleSize),
            lineHeight: u(33),
            color: '#070606',
            textAlign: 'center',
            textTransform: 'capitalize',
          }}
        >
          {copy.passwordTitle}
        </Text>
        <Text
          style={{
            marginTop: u(8),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.formSubtitleSize),
            lineHeight: u(20),
            color: '#2a2929',
            textAlign: 'center',
            paddingHorizontal: u(24),
          }}
        >
          {copy.passwordSubtitle}
        </Text>

        <View style={{ marginTop: u(24), paddingHorizontal: u(L.sheetPadX) }}>
          {bindings.passwordError ? (
            <Text style={{ color: '#DC2626', fontSize: u(12), marginBottom: u(8) }}>{bindings.passwordError}</Text>
          ) : null}
          <PasswordField
            u={u}
            sx={sx}
            label={copy.currentPasswordLabel}
            value={bindings.oldPassword}
            onChangeText={bindings.onOldPasswordChange}
            visible={showCurrent}
            onToggleVisible={() => setShowCurrent((v) => !v)}
          />
          <PasswordField
            u={u}
            sx={sx}
            label={copy.newPasswordLabel}
            value={bindings.newPassword}
            onChangeText={bindings.onNewPasswordChange}
            visible={showNext}
            onToggleVisible={() => setShowNext((v) => !v)}
          />
          <PasswordField
            u={u}
            sx={sx}
            label={copy.confirmPasswordLabel}
            value={bindings.confirmPassword}
            onChangeText={bindings.onConfirmPasswordChange}
            visible={showConfirm}
            onToggleVisible={() => setShowConfirm((v) => !v)}
          />
        </View>

        <SheetDualButtons
          u={u}
          primaryLabel={bindings.isUpdatingPassword ? 'Updating…' : copy.update}
          onCancel={onClose}
          onPrimary={onUpdate}
        />
      </View>
    </View>
  );
}

export type ProfileAccountSheetMode =
  | 'account'
  | 'changeEmail'
  | 'changePassword'
  | 'verifyOtp'
  | null;

export function ProfileAccountSheets({
  u,
  sx,
  screenWidth,
  bottomInset,
  mode,
  bindings,
  onClose,
  onOpenChangeEmail,
  onOpenChangePassword,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  mode: ProfileAccountSheetMode;
  bindings: ProfileAccountSheetBindings;
  onClose: () => void;
  onOpenChangeEmail: () => void;
  onOpenChangePassword: () => void;
}) {
  const visible = mode !== null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close sheet">
        <Pressable style={styles.sheetHost} onPress={(e) => e.stopPropagation()}>
          {mode === 'account' ? (
            <ProfileAccountSheetPanel
              u={u}
              sx={sx}
              screenWidth={screenWidth}
              bottomInset={bottomInset}
              onClose={onClose}
              onChangeEmail={onOpenChangeEmail}
              onChangePassword={onOpenChangePassword}
            />
          ) : null}
          {mode === 'changeEmail' ? (
            <ChangeEmailSheetPanel
              u={u}
              sx={sx}
              screenWidth={screenWidth}
              bottomInset={bottomInset}
              bindings={bindings}
              onClose={onClose}
              onSendCode={bindings.onSendEmailCode}
            />
          ) : null}
          {mode === 'changePassword' ? (
            <ChangePasswordSheetPanel
              u={u}
              sx={sx}
              screenWidth={screenWidth}
              bottomInset={bottomInset}
              bindings={bindings}
              onClose={onClose}
              onUpdate={bindings.onUpdatePassword}
            />
          ) : null}
          {mode === 'verifyOtp' ? (
            <VerifyOtpSheetPanel
              u={u}
              sx={sx}
              screenWidth={screenWidth}
              bottomInset={bottomInset}
              bindings={bindings}
              onClose={onClose}
              onBackToEmail={onOpenChangeEmail}
              onVerify={bindings.onVerifyOtp}
            />
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheetHost: {
    flex: 1,
    justifyContent: 'flex-end',
  },
});
