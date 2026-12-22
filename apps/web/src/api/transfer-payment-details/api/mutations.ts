import type { UseMutationOptions, UseMutationResult } from '@tanstack/react-query';
import type { TransferPaymentDetailsDto, UpdateTransferPaymentDetailsPayload } from '../types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { transferKeys } from '~api/transfers';
import { transferPaymentDetailsApi } from './client';
import { transferPaymentDetailsKeys } from './queryKeys';

const invalidatePaymentCaches = (
    queryClient: ReturnType<typeof useQueryClient>,
    transferId: string,
): void => {
    queryClient.invalidateQueries({ queryKey: transferPaymentDetailsKeys.detail(transferId) });
    queryClient.invalidateQueries({ queryKey: transferPaymentDetailsKeys.all });
    queryClient.invalidateQueries({ queryKey: transferKeys.detail(transferId) });
    queryClient.invalidateQueries({ queryKey: transferKeys.all });
};

export const useUpdateTransferPaymentDetails = (
    params: { transferId: string },
    options?: UseMutationOptions<TransferPaymentDetailsDto, Error, UpdateTransferPaymentDetailsPayload>,
): UseMutationResult<TransferPaymentDetailsDto, Error, UpdateTransferPaymentDetailsPayload> => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: payload => transferPaymentDetailsApi.updateByTransferId(params.transferId, payload),
        onSuccess: (...args) => {
            invalidatePaymentCaches(queryClient, params.transferId);
            options?.onSuccess?.(...args);
        },
    });
};

export const useSoftDeleteTransferPayment = (
    params: { transferId: string },
    options?: UseMutationOptions<TransferPaymentDetailsDto, Error, { paymentId: number; comment?: string }>,
): UseMutationResult<TransferPaymentDetailsDto, Error, { paymentId: number; comment?: string }> => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ paymentId, comment }) => (
            transferPaymentDetailsApi.softDeletePayment(params.transferId, paymentId, comment)
        ),
        onSuccess: (...args) => {
            invalidatePaymentCaches(queryClient, params.transferId);
            options?.onSuccess?.(...args);
        },
    });
};

export const useRestoreTransferPayment = (
    params: { transferId: string },
    options?: UseMutationOptions<TransferPaymentDetailsDto, Error, { paymentId: number }>,
): UseMutationResult<TransferPaymentDetailsDto, Error, { paymentId: number }> => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ paymentId }) => (
            transferPaymentDetailsApi.restorePayment(params.transferId, paymentId)
        ),
        onSuccess: (...args) => {
            invalidatePaymentCaches(queryClient, params.transferId);
            options?.onSuccess?.(...args);
        },
    });
};
