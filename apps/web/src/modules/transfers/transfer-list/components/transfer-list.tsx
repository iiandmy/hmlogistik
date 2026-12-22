import type { ChangeEventHandler, FC, KeyboardEvent } from 'react';
import type { TransferDatasource } from '~api/transfers/types';
import type { DeliveryFilter, PaymentFilter } from './transfer-list-filters';
import { useLocation, useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_TRANSFERS_QUERY, mapTransferDtoToDatasource, useTransfersList } from '~api/transfers';
import { DelayInfo } from '~components/delay-info';
import { PaymentStatusText } from '~components/payment-status-text';
import {
    Button,
    Panel,
    StatusText,
    tableStyles,
} from '~ui';
import { useDelayedSearchQuery } from '~utils/hooks/use-delayed-search-query';
import { useIsMobile } from '~utils/hooks/use-is-mobile';
import { formatDate, formatMoney } from '~utils/lib/format';
import { formatId } from '~utils/lib/format-id';
import { TransferListFilters } from './transfer-list-filters';
import styles from './transfer-list.module.css';

const MIN_SYMBOLS_TO_FETCH = 3;

type SortKey = 'createdAt' | 'shippedAt';

interface TransfersLocationState {
    highlightId?: number;
}

const receiversText = (record: TransferDatasource): string => {
    const receivers = Array.isArray(record.receivers) ? record.receivers : [];
    if (receivers.length === 0) {
        return '—';
    }

    return receivers.map(receiver => receiver.name).join(', ');
};

const TransporterCell: FC<{ record: TransferDatasource }> = ({ record }) => {
    const transporter = record.transporter;
    const receivers = Array.isArray(record.receivers) ? record.receivers : [];

    return (
        <span className={styles.transporterCell}>
            <span>{transporter?.name ?? '—'}</span>
            <DelayInfo transporter={transporter} receivers={receivers} />
        </span>
    );
};

export const TransferList: FC = () => {
    const navigate = useNavigate({ from: '/transfers/' });
    const location = useLocation();
    const isMobile = useIsMobile();
    const search = useSearch({ from: '/transfers/' });
    const highlightId = (location.state as TransfersLocationState | undefined)?.highlightId;
    const [activeHighlightId, setActiveHighlightId] = useState<number | undefined>(highlightId);

    const delivery: DeliveryFilter = search.delivery ?? 'all';
    const payment: PaymentFilter = search.payment ?? 'all';
    const sortBy = search.sortBy;
    const order = search.order ?? 'desc';

    const { q, setSearchQuery, delayedSearchQuery } = useDelayedSearchQuery({
        initialValue: search.q ?? '',
    });

    const listParams = {
        ...DEFAULT_TRANSFERS_QUERY,
        ...search,
        q: search.q,
        delivery: delivery === 'all' ? undefined : delivery,
        payment: payment === 'all' ? undefined : payment,
    };

    const { data, isLoading, error } = useTransfersList(listParams);
    const { data: overdueData } = useTransfersList({
        page: 1,
        limit: 1,
        payment: 'overdue',
        delivery: delivery === 'all' ? undefined : delivery,
        q: search.q,
    });

    const transfersDatasource = (data?.items ?? []).map(mapTransferDtoToDatasource);
    const overdueCount = overdueData?.pagination.total ?? 0;
    const showReset = Boolean(search.q || search.delivery || search.payment || search.sortBy);

    const page = data?.pagination.page ?? 1;
    const totalPages = data?.pagination.totalPages ?? 1;

    useEffect(() => {
        if (highlightId === undefined) {
            return undefined;
        }

        const startTimeout = window.setTimeout(() => {
            setActiveHighlightId(highlightId);
        }, 0);

        const clearTimeoutId = window.setTimeout(() => {
            setActiveHighlightId(undefined);
            void navigate({
                search,
                state: {},
                replace: true,
            });
        }, 1500);

        return (): void => {
            window.clearTimeout(startTimeout);
            window.clearTimeout(clearTimeoutId);
        };
    }, [highlightId, navigate, search]);

    useEffect(() => {
        if (delayedSearchQuery && delayedSearchQuery.length < MIN_SYMBOLS_TO_FETCH) {
            return;
        }
        if (delayedSearchQuery !== (search.q ?? '')) {
            void navigate({
                search: prev => ({
                    ...prev,
                    q: delayedSearchQuery || undefined,
                    page: 1,
                }),
                replace: true,
            });
        }
    }, [delayedSearchQuery, search.q, navigate]);

    const goToTransfer = useCallback((id: number): void => {
        const backHref = `${location.pathname}${location.searchStr}`;
        void navigate({
            to: '/transfers/$id',
            params: { id: String(id) },
            search: { back: backHref },
        });
    }, [location.pathname, location.searchStr, navigate]);

    const handleSort = (key: SortKey): void => {
        const nextOrder = sortBy === key
            ? (order === 'asc' ? 'desc' : 'asc')
            : 'asc';

        void navigate({
            search: prev => ({
                ...prev,
                sortBy: key,
                order: nextOrder,
                page: 1,
            }),
            replace: true,
        });
    };

    const handlePageChange = (nextPage: number): void => {
        void navigate({
            search: prev => ({
                ...prev,
                page: nextPage,
            }),
            replace: true,
        });
    };

    const handleSearchChange: ChangeEventHandler<HTMLInputElement> = e => setSearchQuery(e.target.value);

    const handleDeliveryChange = (value: DeliveryFilter): void => {
        void navigate({
            search: prev => ({
                ...prev,
                delivery: value === 'all' ? undefined : value,
                page: 1,
            }),
            replace: true,
        });
    };

    const handlePaymentChange = (value: PaymentFilter): void => {
        void navigate({
            search: prev => ({
                ...prev,
                payment: value === 'all' ? undefined : value,
                page: 1,
            }),
            replace: true,
        });
    };

    const handleReset = (): void => {
        setSearchQuery('');
        void navigate({
            search: {
                page: 1,
                limit: search.limit,
            },
            replace: true,
        });
    };

    const sortArrow = (key: SortKey): string => {
        if (sortBy !== key) {
            return '↕';
        }

        return order === 'asc' ? '↑' : '↓';
    };

    const requestErrorMessage = error instanceof Error ? error.message : 'Не удалось загрузить отправки';

    const pagination = totalPages > 1 || page > 1
        ? (
                <div className={styles.pager}>
                    <span className={styles.pagerMeta}>
                        {page}
                        {' '}
                        /
                        {' '}
                        {totalPages}
                    </span>
                    <Button
                        size="sm"
                        disabled={page <= 1 || isLoading}
                        onClick={() => handlePageChange(page - 1)}
                    >
                        Назад
                    </Button>
                    <Button
                        size="sm"
                        disabled={page >= totalPages || isLoading}
                        onClick={() => handlePageChange(page + 1)}
                    >
                        Далее
                    </Button>
                </div>
            )
        : null;

    const handleRowKeyDown = (id: number) => (event: KeyboardEvent): void => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            goToTransfer(id);
        }
    };

    return (
        <div>
            {error && (
                <div className={styles.error} role="alert">
                    {requestErrorMessage}
                </div>
            )}
            <TransferListFilters
                onSearchQueryChange={handleSearchChange}
                searchQuery={q}
                delivery={delivery}
                payment={payment}
                overdueCount={overdueCount}
                onDeliveryChange={handleDeliveryChange}
                onPaymentChange={handlePaymentChange}
                onReset={handleReset}
                showReset={showReset}
                resultCount={data?.pagination.total}
            />
            <Panel className={isLoading ? styles.loading : undefined}>
                {isMobile
                    ? (
                            transfersDatasource.length === 0 && !isLoading
                                ? (
                                        <div className={tableStyles.empty}>
                                            <b>Ничего не нашлось</b>
                                            Попробуйте другой запрос или сбросьте фильтры
                                        </div>
                                    )
                                : (
                                        <>
                                            {transfersDatasource.map(record => (
                                                <button
                                                    key={record.id}
                                                    type="button"
                                                    className={[
                                                        styles.mcard,
                                                        activeHighlightId === record.id ? styles.rowHighlight : null,
                                                    ].filter(Boolean).join(' ')}
                                                    onClick={() => goToTransfer(record.id)}
                                                >
                                                    <div className={styles.mcardRow}>
                                                        <span className={styles.mcardId}>{formatId(record.id)}</span>
                                                        <StatusText
                                                            status={record.paymentSummary.status}
                                                            overdueDays={record.paymentSummary.overdueDays}
                                                        />
                                                    </div>
                                                    <div className={[styles.mcardMain, styles.clamp2].join(' ')}>
                                                        {record.cargo}
                                                    </div>
                                                    <div className={styles.mcardLine}>
                                                        {record.transporter?.name ?? '—'}
                                                        {' → '}
                                                        {receiversText(record)}
                                                    </div>
                                                    <div className={styles.mcardMoneyLine}>
                                                        <span className={styles.money}>
                                                            {`$ ${formatMoney(record.price)}`}
                                                        </span>
                                                        <span className={[styles.muted, styles.num, styles.mcardMoneyMeta].join(' ')}>
                                                            {record.shippedAt
                                                                ? `доставлено ${formatDate(record.shippedAt, { short: true })}`
                                                                : record.createdAt
                                                                    ? `вышла ${formatDate(record.createdAt, { short: true })}`
                                                                    : 'не вышла'}
                                                        </span>
                                                    </div>
                                                </button>
                                            ))}
                                        </>
                                    )
                        )
                    : (
                            transfersDatasource.length === 0 && !isLoading
                                ? (
                                        <div className={tableStyles.empty}>
                                            <b>Ничего не нашлось</b>
                                            Попробуйте другой запрос или сбросьте фильтры
                                        </div>
                                    )
                                : (
                                        <div className={tableStyles.wrap}>
                                            <table className={tableStyles.tbl}>
                                                <thead>
                                                    <tr>
                                                        <th>№</th>
                                                        <th>Груз</th>
                                                        <th>Контейнер</th>
                                                        <th>Перевозчик</th>
                                                        <th>Получатели</th>
                                                        <th
                                                            className={[
                                                                styles.sortable,
                                                                sortBy === 'createdAt' ? styles.sorted : null,
                                                                styles.num,
                                                            ].filter(Boolean).join(' ')}
                                                        >
                                                            <button
                                                                type="button"
                                                                className={styles.sortable}
                                                                style={{ border: 0, background: 'none', font: 'inherit', padding: 0, color: 'inherit' }}
                                                                onClick={() => handleSort('createdAt')}
                                                            >
                                                                Выход
                                                                <span className={styles.arr}>{sortArrow('createdAt')}</span>
                                                            </button>
                                                        </th>
                                                        <th
                                                            className={[
                                                                styles.sortable,
                                                                sortBy === 'shippedAt' ? styles.sorted : null,
                                                                styles.num,
                                                            ].filter(Boolean).join(' ')}
                                                        >
                                                            <button
                                                                type="button"
                                                                className={styles.sortable}
                                                                style={{ border: 0, background: 'none', font: 'inherit', padding: 0, color: 'inherit' }}
                                                                onClick={() => handleSort('shippedAt')}
                                                            >
                                                                Доставлено
                                                                <span className={styles.arr}>{sortArrow('shippedAt')}</span>
                                                            </button>
                                                        </th>
                                                        <th className={tableStyles.r}>Цена, $</th>
                                                        <th>Оплата</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {transfersDatasource.map(record => (
                                                        <tr
                                                            key={record.id}
                                                            className={[
                                                                tableStyles.click,
                                                                activeHighlightId === record.id ? styles.rowHighlight : null,
                                                            ].filter(Boolean).join(' ')}
                                                            tabIndex={0}
                                                            onClick={() => goToTransfer(record.id)}
                                                            onKeyDown={handleRowKeyDown(record.id)}
                                                        >
                                                            <td className={tableStyles.id}>{formatId(record.id)}</td>
                                                            <td className={styles.cargoCell}>
                                                                <div className={styles.clamp2} title={record.cargo}>
                                                                    {record.cargo}
                                                                </div>
                                                            </td>
                                                            <td className={styles.num}>
                                                                {record.container ?? <span className={styles.dash}>—</span>}
                                                            </td>
                                                            <td>
                                                                <TransporterCell record={record} />
                                                            </td>
                                                            <td className={styles.wrapCell}>{receiversText(record)}</td>
                                                            <td className={styles.num}>{formatDate(record.createdAt, { short: true })}</td>
                                                            <td className={styles.num}>
                                                                {record.shippedAt
                                                                    ? formatDate(record.shippedAt, { short: true })
                                                                    : record.createdAt
                                                                        ? <span className={styles.muted}>в пути</span>
                                                                        : <span className={styles.dash}>—</span>}
                                                            </td>
                                                            <td className={[tableStyles.r, styles.money].join(' ')}>
                                                                {formatMoney(record.price)}
                                                            </td>
                                                            <td>
                                                                <PaymentStatusText
                                                                    status={record.paymentSummary.status}
                                                                    overdueDays={record.paymentSummary.overdueDays}
                                                                />
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )
                        )}
                {pagination}
            </Panel>
        </div>
    );
};
