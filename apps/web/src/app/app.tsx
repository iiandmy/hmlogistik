import type { FC } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { App as AppContext, ConfigProvider } from 'antd';
import locale from 'antd/locale/ru_RU';
import dayjs from 'dayjs';
import { useEffect } from 'react';

import { setUnauthorizedHandler } from '~api/http';
import { queryClient } from './query-client';
import { router } from './router';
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
        <ConfigProvider
            locale={locale}
            theme={{
                components: {
                    Divider: {
                        margin: 12,
                        marginLG: 12,
                    },
                },
            }}
        >
            <AppContext>
                <QueryClientProvider client={queryClient}>
                    <RouterProvider router={router} />
                </QueryClientProvider>
            </AppContext>
        </ConfigProvider>
    );
};

export default App;
