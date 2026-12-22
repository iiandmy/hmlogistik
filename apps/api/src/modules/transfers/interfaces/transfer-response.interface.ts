import type { TransferFileResponse } from '../../files/interfaces/transfer-file-response.interface';
import type { TransferPaymentSummaryResponse } from '../../transfer-payment-details/interfaces/transfer-payment-details-response.interface';

export interface TransferReceiverResponse {
    id: number;
    name: string;
}

export interface TransferDelayRuleResponse {
    receiverId: number;
    receiverName: string;
    paymentDelayDays: number;
}

export interface TransferTransporterResponse {
    id: number;
    name: string;
    type: 'Rail';
    paymentDelayDays: number;
    paymentDelayExceptions: TransferDelayRuleResponse[];
}

export interface TransferResponse {
    id: number;
    createdAt: string | null;
    shippedAt: string | null;
    declarationDate: string | null;
    actDate: string | null;
    isReceiversEditable: boolean;
    isPriceEditable: boolean;
    paymentSummary: TransferPaymentSummaryResponse;
    legacyTransporter: string | null;
    legacyReceiver: string | null;
    transporter: TransferTransporterResponse;
    receivers: TransferReceiverResponse[];
    container: string | null;
    price: number;
    cargo: string;
    files: TransferFileResponse[];
}

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedTransfersResponse {
    items: TransferResponse[];
    pagination: PaginationMeta;
}
