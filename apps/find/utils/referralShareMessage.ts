export type ReferralShareParams = {
  code: string;
  link?: string;
  referrerReward?: number;
  friendReward?: number;
};

/** Well-formatted invite text for WhatsApp, SMS, and the system share sheet. */
export function buildReferralShareMessage({
  code,
  link,
  referrerReward = 50,
  friendReward = 50,
}: ReferralShareParams): string {
  const trimmedCode = String(code).trim().toUpperCase();
  const trimmedLink = (link?.trim() || `https://findapp.in/ref/${trimmedCode}`).replace(/\/$/, '');

  const rewardLine =
    referrerReward === friendReward
      ? `When you sign up with my code and complete your first receipt scan, we each get ${referrerReward} coins.`
      : `Sign up with my code and complete your first scan — you get ${friendReward} coins and I get ${referrerReward} coins.`;

  return [
    'Hey! 👋',
    '',
    "I've been using Fyngo to discover local deals and earn coins on every receipt scan — thought you'd love it too.",
    '',
    `🎁 ${rewardLine}`,
    '',
    `➡️ My referral code: ${trimmedCode}`,
    '',
    `Join here: ${trimmedLink}`,
    '',
    'Download Fyngo, create your account, and enter the code when you sign up. It only takes a minute!',
    '',
    'See you on Fyngo 🧡',
  ].join('\n');
}

if (__DEV__) {
  const sample = buildReferralShareMessage({ code: 'FIND-BPPZ3F' });
  console.assert(sample.includes('FIND-BPPZ3F'));
  console.assert(sample.includes('https://findapp.in/ref/FIND-BPPZ3F'));
  console.assert(sample.includes('first receipt scan'));
}
