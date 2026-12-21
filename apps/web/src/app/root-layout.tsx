import type { FC } from 'react';
import { Outlet, useRouterState } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import { SidebarLayout } from '~app/sidebar-layout';

export const RootLayout: FC = () => {
    const pathname = useRouterState({ select: state => state.location.pathname });
    const page = pathname === '/login'
        ? <Outlet />
        : (
                <SidebarLayout>
                    <Outlet />
                </SidebarLayout>
            );

    return (
        <>
            {page}
            {import.meta.env.DEV && <TanStackRouterDevtools position="bottom-right" />}
        </>
    );
};
