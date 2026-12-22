export type PaymentStatusDto = 'paid' | 'overdue' | 'awaiting' | 'noAct' | 'noShares';

export interface TransferPaymentSummaryDto {
    status: PaymentStatusDto;
    overdueDays: number | null;
    remaining: number;
}

export interface TransferPaymentAlertDto {
    shouldShow: boolean;
    overdueReceivers: Array<{
        receiverId: number;
        receiverName: string;
    }>;
}

export interface TransferPaymentShareDto {
    receiverId: number;
    receiverName: string;
    amount: number | null;
    paidAmount: number;
    remainingAmount: number | null;
    isFullyPaid: boolean;
    delayDays: number;
    isDelayException: boolean;
    dueDate: string | null;
    status: PaymentStatusDto;
    overdueDays: number | null;
}

export interface TransferPaymentUserDto {
    id: number;
    nickname: string;
}

export interface TransferPaymentEntryDto {
    id: number;
    receiverId: number;
    receiverName: string;
    amount: number;
    paidAt: string;
    createdAt: string;
    createdBy: TransferPaymentUserDto | null;
}

export interface TransferPaymentDeletedEntryDto extends TransferPaymentEntryDto {
    deletedAt: string;
    deletedBy: TransferPaymentUserDto | null;
    deletedComment: string | null;
}

export interface TransferPaymentDetailsDto {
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
    shares: TransferPaymentShareDto[];
    payments: TransferPaymentEntryDto[];
    deletedPayments: TransferPaymentDeletedEntryDto[];
    paymentSummary: TransferPaymentSummaryDto;
    paymentAlert: TransferPaymentAlertDto;
}

export interface TransferPaymentDebtorDto {
    receiverId: number;
    receiverName: string;
    debt: number;
    overdue: number;
    linesCount: number;
}

export interface TransferPaymentOverviewItemDto {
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
    status: PaymentStatusDto;
    overdueDays: number | null;
}

export interface TransferPaymentOverviewPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface TransferPaymentOverviewListResponse {
    debtors: TransferPaymentDebtorDto[];
    unassignedDebt: number;
    overdueTransfersCount: number;
    items: TransferPaymentOverviewItemDto[];
    pagination: TransferPaymentOverviewPagination;
}

export interface GetTransferPaymentOverviewParams {
    status?: 'unpaid' | 'overdue' | 'paid' | 'all';
    receiverId?: number;
    q?: string;
    page?: number;
    limit?: number;
}

export interface UpdateTransferPaymentDetailsPayload {
    shares?: Array<{
        receiverId: number;
        amount: number | null;
    }>;
    newPayments?: Array<{
        receiverId: number;
        amount: number;
        paidAt: string;
    }>;
}
