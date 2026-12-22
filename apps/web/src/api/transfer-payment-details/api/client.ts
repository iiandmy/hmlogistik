import type {
    GetTransferPaymentOverviewParams,
    TransferPaymentDetailsDto,
    TransferPaymentOverviewListResponse,
    UpdateTransferPaymentDetailsPayload,
} from '../types';
import { getResponseErrorMessage } from '~utils/lib/get-response-error-message';
import { apiFetch } from '../../http';
import { TRANSFER_PAYMENT_DETAILS_ENDPOINT } from './constants';

export const transferPaymentDetailsApi = {
    async getAll(params: GetTransferPaymentOverviewParams = {}): Promise<TransferPaymentOverviewListResponse> {
        const searchParams = new URLSearchParams();

        if (params.status) {
            searchParams.set('status', params.status);
        }
        if (params.receiverId) {
            searchParams.set('receiverId', String(params.receiverId));
        }
        if (params.q) {
            searchParams.set('q', params.q);
        }
        if (params.page) {
            searchParams.set('page', String(params.page));
        }
        if (params.limit) {
            searchParams.set('limit', String(params.limit));
        }

        const query = searchParams.toString();
        const response = await apiFetch(
            query.length > 0
                ? `${TRANSFER_PAYMENT_DETAILS_ENDPOINT}?${query}`
                : TRANSFER_PAYMENT_DETAILS_ENDPOINT,
        );

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось загрузить оплаты'));
        }

        return response.json() as Promise<TransferPaymentOverviewListResponse>;
    },

    async getByTransferId(transferId: string): Promise<TransferPaymentDetailsDto> {
        const response = await apiFetch(`${TRANSFER_PAYMENT_DETAILS_ENDPOINT}/${transferId}`);

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось загрузить данные об оплате'));
        }

        return response.json() as Promise<TransferPaymentDetailsDto>;
    },

    async updateByTransferId(
        transferId: string,
        payload: UpdateTransferPaymentDetailsPayload,
    ): Promise<TransferPaymentDetailsDto> {
        const response = await apiFetch(`${TRANSFER_PAYMENT_DETAILS_ENDPOINT}/${transferId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось обновить данные об оплате'));
        }

        return response.json() as Promise<TransferPaymentDetailsDto>;
    },

    async softDeletePayment(
        transferId: string,
        paymentId: number,
        comment?: string,
    ): Promise<TransferPaymentDetailsDto> {
        const response = await apiFetch(
            `${TRANSFER_PAYMENT_DETAILS_ENDPOINT}/${transferId}/payments/${paymentId}`,
            {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ comment }),
            },
        );

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось удалить выплату'));
        }

        return response.json() as Promise<TransferPaymentDetailsDto>;
    },

    async restorePayment(
        transferId: string,
        paymentId: number,
    ): Promise<TransferPaymentDetailsDto> {
        const response = await apiFetch(
            `${TRANSFER_PAYMENT_DETAILS_ENDPOINT}/${transferId}/payments/${paymentId}/restore`,
            {
                method: 'POST',
            },
        );

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось вернуть выплату'));
        }

        return response.json() as Promise<TransferPaymentDetailsDto>;
    },
};
