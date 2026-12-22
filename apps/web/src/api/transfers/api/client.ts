import type {
    CreateTransferInput,
    CreateTransferResponse,
    GetTransferByIdResponse,
    GetTransfersParams,
    GetTransfersResponse,
    UpdateTransferInput,
} from '../types';
import { getResponseErrorMessage } from '~utils/lib/get-response-error-message';
import { apiFetch } from '../../http';
import { TRANSFERS_ENDPOINT } from './constants';
import { TransferNotFoundError } from './errors';

export const transfersApi = {
    async getAll(params: GetTransfersParams = {}): Promise<GetTransfersResponse> {
        const searchParams = new URLSearchParams();
        searchParams.set('page', String(params.page ?? 1));
        searchParams.set('limit', String(params.limit ?? 10));

        if (params.sortBy) {
            searchParams.set('sortBy', params.sortBy);
            searchParams.set('order', params.order ?? 'desc');
        }

        if (params.q) {
            searchParams.set('q', params.q);
        }

        if (params.delivery) {
            searchParams.set('delivery', params.delivery);
        }

        if (params.payment) {
            searchParams.set('payment', params.payment);
        }

        const response = await apiFetch(`${TRANSFERS_ENDPOINT}?${searchParams.toString()}`);

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось загрузить отправки'));
        }

        return response.json() as Promise<GetTransfersResponse>;
    },

    async getById(id: string): Promise<GetTransferByIdResponse> {
        const response = await apiFetch(`${TRANSFERS_ENDPOINT}/${id}`);

        if (response.status === 404) {
            throw new TransferNotFoundError();
        }

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось загрузить отправку'));
        }

        return response.json() as Promise<GetTransferByIdResponse>;
    },

    async create(input: CreateTransferInput): Promise<CreateTransferResponse> {
        const formData = new FormData();
        formData.append('payload', JSON.stringify(input.payload));
        for (const file of input.files) {
            formData.append('files', file);
        }

        const response = await apiFetch(TRANSFERS_ENDPOINT, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось создать отправку'));
        }

        return response.json() as Promise<CreateTransferResponse>;
    },

    async update(id: string, input: UpdateTransferInput): Promise<void> {
        const formData = new FormData();
        formData.append('payload', JSON.stringify(input.payload));
        for (const file of input.files) {
            formData.append('files', file);
        }
        formData.append('removedFileIds', JSON.stringify(input.removedFileIds));

        const response = await apiFetch(`${TRANSFERS_ENDPOINT}/${id}`, {
            method: 'PATCH',
            body: formData,
        });

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось обновить отправку'));
        }
    },
};
