import type { ChangeEventHandler, FC, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import type { TransferPaymentOverviewItemDto } from '~api/transfer-payment-details';
import { useLocation, useNavigate, useSearch } from '@tanstack/react-router';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import {
    useTransferPaymentDetailsList,
    useUpdateTransferPaymentDetails,
} from '~api/transfer-payment-details';
import {
    Button,
    DateField,
    Drawer,
    Field,
    IconPlus,
    IconSearch,
    Input,
    Panel,
    Segmented,
    StatusText,
    tableStyles,
    useToast,
} from '~ui';
import { useDelayedSearchQuery } from '~utils/hooks/use-delayed-search-query';
import { useIsMobile } from '~utils/hooks/use-is-mobile';
import { formatDate, formatMoney } from '~utils/lib/format';
import { formatId } from '~utils/lib/format-id';
import styles from './transfer-payments-page.module.css';

type StatusFilter = 'unpaid' | 'overdue' | 'paid' | 'all';

const parseAmount = (text: string): number | null => {
    const normalized = text.trim().replace(',', '.');
    if (!normalized) {
        return null;
    }
    const value = Number(normalized);
    return Number.isFinite(value) ? value : null;
};

const DueCell: FC<{ record: TransferPaymentOverviewItemDto }> = ({ record }) => {
    if (record.status === 'noShares') {
        return <StatusText status="noShares" />;
    }
    if (record.status === 'paid') {
        return <StatusText status="paid" />;
    }
    if (record.status === 'noAct') {
        return (
            <>
                <StatusText status="noAct" />
                <div className={tableStyles.sub}>срок ещё не начался</div>
            </>
        );
    }

    return (
        <>
            <span className={styles.num}>
                {record.dueDate ? formatDate(record.dueDate, { short: true }) : '—'}
            </span>
            {record.status === 'overdue' && record.overdueDays !== null && (
                <StatusText
                    className={styles.dueOverdue}
                    status="overdue"
                    overdueDays={record.overdueDays}
                />
            )}
            {record.delayDays !== null && (
                <div className={tableStyles.sub}>
                    акт +
                    {' '}
                    {record.delayDays}
                    {' '}
                    дн
                    {record.isDelayException ? ' · исключение' : ''}
                </div>
            )}
        </>
    );
};

export const TransferPaymentsPage: FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const toast = useToast();
    const isMobile = useIsMobile();
    const search = useSearch({ from: '/transfer-payments' });
    const status: StatusFilter = search.status ?? 'all';
    const receiverId = search.receiverId;
    const page = search.page ?? 1;
    const limit = search.limit ?? 20;

    const { q, setSearchQuery, delayedSearchQuery } = useDelayedSearchQuery({
        initialValue: search.q ?? '',
    });

    const listParams = useMemo(() => ({
        status,
        receiverId,
        q: search.q,
        page,
        limit,
    }), [status, receiverId, search.q, page, limit]);

    const { data, isLoading, error } = useTransferPaymentDetailsList(listParams);
    const [drawerLine, setDrawerLine] = useState<TransferPaymentOverviewItemDto | null>(null);
    const [amountText, setAmountText] = useState('');
    const [paidAt, setPaidAt] = useState(() => dayjs());

    const amount = parseAmount(amountText);

    const { mutate: addPayment, isPending } = useUpdateTransferPaymentDetails(
        { transferId: String(drawerLine?.transferId ?? 0) },
        {
            onSuccess: () => {
                toast.show('Выплата добавлена');
                setDrawerLine(null);
                setAmountText('');
                setPaidAt(dayjs());
            },
            onError: (err) => {
                toast.show(err.message);
            },
        },
    );

    useEffect(() => {
        if (delayedSearchQuery === (search.q ?? '')) {
            return;
        }

        if (delayedSearchQuery && delayedSearchQuery.length < 3) {
            return;
        }

        void navigate({
            to: '/transfer-payments',
            search: prev => ({
                ...prev,
                q: delayedSearchQuery || undefined,
                page: 1,
            }),
            replace: true,
        });
    }, [delayedSearchQuery, search.q, navigate]);

    const totalDebt = (data?.debtors ?? []).reduce((sum, debtor) => sum + debtor.debt, 0)
        + (data?.unassignedDebt ?? 0);
    const backHref = `${location.pathname}${location.searchStr}`;
    const totalPages = data?.pagination.totalPages ?? 1;

    const openTransferPayment = (transferId: number): void => {
        void navigate({
            to: '/transfers/$id',
            params: { id: String(transferId) },
            search: {
                tab: 'payment',
                back: backHref,
            },
        });
    };

    const openQuickPay = (record: TransferPaymentOverviewItemDto, event?: MouseEvent): void => {
        event?.stopPropagation();
        setDrawerLine(record);
        setAmountText('');
        setPaidAt(dayjs());
    };

    const handleSearchChange: ChangeEventHandler<HTMLInputElement> = e => setSearchQuery(e.target.value);

    const handlePageChange = (nextPage: number): void => {
        void navigate({
            to: '/transfer-payments',
            search: prev => ({
                ...prev,
                page: nextPage,
            }),
            replace: true,
        });
    };

    const handleRowKeyDown = (transferId: number) => (event: KeyboardEvent): void => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openTransferPayment(transferId);
        }
    };

    const emptyTitle = status === 'paid'
        ? 'Оплаченных пока нет'
        : status === 'all'
            ? 'Пока пусто'
            : 'Долгов нет';
    const requestErrorMessage = error instanceof Error ? error.message : 'Не удалось загрузить оплаты';

    const canSubmit = Boolean(
        drawerLine
        && amount !== null
        && amount > 0
        && drawerLine.receiverIds[0]
        && (drawerLine.remaining === null || amount <= drawerLine.remaining),
    );

    const renderAction = (record: TransferPaymentOverviewItemDto): ReactNode => {
        if (record.status === 'noShares') {
            return (
                <Button
                    size="sm"
                    onClick={(event) => {
                        event.stopPropagation();
                        openTransferPayment(record.transferId);
                    }}
                >
                    Распределить
                </Button>
            );
        }
        if (record.status !== 'paid' && record.remaining !== null && record.remaining > 0) {
            return (
                <Button size="sm" onClick={event => openQuickPay(record, event)}>
                    <IconPlus aria-hidden />
                    Оплата
                </Button>
            );
        }
        return null;
    };

    const items = data?.items ?? [];

    return (
        <div className={styles.page}>
            <h1 className={styles.title}>Оплаты ЖД</h1>
            {error && (
                <div className={styles.error} role="alert">
                    {requestErrorMessage}
                </div>
            )}

            <div className={styles.debtors}>
                <button
                    type="button"
                    className={[
                        styles.debtor,
                        receiverId === undefined ? styles.debtorActive : null,
                    ].filter(Boolean).join(' ')}
                    onClick={() => {
                        void navigate({
                            to: '/transfer-payments',
                            search: prev => ({ ...prev, receiverId: undefined, page: 1 }),
                            replace: true,
                        });
                    }}
                >
                    <div className={styles.debtorMuted}>Все получатели</div>
                    <div className={styles.debtorValue}>
                        {`$ ${formatMoney(totalDebt)}`}
                    </div>
                    <div className={styles.debtorMeta}>
                        из них
                        {' '}
                        {`$ ${formatMoney(data?.unassignedDebt ?? 0)}`}
                        {' '}
                        без долей
                    </div>
                </button>
                {(data?.debtors ?? []).map(debtor => (
                    <button
                        key={debtor.receiverId}
                        type="button"
                        className={[
                            styles.debtor,
                            receiverId === debtor.receiverId ? styles.debtorActive : null,
                        ].filter(Boolean).join(' ')}
                        onClick={() => {
                            void navigate({
                                to: '/transfer-payments',
                                search: prev => ({
                                    ...prev,
                                    receiverId: debtor.receiverId,
                                    page: 1,
                                }),
                                replace: true,
                            });
                        }}
                    >
                        <div className={styles.debtorNm}>{debtor.receiverName}</div>
                        <div className={styles.debtorValue}>
                            {`$ ${formatMoney(debtor.debt)}`}
                        </div>
                        <div
                            className={[
                                styles.debtorMeta,
                                debtor.overdue > 0 ? styles.debtorMetaBad : null,
                            ].filter(Boolean).join(' ')}
                        >
                            {debtor.overdue > 0
                                ? `просрочено $ ${formatMoney(debtor.overdue)}`
                                : `${debtor.linesCount} без просрочки`}
                        </div>
                    </button>
                ))}
            </div>

            <div className={styles.filters}>
                <Segmented<StatusFilter>
                    value={status}
                    onChange={(value) => {
                        void navigate({
                            to: '/transfer-payments',
                            search: prev => ({
                                ...prev,
                                status: value === 'all' ? undefined : value,
                                page: 1,
                            }),
                            replace: true,
                        });
                    }}
                    options={[
                        { label: 'Все', value: 'all' },
                        { label: 'Не оплачено', value: 'unpaid' },
                        { label: 'Просрочено', value: 'overdue' },
                        { label: 'Оплачено', value: 'paid' },
                    ]}
                    aria-label="Статус оплаты"
                />
                <div className={styles.search}>
                    <span className={styles.searchIcon} aria-hidden>
                        <IconSearch />
                    </span>
                    <Input
                        className={styles.searchInput}
                        value={q}
                        onChange={handleSearchChange}
                        placeholder="Номер, груз, перевозчик"
                    />
                </div>
            </div>

            <Panel className={isLoading ? styles.loading : undefined}>
                {items.length === 0 && !isLoading
                    ? (
                            <div className={tableStyles.empty}>
                                <b>{emptyTitle}</b>
                                По выбранным условиям ничего не нашлось.
                            </div>
                        )
                    : (
                            <>
                                <div className={[tableStyles.wrap, styles.tableWrap].join(' ')}>
                                    <table className={tableStyles.tbl}>
                                        <thead>
                                            <tr>
                                                <th>№</th>
                                                <th>Получатель</th>
                                                <th>Груз</th>
                                                <th>Перевозчик</th>
                                                <th className={tableStyles.r}>Доля, $</th>
                                                <th className={tableStyles.r}>Остаток, $</th>
                                                <th>Срок оплаты</th>
                                                <th />
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {items.map(record => (
                                                <tr
                                                    key={`${record.transferId}-${record.receiverIds.join('-')}`}
                                                    className={tableStyles.click}
                                                    tabIndex={0}
                                                    onClick={() => openTransferPayment(record.transferId)}
                                                    onKeyDown={handleRowKeyDown(record.transferId)}
                                                >
                                                    <td className={tableStyles.id}>{formatId(record.transferId)}</td>
                                                    <td className={[tableStyles.strong, styles.wrapCell].join(' ')}>
                                                        {record.receiverNames.join(', ')}
                                                    </td>
                                                    <td className={styles.cargoCell}>
                                                        <span className={styles.clamp1} title={record.cargo}>
                                                            {record.cargo}
                                                        </span>
                                                    </td>
                                                    <td>{record.transporterName}</td>
                                                    <td className={[tableStyles.r, styles.money].join(' ')}>
                                                        {record.share === null ? <span className={styles.dash}>—</span> : formatMoney(record.share)}
                                                    </td>
                                                    <td className={[tableStyles.r, styles.money, tableStyles.strong].join(' ')}>
                                                        {record.remaining === null || record.remaining <= 0
                                                            ? <span className={styles.dash}>0</span>
                                                            : formatMoney(record.remaining)}
                                                    </td>
                                                    <td><DueCell record={record} /></td>
                                                    <td className={styles.rowActions}>{renderAction(record)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                {isMobile && (
                                    <div className={styles.mcards}>
                                        {items.map((record) => {
                                            const who = record.receiverNames.join(', ');
                                            return (
                                                <button
                                                    key={`${record.transferId}-${record.receiverIds.join('-')}`}
                                                    className={styles.mcard}
                                                    type="button"
                                                    onClick={() => openTransferPayment(record.transferId)}
                                                >
                                                    <div className={styles.mcardRow}>
                                                        <span className={styles.mcardId}>{who}</span>
                                                        <span className={[styles.money, tableStyles.strong].join(' ')}>
                                                            {record.remaining !== null && record.remaining > 0
                                                                ? `$ ${formatMoney(record.remaining)}`
                                                                : '$ 0'}
                                                        </span>
                                                    </div>
                                                    <div className={styles.mcardLine}>
                                                        {formatId(record.transferId)}
                                                        {' · '}
                                                        {record.transporterName}
                                                    </div>
                                                    <div className={[styles.mcardLine, styles.clamp1].join(' ')}>
                                                        {record.cargo}
                                                    </div>
                                                    <div className={styles.mcardLine}>
                                                        <DueCell record={record} />
                                                    </div>
                                                    {renderAction(record) && (
                                                        <div className={styles.mcardActions}>
                                                            {renderAction(record)}
                                                        </div>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </>
                        )}
                {totalPages > 1 && (
                    <div className={styles.pager}>
                        <span className={styles.pagerMeta}>
                            {page}
                            {' / '}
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
                )}
            </Panel>

            <Drawer
                open={drawerLine !== null}
                onClose={() => setDrawerLine(null)}
                title={drawerLine ? `Оплата от ${drawerLine.receiverNames.join(', ')}` : 'Оплата'}
                sub={drawerLine
                    ? (
                            <>
                                {formatId(drawerLine.transferId)}
                                {' · '}
                                {drawerLine.transporterName}
                                {' · '}
                                {drawerLine.cargo}
                            </>
                        )
                    : undefined}
                footer={drawerLine
                    ? (
                            <div className={styles.drawerFoot}>
                                <Button
                                    variant="ghost"
                                    className={styles.drawerFootOpen}
                                    onClick={() => openTransferPayment(drawerLine.transferId)}
                                >
                                    Открыть отправку
                                </Button>
                                <Button onClick={() => setDrawerLine(null)}>Отмена</Button>
                                <Button
                                    variant="primary"
                                    disabled={!canSubmit}
                                    onClick={() => {
                                        if (!amount || !drawerLine.receiverIds[0]) {
                                            return;
                                        }
                                        addPayment({
                                            newPayments: [{
                                                receiverId: drawerLine.receiverIds[0],
                                                amount,
                                                paidAt: paidAt.toISOString(),
                                            }],
                                        });
                                    }}
                                >
                                    {isPending ? '…' : 'Внести'}
                                </Button>
                            </div>
                        )
                    : undefined}
            >
                {drawerLine && (
                    <>
                        <div className={styles.kv}>
                            <span className={styles.kvKey}>Доля, $</span>
                            <span className={styles.kvVal}>
                                {drawerLine.share === null ? '—' : formatMoney(drawerLine.share)}
                            </span>
                            <span className={styles.kvKey}>Оплачено, $</span>
                            <span className={styles.kvVal}>{formatMoney(drawerLine.paid)}</span>
                            <span className={styles.kvKey}>Остаток, $</span>
                            <span className={styles.kvVal}>
                                {drawerLine.remaining === null ? '—' : formatMoney(drawerLine.remaining)}
                            </span>
                            <span className={styles.kvKey}>Срок оплаты</span>
                            <span className={[styles.kvVal, styles.kvValMuted].join(' ')}>
                                {drawerLine.dueDate
                                    ? (
                                            <>
                                                {formatDate(drawerLine.dueDate)}
                                                {drawerLine.status === 'overdue' && drawerLine.overdueDays
                                                    ? (
                                                            <span className={styles.dueOverdue}>
                                                                +
                                                                {drawerLine.overdueDays}
                                                                {' '}
                                                                дн
                                                            </span>
                                                        )
                                                    : null}
                                            </>
                                        )
                                    : 'нет акта'}
                            </span>
                        </div>
                        <Field
                            label="Сумма, $"
                            hint={drawerLine.remaining !== null && drawerLine.remaining > 0
                                ? (
                                        <Button
                                            variant="link"
                                            className={styles.amountLink}
                                            type="button"
                                            onClick={() => setAmountText(String(drawerLine.remaining))}
                                        >
                                            Весь остаток
                                            {' '}
                                            {formatMoney(drawerLine.remaining)}
                                        </Button>
                                    )
                                : undefined}
                        >
                            <Input
                                className={styles.money}
                                inputMode="decimal"
                                value={amountText}
                                placeholder={drawerLine.remaining !== null
                                    ? `до ${drawerLine.remaining.toLocaleString('ru-RU')}`
                                    : '0'}
                                onChange={e => setAmountText(e.target.value)}
                            />
                        </Field>
                        <Field label="Дата">
                            <DateField value={paidAt} onChange={value => setPaidAt(value ?? dayjs())} />
                        </Field>
                    </>
                )}
            </Drawer>
        </div>
    );
};
