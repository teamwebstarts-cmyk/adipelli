const EMAIL_SEND_FAILURE =
  'Unable to send verification email right now. Please try again in a few minutes.';

const ALREADY_REGISTERED =
  'This email is already registered. Please sign in instead.';

export function isAlreadyRegisteredMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('already registered') ||
    lower.includes('already exists') ||
    lower.includes('sign in instead')
  );
}

export function getAuthErrorMessage(error: unknown): string {
  if (!error) return 'Something went wrong. Please try again.';

  const responseMessage = (error as { response?: { data?: { message?: string } } })?.response
    ?.data?.message;
  if (responseMessage) return normalizeAuthErrorMessage(responseMessage);

  const message = (error as { message?: string })?.message;
  if (message) {
    if (/network error/i.test(message)) {
      return 'No internet connection. Please check your network and try again.';
    }
    return normalizeAuthErrorMessage(message);
  }

  return 'Something went wrong. Please try again.';
}

function normalizeAuthErrorMessage(message: string): string {
  const lower = message.toLowerCase();
  if (
    lower.includes('failed to send email') ||
    lower.includes('failed to send verification') ||
    lower.includes('timeout') ||
    lower.includes('etimedout') ||
    lower.includes('econnrefused') ||
    lower.includes('smtp')
  ) {
    return EMAIL_SEND_FAILURE;
  }
  if (isAlreadyRegisteredMessage(message)) {
    return ALREADY_REGISTERED;
  }
  return message;
}

if (__DEV__) {
  const assert = (cond: boolean, msg: string) => {
    if (!cond) throw new Error(msg);
  };
  assert(
    getAuthErrorMessage({ response: { data: { message: 'Failed to send email: Timeout' } } }) ===
      EMAIL_SEND_FAILURE,
    'email failure mapping',
  );
  assert(isAlreadyRegisteredMessage('This email is already registered. Please sign in instead.'));
}
