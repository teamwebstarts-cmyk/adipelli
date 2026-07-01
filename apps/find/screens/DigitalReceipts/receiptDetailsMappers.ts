import type { CustomerReceiptDetail } from '../../services/purchaseRewards';

export type ReceiptDetailsDisplay = {
  headerSubtitle: string;
  successSubtitle: string;
  merchantName: string;
  merchantAddress: string | null;
  storeCategory: string;
};

const DEFAULT_MERCHANT = 'Scanned Store';

/** Rewards `notes` are internal status copy — never show them as store name or header text. */
export function mapReceiptDetailsDisplay(
  detail: CustomerReceiptDetail,
): ReceiptDetailsDisplay {
  const merchantName = detail.merchantName?.trim() || DEFAULT_MERCHANT;
  const merchantAddress = detail.merchantAddress?.trim() || null;

  const headerSubtitle = 'Your scans & spend';
  const successSubtitle =
    merchantName !== DEFAULT_MERCHANT
      ? `Your purchase at ${merchantName} is complete`
      : 'Your receipt scan is complete';

  return {
    headerSubtitle,
    successSubtitle,
    merchantName,
    merchantAddress,
    storeCategory: 'Merchant',
  };
}

if (require.main === module) {
  const sample: CustomerReceiptDetail = {
    _id: 'abc',
    createdAt: new Date().toISOString(),
    notes:
      'Rewards receipt scan (bronze). No cashback yet — need 10 receipts in one day or $200 total spending (today: 1 receipt(s), $76.55). When you qualify, 0.8% of that day’s total applies once. Tender: DISCOVER.',
    merchantName: 'Taco Bell',
    merchantAddress: '450 Bergen St — Brooklyn, NY',
    totals: { subTotal: 63.26, tax: 3.3, grandTotal: 76.55 },
    items: [],
  };
  const d = mapReceiptDetailsDisplay(sample);
  console.assert(d.headerSubtitle === 'Your scans & spend');
  console.assert(d.merchantName === 'Taco Bell');
  console.assert(!d.successSubtitle.includes('cashback'));
  console.assert(d.successSubtitle.includes('Taco Bell'));
}
