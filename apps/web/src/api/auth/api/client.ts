import type { AuthUser, LoginPayload } from '../types';
import { getResponseErrorMessage } from '~utils/lib/get-response-error-message';
import { apiFetch } from '../../http';
import { AUTH_LOGIN_ENDPOINT, AUTH_LOGOUT_ENDPOINT, AUTH_ME_ENDPOINT } from './constants';

export const authApi = {
    async me(): Promise<AuthUser | null> {
        const response = await apiFetch(AUTH_ME_ENDPOINT, undefined, {
            redirectOnUnauthorized: false,
        });

        if (response.status === 401) {
            return null;
        }

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось проверить сессию'));
        }

        return response.json() as Promise<AuthUser>;
    },

    async login(payload: LoginPayload): Promise<AuthUser> {
        const response = await apiFetch(
            AUTH_LOGIN_ENDPOINT,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            },
            { redirectOnUnauthorized: false },
        );

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Неверный ник или пароль'));
        }

        return response.json() as Promise<AuthUser>;
    },

    async logout(): Promise<void> {
        const response = await apiFetch(
            AUTH_LOGOUT_ENDPOINT,
            { method: 'POST' },
            { redirectOnUnauthorized: false },
        );

        if (!response.ok) {
            throw new Error(await getResponseErrorMessage(response, 'Не удалось выйти'));
        }
    },
};
