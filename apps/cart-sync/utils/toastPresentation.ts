import type { FigmaToastVariant } from '../constants/figmaToastTheme';

/** Max product/entity name length before switching from inline-rich to title + body. */
export const TOAST_PRODUCT_NAME_INLINE_MAX = 34;

/** Max characters for a toast title line (ellipsis after). */
export const TOAST_TITLE_MAX_CHARS = 42;

/** Max characters for a single-line toast body. */
export const TOAST_SINGLE_LINE_MAX_CHARS = 96;

const SUCCESS_PRODUCT_SUFFIXES = [
  ' has been added to your cart!',
  ' has been added to your inventory!',
  ' added to cart!',
  ' added to your cart!',
] as const;

export function truncateToastLabel(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, Math.max(0, max - 1)).trim()}…`;
}

function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function splitProductSuccessMessage(
  message: string,
): { productName: string; suffix: string } | null {
  for (const suffix of SUCCESS_PRODUCT_SUFFIXES) {
    const idx = message.indexOf(suffix);
    if (idx > 0) {
      return {
        productName: message.slice(0, idx).trim(),
        suffix: suffix.trim(),
      };
    }
  }

  const hasBeenIdx = message.indexOf(' has been ');
  if (hasBeenIdx > 0) {
    return {
      productName: message.slice(0, hasBeenIdx).trim(),
      suffix: message.slice(hasBeenIdx + 1).trim(),
    };
  }

  const addedIdx = message.indexOf(' added to ');
  if (addedIdx > 0) {
    return {
      productName: message.slice(0, addedIdx).trim(),
      suffix: message.slice(addedIdx + 1).trim(),
    };
  }

  return null;
}

/** Map common auth / validation errors to consistent title + body roles. */
function normalizeCredentialError(
  message: string,
  explicitTitle?: string,
): { title?: string; message: string } | null {
  if (explicitTitle?.trim()) return null;

  const colonIdx = message.indexOf(':');
  if (colonIdx > 0 && colonIdx < 48) return null;

  const lower = message.toLowerCase();

  if (/access denied|store owners|managers only|customers should use/i.test(lower)) {
    return {
      title: 'Access Denied',
      message:
        'This app is for store owners and managers only. Customers should use the Find app.',
    };
  }

  if (
    /invalid credentials|wrong email|wrong password|incorrect password|invalid email or password/i.test(
      lower,
    )
  ) {
    return {
      title: 'Invalid Credentials',
      message:
        'You have entered wrong email or password. Please verify and try again.',
    };
  }

  if (/google sign in failed|google sign up failed/i.test(lower)) {
    const detail = message.replace(/^google sign (in|up) failed:?\s*/i, '').trim();
    return {
      title: 'Google Sign In Failed',
      message: detail || 'Please try again or check your network.',
    };
  }

  if (/sign in failed|sign-in failed/i.test(lower)) {
    const detail = message.replace(/^sign[- ]in failed:?\s*/i, '').trim();
    return {
      title: 'Sign In Failed',
      message: detail || 'Please try again.',
    };
  }

  if (/session expired|log in again|login again/i.test(lower)) {
    return {
      title: 'Session Expired',
      message: message,
    };
  }

  if (/authentication failed/i.test(lower)) {
    return {
      title: 'Authentication Failed',
      message: 'Please try again.',
    };
  }

  if (/please fill all fields|fill all required fields/i.test(lower)) {
    return { message: 'Please fill all fields' };
  }

  if (/verification code sent|email verified successfully/i.test(lower)) {
    return null;
  }

  return null;
}

function normalizeSuccessMessage(
  message: string,
  explicitTitle?: string,
): { title?: string; message: string } {
  if (explicitTitle?.trim()) {
    const name = explicitTitle.trim();
    if (name.length > TOAST_PRODUCT_NAME_INLINE_MAX) {
      return {
        title: truncateToastLabel(name, TOAST_TITLE_MAX_CHARS),
        message: message.trim(),
      };
    }
    return { title: name, message: message.trim() };
  }

  const split = splitProductSuccessMessage(message);
  if (!split) {
    return { message: truncateToastLabel(message, TOAST_SINGLE_LINE_MAX_CHARS) };
  }

  const { productName, suffix } = split;
  if (productName.length > TOAST_PRODUCT_NAME_INLINE_MAX) {
    return {
      title: truncateToastLabel(productName, TOAST_TITLE_MAX_CHARS),
      message: capitalizeFirst(suffix),
    };
  }

  return { message };
}

function normalizeErrorMessage(
  message: string,
  explicitTitle?: string,
): { title?: string; message: string } {
  const credential = normalizeCredentialError(message, explicitTitle);
  if (credential) return credential;

  let msg = message.trim();
  let title = explicitTitle?.trim();

  if (title && title.length > TOAST_TITLE_MAX_CHARS) {
    title = truncateToastLabel(title, TOAST_TITLE_MAX_CHARS);
  }

  if (!title && msg.length > TOAST_SINGLE_LINE_MAX_CHARS) {
    msg = truncateToastLabel(msg, TOAST_SINGLE_LINE_MAX_CHARS);
  }

  return { title, message: msg };
}

function normalizeWarningMessage(
  message: string,
  explicitTitle?: string,
): { title?: string; message: string } {
  let msg = message.trim();
  let title = explicitTitle?.trim();

  if (title && title.length > TOAST_TITLE_MAX_CHARS) {
    title = truncateToastLabel(title, TOAST_TITLE_MAX_CHARS);
  }

  if (!title && msg.length > TOAST_SINGLE_LINE_MAX_CHARS) {
    msg = truncateToastLabel(msg, TOAST_SINGLE_LINE_MAX_CHARS);
  }

  return { title, message: msg };
}

/**
 * Normalize copy and title/body roles before showing a toast app-wide.
 */
export function prepareToastPresentation(
  type: FigmaToastVariant,
  message: string,
  explicitTitle?: string,
): { message: string; title?: string } {
  switch (type) {
    case 'success':
      return normalizeSuccessMessage(message, explicitTitle);
    case 'error':
      return normalizeErrorMessage(message, explicitTitle);
    case 'warning':
      return normalizeWarningMessage(message, explicitTitle);
    case 'info':
    default: {
      let msg = message.trim();
      let title = explicitTitle?.trim();
      if (title && title.length > TOAST_TITLE_MAX_CHARS) {
        title = truncateToastLabel(title, TOAST_TITLE_MAX_CHARS);
      }
      if (!title && msg.length > TOAST_SINGLE_LINE_MAX_CHARS) {
        msg = truncateToastLabel(msg, TOAST_SINGLE_LINE_MAX_CHARS);
      }
      return { message: msg, title };
    }
  }
}

/** Suggested auto-dismiss duration by message shape. */
export function toastDurationForMessage(
  type: FigmaToastVariant,
  message: string,
  title?: string,
): number {
  const full = `${title ?? ''} ${message}`.trim();
  const isNetwork =
    /unable to connect|internet connection|temporarily unavailable|server error/i.test(
      full,
    );
  const isLong = full.length > 72 || message.includes('\n');

  if (type === 'error' && (isNetwork || isLong)) return 5000;
  if (type === 'error') return 4000;
  if (type === 'warning') return 4500;
  if (type === 'success' && isLong) return 3500;
  return 3000;
}
