import { apiWithAuth } from "./utils";
import type { TaskLevel } from "@adipeli/shared-types/src/task";

export type PromoEarningsSummary = {
  coinsCredited: number;
  claimsCompleted?: number;
  perPromo?: Array<{
    promoProductId?: string;
    productName?: string;
    coinReward?: number;
    claimCompleted?: boolean;
    claimsCompleted?: number;
  }>;
};

export type ReceiptRewardsSummary = {
  linesParsed: number;
  cashbackCredited: number;
  tier: TaskLevel;
  monthSpend?: number;
  unlockSilver?: boolean;
  unlockGold?: boolean;
  promoEarnings?: PromoEarningsSummary;
};

export type DigitalReceiptListItem = {
  _id: string;
  createdAt: string;
  grandTotal: number;
  lineCount: number;
  notes?: string;
};

export type DigitalReceiptsResponse = {
  totalSpending: number;
  receipts: DigitalReceiptListItem[];
};

export type CustomerReceiptLine = {
  name: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
};

export type CustomerReceiptDetail = {
  _id: string;
  createdAt: string;
  notes?: string;
  merchantName?: string;
  merchantAddress?: string;
  totals: { subTotal: number; tax: number; grandTotal: number };
  items: CustomerReceiptLine[];
};

/** ponytail: errors propagate to apiConfig global handler (SVC-L4) */
class PurchaseRewardsService {
  private readonly mountPath = "purchases";

  async listDigitalReceipts(): Promise<DigitalReceiptsResponse> {
    return (await apiWithAuth.get(`${this.mountPath}/my-digital-receipts`)) as DigitalReceiptsResponse;
  }

  async getCustomerReceipt(id: string): Promise<CustomerReceiptDetail> {
    return (await apiWithAuth.get(`${this.mountPath}/customer-receipt/${id}`)) as CustomerReceiptDetail;
  }

  async fromReceiptRewards(body: {
    imageBase64: string;
    mimeType?: string;
    rewardsTier: TaskLevel;
  }): Promise<{ summary: ReceiptRewardsSummary }> {
    return (await apiWithAuth.post(`${this.mountPath}/from-receipt-rewards`, body, {
      timeout: 180000,
    })) as { summary: ReceiptRewardsSummary };
  }
}

export const purchaseRewardsService = new PurchaseRewardsService();
