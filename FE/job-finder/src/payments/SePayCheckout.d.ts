interface HistoryEntry {
    transactionId: number;
    orderCode?: string | null;
    packageName?: string | null;
    amount: number;
    status?: string | null;
}
export function PaymentHistory(props: {
    history?: HistoryEntry[];
    onOpen: (id: number) => void;
    onRefresh?: () => Promise<void>;
}): import('react').ReactElement | null;

export default function SePayCheckout(props: {
    orderId: number;
    loadOrder: (id: number) => Promise<unknown>;
    onChange: () => Promise<void>;
    onClose: () => void;
    onRenew: (id: number) => void;
    cancelOrder: (id: number) => Promise<unknown>;
}): import('react').ReactElement;
