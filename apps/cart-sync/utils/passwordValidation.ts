export const PASSWORD_MIN_LENGTH = 8;

const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/;

export type PasswordRuleId = 'length' | 'uppercase' | 'special';

export interface PasswordRule {
  id: PasswordRuleId;
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: PasswordRule[] = [
  {
    id: 'length',
    label: 'At least 8 characters',
    test: (password) => password.length >= PASSWORD_MIN_LENGTH,
  },
  {
    id: 'uppercase',
    label: 'At least 1 uppercase letter',
    test: (password) => /[A-Z]/.test(password),
  },
  {
    id: 'special',
    label: 'At least 1 special character',
    test: (password) => SPECIAL_CHAR_REGEX.test(password),
  },
];

export const PASSWORD_REQUIREMENTS_SUMMARY =
  '8+ characters, 1 uppercase letter, 1 special character';

export function getPasswordRuleResults(password: string) {
  return PASSWORD_RULES.map((rule) => ({
    ...rule,
    passed: rule.test(password),
  }));
}

export function validatePassword(password: string): {
  valid: boolean;
  message: string;
  failedRuleIds: PasswordRuleId[];
} {
  const failed = PASSWORD_RULES.filter((rule) => !rule.test(password));
  if (failed.length === 0) {
    return { valid: true, message: '', failedRuleIds: [] };
  }

  const missing = failed.map((rule) => rule.label.toLowerCase()).join(', ');
  return {
    valid: false,
    message: `Password must include: ${missing}.`,
    failedRuleIds: failed.map((rule) => rule.id),
  };
}

export function getPasswordErrorMessage(password: string): string | undefined {
  const result = validatePassword(password);
  return result.valid ? undefined : result.message;
}
