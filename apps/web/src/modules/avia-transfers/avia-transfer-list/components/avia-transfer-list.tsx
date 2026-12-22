import type { ChangeEventHandler, FC, KeyboardEvent } from 'react';
import type { AviaTransferDto } from '~api/avia-transfers';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback, useEffect } from 'react';
import { DEFAULT_AVIA_TRANSFERS_QUERY, mapAviaTransferDtoToDatasource, useAviaTransfersList } from '~api/avia-transfers';
import { Button, Panel, tableStyles } from '~ui';
import { useDelayedSearchQuery } from '~utils/hooks/use-delayed-search-query';
import { useIsMobile } from '~utils/hooks/use-is-mobile';
import { formatMoney } from '~utils/lib/format';
import { formatId } from '~utils/lib/format-id';
import styles from './avia-transfer-list.module.css';
import { CargoDataColumn } from './transfer-list-columns/cargo-data-column';
import { TransferListFilters } from './transfer-list-filters';

const MIN_SYMBOLS_TO_FETCH = 3;

const receiversText = (record: AviaTransferDto): string => {
    const receivers = Array.isArray(record.receivers) ? record.receivers : [];
    if (receivers.length === 0) {
        return '—';
    }

    return receivers.map(receiver => receiver.name).join(', ');
};

const formatRate = (value: number | null): string => (value == null ? '—' : formatMoney(value));

export const AviaTransferList: FC = () => {
    const navigate = useNavigate({ from: '/avia-transfers/' });
    const isMobile = useIsMobile();
    const search = useSearch({ from: '/avia-transfers/' });

    const sortBy = search.sortBy;
    const order = search.order ?? 'desc';

    const { q, setSearchQuery, delayedSearchQuery } = useDelayedSearchQuery({
        initialValue: search.q ?? '',
    });

    const searchQuery = { ...DEFAULT_AVIA_TRANSFERS_QUERY, ...search };

    const { data, isLoading, error } = useAviaTransfersList(searchQuery);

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

    const items = (data?.items ?? []).map(mapAviaTransferDtoToDatasource);
    const page = data?.pagination.page ?? 1;
    const totalPages = data?.pagination.totalPages ?? 1;

    const handleSort = (): void => {
        const nextOrder = sortBy === 'departedAt'
            ? (order === 'asc' ? 'desc' : 'asc')
            : 'asc';

        void navigate({
            search: prev => ({
                ...prev,
                sortBy: 'departedAt' as const,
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

    const goToTransfer = useCallback((transferId: number): void => {
        void navigate({
            to: '/avia-transfers/$id',
            params: { id: String(transferId) },
        });
    }, [navigate]);

    const handleSearchChange: ChangeEventHandler<HTMLInputElement> = e => setSearchQuery(e.target.value);

    const sortArrow = (): string => {
        if (sortBy !== 'departedAt') {
            return '↕';
        }

        return order === 'asc' ? '↑' : '↓';
    };

    const requestErrorMessage = error instanceof Error ? error.message : 'Не удалось загрузить авиаперевозки';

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

    const handleRowKeyDown = (transferId: number) => (event: KeyboardEvent): void => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            goToTransfer(transferId);
        }
    };

    return (
        <div>
            {error && (
                <div className={styles.error} role="alert">
                    {requestErrorMessage}
                </div>
            )}
            <TransferListFilters onSearchQueryChange={handleSearchChange} searchQuery={q} />
            <Panel className={isLoading ? styles.loading : undefined}>
                {isMobile
                    ? (
                            items.length === 0 && !isLoading
                                ? (
                                        <div className={tableStyles.empty}>
                                            <b>Ничего не нашлось</b>
                                            Попробуйте другой запрос
                                        </div>
                                    )
                                : (
                                        <>
                                            {items.map(record => (
                                                <button
                                                    key={record.id}
                                                    type="button"
                                                    className={styles.mcard}
                                                    onClick={() => goToTransfer(record.id)}
                                                >
                                                    <div className={styles.mcardRow}>
                                                        <span className={styles.mcardId}>{formatId(record.id, 'А')}</span>
                                                        <span className={styles.mcardMeta}>
                                                            {record.departedAtFormatted ?? '—'}
                                                        </span>
                                                    </div>
                                                    <div className={styles.mcardMain}>
                                                        {record.invoiceNumber ?? 'Без накладной'}
                                                    </div>
                                                    <div className={styles.mcardLine}>
                                                        {record.transporter?.name ?? '—'}
                                                        {' → '}
                                                        {receiversText(record)}
                                                    </div>
                                                </button>
                                            ))}
                                        </>
                                    )
                        )
                    : (
                            items.length === 0 && !isLoading
                                ? (
                                        <div className={tableStyles.empty}>
                                            <b>Ничего не нашлось</b>
                                            Попробуйте другой запрос
                                        </div>
                                    )
                                : (
                                        <div className={tableStyles.wrap}>
                                            <table className={tableStyles.tbl}>
                                                <thead>
                                                    <tr>
                                                        <th>№</th>
                                                        <th
                                                            className={[
                                                                styles.sortable,
                                                                sortBy === 'departedAt' ? styles.sorted : null,
                                                                styles.num,
                                                            ].filter(Boolean).join(' ')}
                                                        >
                                                            <button
                                                                type="button"
                                                                className={styles.sortable}
                                                                style={{ border: 0, background: 'none', font: 'inherit', padding: 0, color: 'inherit' }}
                                                                onClick={handleSort}
                                                            >
                                                                Вылет
                                                                <span className={styles.arr}>{sortArrow()}</span>
                                                            </button>
                                                        </th>
                                                        <th>Перевозчик</th>
                                                        <th>Получатель</th>
                                                        <th>№ Накладной</th>
                                                        <th>Данные по грузу</th>
                                                        <th className={tableStyles.r}>Ставка, $</th>
                                                        <th className={tableStyles.r}>Ставка, ¥</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {items.map(record => (
                                                        <tr
                                                            key={record.id}
                                                            className={tableStyles.click}
                                                            tabIndex={0}
                                                            onClick={() => goToTransfer(record.id)}
                                                            onKeyDown={handleRowKeyDown(record.id)}
                                                        >
                                                            <td className={tableStyles.id}>{formatId(record.id, 'А')}</td>
                                                            <td className={styles.num}>
                                                                {record.departedAtFormatted ?? <span className={styles.dash}>—</span>}
                                                            </td>
                                                            <td>{record.transporter?.name ?? '—'}</td>
                                                            <td className={styles.wrapCell}>{receiversText(record)}</td>
                                                            <td>{record.invoiceNumber ?? <span className={styles.dash}>—</span>}</td>
                                                            <td className={styles.cargoCell}>
                                                                <CargoDataColumn record={record} />
                                                            </td>
                                                            <td className={[tableStyles.r, styles.num].join(' ')}>
                                                                {formatRate(record.usdRate)}
                                                            </td>
                                                            <td className={[tableStyles.r, styles.num].join(' ')}>
                                                                {formatRate(record.cnyRate)}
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
