import type { FC, ReactNode } from 'react';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { authApi, useAuthMe } from '~api/auth';
import { useTransferPaymentDetailsList } from '~api/transfer-payment-details';
import { queryClient } from '~app/query-client';
import { DIRECTORY_ITEMS } from '~modules/directories/directories-config';
import {
    Button,
    IconBook,
    IconBox,
    IconCoin,
    IconPlane,
    IconTrain,
    IconTruck,
    IconUsers,
} from '~ui';
import { useIsMobile } from '~utils/hooks/use-is-mobile';
import styles from './sidebar-layout.module.css';

interface Props {
    children: ReactNode;
}

interface NavItem {
    key: string;
    label: string;
    path: string;
    icon: ReactNode;
    badge?: number;
    disabled?: boolean;
    soon?: boolean;
}

export const SidebarLayout: FC<Props> = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const isMobile = useIsMobile();
    const { data: user } = useAuthMe();
    const { data: overdueData } = useTransferPaymentDetailsList({ status: 'overdue', page: 1, limit: 1 });
    const overdueCount = overdueData?.overdueTransfersCount ?? 0;

    const shipmentItems: NavItem[] = [
        { key: 'transfers', label: 'ЖД', path: '/transfers', icon: <IconTrain /> },
        {
            key: 'transferPayments',
            label: 'Оплаты ЖД',
            path: '/transfer-payments',
            icon: <IconCoin />,
            badge: overdueCount > 0 ? overdueCount : undefined,
        },
        { key: 'aviaTransfers', label: 'Авиа', path: '/avia-transfers', icon: <IconPlane /> },
    ];

    const directoryItems: NavItem[] = DIRECTORY_ITEMS.map((item) => {
        const iconMap: Record<string, ReactNode> = {
            transporters: <IconTruck />,
            receivers: <IconUsers />,
            cargo: <IconBox />,
        };
        return {
            key: item.key,
            label: item.title,
            path: item.path ?? '/directories',
            icon: iconMap[item.key] ?? <IconBook />,
            disabled: item.disabled,
            soon: item.soon,
        };
    });

    const isActive = (path: string): boolean => {
        if (path === '/transfers') {
            return location.pathname === '/transfers' || location.pathname.startsWith('/transfers/');
        }
        return location.pathname === path || location.pathname.startsWith(`${path}/`);
    };

    const logout = async (): Promise<void> => {
        await authApi.logout();
        queryClient.clear();
        await navigate({ to: '/login' });
    };

    const go = (path: string): void => {
        void navigate({ to: path });
    };

    const renderNav = (items: NavItem[]): ReactNode => (
        items.map(item => (
            <button
                key={item.key}
                type="button"
                disabled={item.disabled}
                className={[styles.nav, isActive(item.path) && !item.disabled ? styles.navActive : null]
                    .filter(Boolean)
                    .join(' ')}
                onClick={() => {
                    if (!item.disabled) {
                        go(item.path);
                    }
                }}
            >
                <span className={styles.navIcon}>{item.icon}</span>
                <span className={styles.navLabel}>{item.label}</span>
                {item.soon && <span className={styles.soon}>Скоро</span>}
                {item.badge !== undefined && <span className={styles.count}>{item.badge}</span>}
            </button>
        ))
    );

    const tabs = [
        { key: 'transfers', label: 'ЖД', path: '/transfers', icon: <IconTrain /> },
        {
            key: 'payments',
            label: 'Оплаты',
            path: '/transfer-payments',
            icon: <IconCoin />,
            badge: overdueCount > 0 ? overdueCount : undefined,
        },
        { key: 'avia', label: 'Авиа', path: '/avia-transfers', icon: <IconPlane /> },
        { key: 'dirs', label: 'Ещё', path: '/directories', icon: <IconBook /> },
    ];

    return (
        <div className={styles.app}>
            {!isMobile && (
                <aside className={styles.side}>
                    <div className={styles.brand}>
                        <span className={styles.brandMark} aria-hidden />
                        HM Logistik
                    </div>
                    <div className={styles.sideLabel}>Отправки</div>
                    {renderNav(shipmentItems)}
                    <div className={styles.sideLabel}>Справочники</div>
                    {renderNav(directoryItems)}
                    <div className={styles.sideFoot}>
                        {user?.nickname !== undefined && (
                            <span className={styles.avatar} aria-hidden>
                                {user.nickname.slice(0, 1).toUpperCase()}
                            </span>
                        )}
                        <span className={styles.userName}>{user?.nickname}</span>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                void logout();
                            }}
                        >
                            Выйти
                        </Button>
                    </div>
                </aside>
            )}
            <div className={styles.main}>
                <div className={styles.content}>{children}</div>
            </div>
            {isMobile && (
                <nav className={styles.tabbar}>
                    {tabs.map(tab => (
                        <button
                            key={tab.key}
                            type="button"
                            className={[styles.tab, isActive(tab.path) ? styles.tabActive : null]
                                .filter(Boolean)
                                .join(' ')}
                            onClick={() => go(tab.path)}
                        >
                            {tab.icon}
                            {tab.label}
                            {tab.badge !== undefined && <span className={styles.tabDot}>{tab.badge}</span>}
                        </button>
                    ))}
                </nav>
            )}
        </div>
    );
};
