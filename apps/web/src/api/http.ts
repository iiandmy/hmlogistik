import { queryClient } from '~app/query-client';

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export const setUnauthorizedHandler = (handler: UnauthorizedHandler | null): void => {
    unauthorizedHandler = handler;
};

interface ApiFetchOptions {
    redirectOnUnauthorized?: boolean;
}

export const apiFetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
    options: ApiFetchOptions = {},
): Promise<Response> => {
    const response = await fetch(input, {
        ...init,
        credentials: 'include',
    });

    if (response.status === 401 && options.redirectOnUnauthorized !== false) {
        queryClient.clear();
        unauthorizedHandler?.();
    }

    return response;
};
