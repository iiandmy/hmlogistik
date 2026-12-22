import type { GetTransferPaymentOverviewParams } from '../types';

export const transferPaymentDetailsKeys = {
    all: ['transfer-payment-details'] as const,
    list: (params: GetTransferPaymentOverviewParams) => ['transfer-payment-details', 'list', params] as const,
    detail: (transferId: string) => ['transfer-payment-details', 'detail', transferId] as const,
};
