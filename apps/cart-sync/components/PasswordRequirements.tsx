import React from 'react';
import { Platform, Text, View } from 'react-native';
import { getPasswordRuleResults } from '../utils/passwordValidation';

const COLORS = {
  error: '#f51414',
  hint: '#3e4958',
  passed: '#083b30',
  pending: '#9a9a9a',
};

type Props = {
  password: string;
  errorMessage?: string;
  fontSize?: number;
  marginTop?: number;
};

export default function PasswordRequirements({
  password,
  errorMessage,
  fontSize = 12,
  marginTop = 8,
}: Props) {
  const rules = getPasswordRuleResults(password);
  const showRuleState = password.length > 0;

  return (
    <View style={{ marginTop }}>
      {errorMessage ? (
        <Text
          style={{
            fontFamily: 'Inter_400Regular',
            fontSize,
            color: COLORS.error,
            marginBottom: 6,
          }}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        >
          {errorMessage}
        </Text>
      ) : null}
      {rules.map((rule) => (
        <Text
          key={rule.id}
          style={{
            fontFamily: 'Inter_400Regular',
            fontSize,
            color: showRuleState
              ? rule.passed
                ? COLORS.passed
                : COLORS.pending
              : COLORS.hint,
            marginTop: 2,
          }}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        >
          {showRuleState ? (rule.passed ? '✓ ' : '• ') : '• '}
          {rule.label}
        </Text>
      ))}
    </View>
  );
}
