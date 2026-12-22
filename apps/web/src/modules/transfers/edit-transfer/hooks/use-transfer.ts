import type { TransferFormValues } from '~utils/types/types';
import { mapTransferDtoToForm, useTransferDetail } from '~api/transfers';

interface UseTransferResult {
    transfer: TransferFormValues | null;
    transferMeta: {
        id: number;
        shippedAt: string | null;
        paymentSummary: import('~api/transfers').TransferDto['paymentSummary'];
        isReceiversEditable: boolean;
        isPriceEditable: boolean;
    } | null;
    files: import('~api/transfers').TransferFileDto[];
    isLoading: boolean;
    isError: boolean;
}

export const useTransfer = (id: string): UseTransferResult => {
    const { data, isLoading, isError } = useTransferDetail({ id });

    if (isError || !data) {
        return {
            transfer: null,
            transferMeta: null,
            files: [],
            isLoading,
            isError,
        };
    }

    const { transfer, files } = mapTransferDtoToForm(data);

    return {
        transfer,
        transferMeta: {
            id: data.id,
            shippedAt: data.shippedAt,
            paymentSummary: data.paymentSummary,
            isReceiversEditable: data.isReceiversEditable,
            isPriceEditable: data.isPriceEditable,
        },
        files,
        isLoading,
        isError: false,
    };
};
