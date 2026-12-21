import type { UseQueryResult } from '@tanstack/react-query';
import type { AuthUser } from '../types';
import { useQuery } from '@tanstack/react-query';
import { authApi } from './client';
import { authKeys } from './queryKeys';

export const useAuthMe = (): UseQueryResult<AuthUser | null> => useQuery({
    queryKey: authKeys.me,
    queryFn: () => authApi.me(),
    retry: false,
});
