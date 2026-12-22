import type { FC } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import dayjs from 'dayjs';
import { useEffect } from 'react';

import { setUnauthorizedHandler } from '~api/http';
import { ToastProvider } from '~ui';
import { queryClient } from './query-client';
import { router } from './router';
import '~ui/tokens.css';
import './app.css';
import 'dayjs/locale/ru';

dayjs.locale('ru');

const App: FC = () => {
    useEffect((): (() => void) => {
        setUnauthorizedHandler(() => {
            void router.navigate({ to: '/login' });
        });

        return () => {
            setUnauthorizedHandler(null);
        };
    }, []);

    return (
        <QueryClientProvider client={queryClient}>
            <ToastProvider>
                <RouterProvider router={router} />
            </ToastProvider>
        </QueryClientProvider>
    );
};

export default App;
