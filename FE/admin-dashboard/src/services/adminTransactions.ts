import api from "./apiConfig";

export interface PackageOrder {
  transactionId: number;
  userId: number | null;
  companyName?: string | null;
  packageName?: string | null;
  orderCode?: string | null;
  amount: number | null;
  status: string;
}

export interface ReviewItem extends PackageOrder {
  receiptId?: string;
  receivedAmount?: number;
  receivedAt?: string;
  expiresAt?: string;
  reviewReason?: string;
}

export interface HistoryItem extends PackageOrder {
  createdAt: string | null;
  paidAt: string | null;
  activatedAt: string | null;
  receipts: {
    id: string;
    amount: number;
    receivedAt: string;
    applied: boolean;
    reviewReason: string | null;
    reviewedBy: number | null;
    reviewedAt: string | null;
  }[];
}

export type HistoryPage = { items: HistoryItem[]; total: number; pageSize: number };

const url = "/api/admin/transactions";

export const adminTransactions = {
  queue: (signal: AbortSignal) => api.get<ReviewItem[]>(url, { signal }),
  history: (search: string, status: string, page: number, signal: AbortSignal) =>
    api.get<HistoryPage>(url + "/history", { params: { search, status, page }, signal }),
  confirm: (item: ReviewItem) => api.put(`${url}/${item.transactionId}/confirm`, null, {
    params: { receiptId: item.receiptId },
  }),
  close: (item: ReviewItem) =>
    api.put(`${url}/${item.transactionId}/receipts/${item.receiptId}/close`),
};
