import type { AviaTransferFileDto, AviaTransferFormValues } from '~api/avia-transfers';
import { mapAviaTransferDtoToForm, useAviaTransferDetail } from '~api/avia-transfers';

interface UseAviaTransferResult {
    transfer: AviaTransferFormValues | null;
    files: AviaTransferFileDto[];
    isLoading: boolean;
    isError: boolean;
}

export const useAviaTransfer = (id: string): UseAviaTransferResult => {
    const { data, isLoading, isError } = useAviaTransferDetail({ id });

    if (isError || !data) {
        return {
            transfer: null,
            files: [],
            isLoading,
            isError,
        };
    }

    const { transfer, files } = mapAviaTransferDtoToForm(data);

    return {
        transfer,
        files,
        isLoading,
        isError: false,
    };
};
