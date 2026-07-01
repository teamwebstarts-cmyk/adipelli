export type PromoEarningsPayload = {
  coinsCredited: number;
  claimsCompleted?: number;
  perPromo?: Array<{
    productName?: string;
  }>;
};

export function buildPromoEarningsToastMessage(
  promoEarnings: PromoEarningsPayload | null | undefined,
): string | null {
  if (!promoEarnings || promoEarnings.coinsCredited <= 0) return null;
  const first = promoEarnings.perPromo?.[0];
  const productName = first?.productName ?? 'promo product';
  const extra =
    (promoEarnings.claimsCompleted ?? 0) > 1
      ? ` (+${(promoEarnings.claimsCompleted ?? 0) - 1} more)`
      : '';
  return `+${promoEarnings.coinsCredited} coins earned for ${productName}${extra}`;
}
