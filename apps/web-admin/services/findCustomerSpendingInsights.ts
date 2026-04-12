import { apiWithAuth } from "./utils";

export interface FindCustomerSpendingPeriod {
  weeks: number;
  rangeStart: string;
  rangeEnd: string;
}

export interface FindCustomerSpendingSummary {
  totalSpend: number;
  receiptCount: number;
  uniqueCustomers: number;
  avgReceipt: number;
  avgSpendPerActiveCustomer: number;
}

export interface FindCustomerWeeklyBucket {
  index: number;
  weekStart: string;
  weekLabel: string;
  totalSpend: number;
  receiptCount: number;
}

export interface FindCustomerTopLineItem {
  name: string;
  spend: number;
  lines: number;
}

export interface FindCustomerSpendingInsights {
  period: FindCustomerSpendingPeriod;
  summary: FindCustomerSpendingSummary;
  weekly: FindCustomerWeeklyBucket[];
  topLineItems: FindCustomerTopLineItem[];
}

class FindCustomerSpendingInsightsService {
  async get(weeks: number = 8): Promise<FindCustomerSpendingInsights> {
    const w = Math.min(52, Math.max(1, Math.floor(weeks)));
    return await apiWithAuth.get(
      `purchases/admin/find-customer-spending-insights?weeks=${w}`
    );
  }
}

export const findCustomerSpendingInsightsService = new FindCustomerSpendingInsightsService();
