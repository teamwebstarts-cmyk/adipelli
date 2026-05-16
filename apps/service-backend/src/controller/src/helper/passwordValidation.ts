import { Exception } from "../../../utils/src/exception";

export const PASSWORD_MIN_LENGTH = 8;

const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/;

const PASSWORD_RULES = [
  {
    label: "at least 8 characters",
    test: (password: string) => password.length >= PASSWORD_MIN_LENGTH,
  },
  {
    label: "at least 1 uppercase letter",
    test: (password: string) => /[A-Z]/.test(password),
  },
  {
    label: "at least 1 special character",
    test: (password: string) => SPECIAL_CHAR_REGEX.test(password),
  },
];

export function validatePassword(password: string): { valid: boolean; message: string } {
  const failed = PASSWORD_RULES.filter((rule) => !rule.test(password));
  if (failed.length === 0) {
    return { valid: true, message: "" };
  }

  const missing = failed.map((rule) => rule.label).join(", ");
  return {
    valid: false,
    message: `Password must include ${missing}.`,
  };
}

export function assertPasswordStrength(password: string): void {
  const { valid, message } = validatePassword(password);
  if (!valid) {
    throw new Exception(message, Exception.Type.InvalidParam);
  }
}
