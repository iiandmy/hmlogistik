import type {
    CreateAviaTransferInput,
    GetAviaTransferByIdResponse,
    GetAviaTransfersParams,
    GetAviaTransfersResponse,
    UpdateAviaTransferInput,
} from '../types';
import { getResponseErrorMessage } from '~utils/lib/get-response-error-message';
import { apiFetch } from '../../http';
import { AVIA_TRANSFERS_ENDPOINT, DEFAULT_AVIA_TRANSFERS_QUERY } from './constants';
import { AviaTransferNotFoundError } from './errors';

export const aviaTransfersApi = {
    async getAll(params: GetAviaTransfersParams = {}): Promise<GetAviaTransfersResponse> {
        const query = {
            ...DEFAULT_AVIA_TRANSFERS_QUERY,
            ...params,
        };

        const searchParams = new URLSearchParams({
            page: String(query.page),
            limit: String(query.limit),
            sortBy: query.sortBy,
            order: query.order,
            q: query.q ?? '',
        });

        const response = await apiFetch(`${AVIA_TRANSFERS_ENDPOINT}?${searchParams.toString()}`);

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось загрузить авиаперевозки'));
        }

        return response.json() as Promise<GetAviaTransfersResponse>;
    },

    async getById(id: string): Promise<GetAviaTransferByIdResponse> {
        const response = await apiFetch(`${AVIA_TRANSFERS_ENDPOINT}/${id}`);

        if (response.status === 404) {
            throw new AviaTransferNotFoundError();
        }

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось загрузить авиаперевозку'));
        }

        return response.json() as Promise<GetAviaTransferByIdResponse>;
    },

    async create(input: CreateAviaTransferInput): Promise<void> {
        const formData = new FormData();
        formData.append('payload', JSON.stringify(input.payload));
        for (const file of input.files) {
            formData.append('files', file);
        }

        const response = await apiFetch(AVIA_TRANSFERS_ENDPOINT, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось создать авиаперевозку'));
        }
    },

    async update(id: string, input: UpdateAviaTransferInput): Promise<void> {
        const formData = new FormData();
        formData.append('payload', JSON.stringify(input.payload));
        for (const file of input.files) {
            formData.append('files', file);
        }
        formData.append('removedFileIds', JSON.stringify(input.removedFileIds));

        const response = await apiFetch(`${AVIA_TRANSFERS_ENDPOINT}/${id}`, {
            method: 'PATCH',
            body: formData,
        });

        if (response.status === 404) {
            throw new AviaTransferNotFoundError();
        }

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось обновить авиаперевозку'));
        }
    },
};
