import type { PaymentStatus } from '../payment-status';

export type { PaymentStatus };

export interface TransferPaymentSummaryResponse {
    status: PaymentStatus;
    overdueDays: number | null;
    remaining: number;
}

export interface TransferPaymentAlertReceiverResponse {
    receiverId: number;
    receiverName: string;
}

export interface TransferPaymentDebtorResponse {
    receiverId: number;
    receiverName: string;
    debt: number;
    overdue: number;
    linesCount: number;
}

export interface TransferPaymentOverviewItemResponse {
    transferId: number;
    cargo: string;
    transporterName: string;
    receiverIds: number[];
    receiverNames: string[];
    share: number | null;
    paid: number;
    remaining: number | null;
    dueDate: string | null;
    delayDays: number | null;
    isDelayException: boolean;
    status: PaymentStatus;
    overdueDays: number | null;
}

export interface TransferPaymentOverviewPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface TransferPaymentOverviewListResponse {
    debtors: TransferPaymentDebtorResponse[];
    unassignedDebt: number;
    overdueTransfersCount: number;
    items: TransferPaymentOverviewItemResponse[];
    pagination: TransferPaymentOverviewPagination;
}

export interface TransferPaymentAlertResponse {
    shouldShow: boolean;
    overdueReceivers: TransferPaymentAlertReceiverResponse[];
}

export interface TransferPaymentShareResponse {
    receiverId: number;
    receiverName: string;
    amount: number | null;
    paidAmount: number;
    remainingAmount: number | null;
    isFullyPaid: boolean;
    delayDays: number;
    isDelayException: boolean;
    dueDate: string | null;
    status: PaymentStatus;
    overdueDays: number | null;
}

export interface TransferPaymentUserResponse {
    id: number;
    nickname: string;
}

export interface TransferPaymentEntryResponse {
    id: number;
    receiverId: number;
    receiverName: string;
    amount: number;
    paidAt: string;
    createdAt: string;
    createdBy: TransferPaymentUserResponse | null;
}

export interface TransferPaymentDeletedEntryResponse extends TransferPaymentEntryResponse {
    deletedAt: string;
    deletedBy: TransferPaymentUserResponse | null;
    deletedComment: string | null;
}

export interface TransferPaymentDetailsResponse {
    transferId: number;
    transporter: {
        id: number;
        name: string;
    };
    totalDebt: number;
    totalPaid: number;
    totalRemaining: number;
    sharesLocked: boolean;
    sharesAssigned: boolean;
    shares: TransferPaymentShareResponse[];
    payments: TransferPaymentEntryResponse[];
    deletedPayments: TransferPaymentDeletedEntryResponse[];
    paymentSummary: TransferPaymentSummaryResponse;
    paymentAlert: TransferPaymentAlertResponse;
}
