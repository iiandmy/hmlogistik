import type { Dayjs } from 'dayjs';
import type { FC, ReactNode } from 'react';
import type {
    TransferPaymentDeletedEntryDto,
    TransferPaymentDetailsDto,
    TransferPaymentEntryDto,
} from '~api/transfer-payment-details';
import dayjs from 'dayjs';
import { useState } from 'react';
import {
    useRestoreTransferPayment,
    useSoftDeleteTransferPayment,
    useUpdateTransferPaymentDetails,
} from '~api/transfer-payment-details';
import { showUndoToast } from '~components/undo-toast';
import {
    Button,
    DateField,
    Drawer,
    IconTrash,
    Input,
    Panel,
    PanelHead,
    Select,
    tableStyles,
    Textarea,
    useToast,
} from '~ui';
import inputStyles from '~ui/input.module.css';
import { formatDate, formatMoney } from '~utils/lib/format';
import styles from './transfer-payment-tab.module.css';

interface Props {
    transferId: string;
    paymentDetails: TransferPaymentDetailsDto;
}

interface DraftState {
    receiverId: number | null;
    amount: string;
    paidAt: Dayjs | null;
    touched: boolean;
}

type PaymentRow
    = | ({ kind: 'draft' } & DraftState)
        | ({ kind: 'live' } & TransferPaymentEntryDto)
        | ({ kind: 'deleted' } & TransferPaymentDeletedEntryDto);

export const PaymentsTable: FC<Props> = ({ transferId, paymentDetails }) => {
    const toast = useToast();
    const openShares = paymentDetails.shares.filter(share => !share.isFullyPaid && share.amount !== null);
    const isSingleOpen = openShares.length === 1;
    const defaultReceiverId = isSingleOpen ? openShares[0]!.receiverId : null;

    const [draft, setDraft] = useState<DraftState>(() => ({
        receiverId: defaultReceiverId,
        amount: '',
        paidAt: dayjs(),
        touched: false,
    }));
    const [showDeleted, setShowDeleted] = useState(false);
    const [amountErrorOpen, setAmountErrorOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<TransferPaymentEntryDto | null>(null);
    const [deleteComment, setDeleteComment] = useState('');

    const { mutate: restore, isPending: isRestoring } = useRestoreTransferPayment(
        { transferId },
        {
            onSuccess: () => {
                toast.show('Выплата возвращена');
            },
            onError: (error) => {
                toast.show(error.message);
            },
        },
    );

    const { mutate: softDelete, isPending: isDeleting } = useSoftDeleteTransferPayment(
        { transferId },
        {
            onSuccess: (_details, variables) => {
                toast.show('Выплата удалена');
                showUndoToast({
                    toast,
                    message: 'Выплата удалена',
                    onUndo: () => {
                        restore({ paymentId: variables.paymentId });
                    },
                });
            },
            onError: (error) => {
                toast.show(error.message);
            },
        },
    );

    const { mutate: addPayment, isPending: isAdding } = useUpdateTransferPaymentDetails(
        { transferId },
        {
            onSuccess: (details) => {
                const created = details.payments[0];
                setDraft({
                    receiverId: defaultReceiverId,
                    amount: '',
                    paidAt: dayjs(),
                    touched: false,
                });
                setAmountErrorOpen(false);
                toast.show('Выплата добавлена');
                if (created) {
                    showUndoToast({
                        toast,
                        message: 'Выплата добавлена',
                        onUndo: () => {
                            softDelete({
                                paymentId: created.id,
                                comment: 'Отменено сразу после добавления',
                            });
                        },
                    });
                }
            },
            onError: (error) => {
                toast.show(error.message);
            },
        },
    );

    const selectedShare = paymentDetails.shares.find(share => share.receiverId === draft.receiverId);
    const maxAmount = selectedShare?.remainingAmount ?? paymentDetails.totalRemaining;
    const canAdd = paymentDetails.sharesAssigned && paymentDetails.totalRemaining > 0 && openShares.length > 0;
    const blocked = !paymentDetails.sharesAssigned;

    const parsedAmount = draft.amount.trim() ? Number(draft.amount) : null;

    const draftError = ((): string | null => {
        if (!draft.touched) {
            return null;
        }
        if (parsedAmount === null || Number.isNaN(parsedAmount)) {
            return 'Введите сумму';
        }
        if (parsedAmount <= 0) {
            return 'Сумма должна быть больше нуля';
        }
        if (parsedAmount > maxAmount) {
            return `Не больше $ ${formatMoney(maxAmount)}`;
        }
        if (!draft.receiverId) {
            return 'Выберите получателя';
        }
        if (!draft.paidAt) {
            return 'Выберите дату';
        }
        return null;
    })();

    const submitDraft = (): void => {
        setDraft(prev => ({ ...prev, touched: true }));
        const amount = parsedAmount;
        if (!draft.receiverId || amount === null || !draft.paidAt || amount > maxAmount || amount <= 0) {
            setAmountErrorOpen(true);
            return;
        }

        addPayment({
            newPayments: [{
                receiverId: draft.receiverId,
                amount,
                paidAt: draft.paidAt.toISOString(),
            }],
        });
    };

    const confirmDelete = (): void => {
        if (!deleteTarget) {
            return;
        }
        softDelete({
            paymentId: deleteTarget.id,
            comment: deleteComment.trim() || undefined,
        });
        setDeleteTarget(null);
        setDeleteComment('');
    };

    const rows: PaymentRow[] = [
        ...(canAdd ? [{ kind: 'draft' as const, ...draft }] : []),
        ...paymentDetails.payments.map(payment => ({ kind: 'live' as const, ...payment })),
        ...(showDeleted
            ? paymentDetails.deletedPayments.map(payment => ({ kind: 'deleted' as const, ...payment }))
            : []),
    ];

    const renderActions = (row: PaymentRow): ReactNode => {
        if (row.kind === 'draft') {
            return (
                <Button size="sm" variant="primary" disabled={isAdding} onClick={submitDraft}>
                    Добавить
                </Button>
            );
        }
        if (row.kind === 'deleted') {
            return (
                <Button size="sm" variant="ghost" disabled={isRestoring} onClick={() => restore({ paymentId: row.id })}>
                    Вернуть
                </Button>
            );
        }
        return (
            <Button size="sm" variant="dangerGhost" disabled={isDeleting} onClick={() => setDeleteTarget(row)}>
                <IconTrash width={14} height={14} />
                Удалить
            </Button>
        );
    };

    const panelBody = ((): ReactNode => {
        if (blocked) {
            return (
                <div className={tableStyles.empty}>
                    <b>Сначала распределите долг</b>
                    Выплата привязывается к доле получателя.
                </div>
            );
        }

        if (!paymentDetails.payments.length && !canAdd && !showDeleted) {
            return (
                <div className={tableStyles.empty}>
                    <b>Выплат пока нет</b>
                </div>
            );
        }

        return (
            <>
                <div className={tableStyles.wrap}>
                    <table className={[tableStyles.tbl, styles.paymentsTbl, 'payment-stack-table'].join(' ')}>
                        <colgroup>
                            <col className={styles.colDate} />
                            <col className={styles.colReceiver} />
                            <col className={styles.colAmount} />
                            <col className={styles.colAdded} />
                            <col className={styles.colActs} />
                        </colgroup>
                        <thead>
                            <tr>
                                <th>Дата</th>
                                <th>Получатель</th>
                                <th className={tableStyles.r}>Сумма, $</th>
                                <th>Добавил</th>
                                <th className={styles.actsHead} />
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => {
                                const key = row.kind === 'draft' ? 'draft' : `${row.kind}-${row.id}`;
                                const deleted = row.kind === 'deleted';

                                return (
                                    <tr key={key} className={deleted ? styles.deletedRow : undefined}>
                                        <td className="title" data-label="Дата">
                                            {row.kind === 'draft'
                                                ? (
                                                        <DateField
                                                            value={row.paidAt}
                                                            onChange={value => setDraft(prev => ({ ...prev, paidAt: value }))}
                                                        />
                                                    )
                                                : formatDate(row.paidAt)}
                                        </td>
                                        <td data-label="Получатель">
                                            {row.kind === 'draft'
                                                ? (
                                                        isSingleOpen
                                                            ? (openShares[0]?.receiverName ?? '—')
                                                            : (
                                                                    <Select
                                                                        value={row.receiverId}
                                                                        options={openShares.map(share => ({
                                                                            value: share.receiverId,
                                                                            label: share.receiverName,
                                                                        }))}
                                                                        placeholder="Получатель"
                                                                        onChange={value => setDraft(prev => ({
                                                                            ...prev,
                                                                            receiverId: value,
                                                                        }))}
                                                                    />
                                                                )
                                                    )
                                                : (
                                                        <>
                                                            {row.receiverName}
                                                            {deleted && (
                                                                <div className={styles.deletedWhy}>
                                                                    Удалил
                                                                    {' '}
                                                                    {row.deletedBy?.nickname ?? '—'}
                                                                    {' '}
                                                                    {formatDate(row.deletedAt, { short: true })}
                                                                    {row.deletedComment ? `: «${row.deletedComment}»` : ''}
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                        </td>
                                        <td className={tableStyles.r} data-label="Сумма, $">
                                            {row.kind === 'draft'
                                                ? (
                                                        <div>
                                                            <div className={styles.draftAmountRow}>
                                                                <Input
                                                                    className={[
                                                                        styles.money,
                                                                        styles.draftAffix,
                                                                        amountErrorOpen && draftError ? inputStyles.invalid : null,
                                                                    ].filter(Boolean).join(' ')}
                                                                    inputMode="decimal"
                                                                    placeholder={`до ${maxAmount.toLocaleString('ru-RU')}`}
                                                                    value={row.amount}
                                                                    onChange={(event) => {
                                                                        setDraft(prev => ({
                                                                            ...prev,
                                                                            amount: event.target.value,
                                                                        }));
                                                                        setAmountErrorOpen(false);
                                                                    }}
                                                                />
                                                                <Button
                                                                    variant="link"
                                                                    size="sm"
                                                                    className={styles.draftFill}
                                                                    title={`Внести весь остаток $ ${formatMoney(maxAmount)}`}
                                                                    onClick={() => setDraft(prev => ({
                                                                        ...prev,
                                                                        amount: String(maxAmount),
                                                                        touched: true,
                                                                    }))}
                                                                >
                                                                    Весь остаток
                                                                </Button>
                                                            </div>
                                                            {amountErrorOpen && draftError && (
                                                                <div className={styles.fieldError}>{draftError}</div>
                                                            )}
                                                        </div>
                                                    )
                                                : (
                                                        <span className={[
                                                            tableStyles.strong,
                                                            styles.money,
                                                            deleted ? styles.deletedMoney : null,
                                                        ].filter(Boolean).join(' ')}
                                                        >
                                                            {formatMoney(row.amount)}
                                                        </span>
                                                    )}
                                        </td>
                                        <td className={styles.addedBy} data-label="Добавил">
                                            {row.kind === 'draft' ? '—' : row.createdBy?.nickname ?? '—'}
                                        </td>
                                        <td className={styles.acts} data-label="">
                                            {renderActions(row)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {paymentDetails.deletedPayments.length > 0 && (
                    <div className={styles.deletedToggle}>
                        <Button variant="link" size="sm" onClick={() => setShowDeleted(value => !value)}>
                            {showDeleted
                                ? 'Скрыть удалённые'
                                : `Показать удалённые (${paymentDetails.deletedPayments.length})`}
                        </Button>
                    </div>
                )}
            </>
        );
    })();

    return (
        <>
            <Panel>
                <PanelHead title="Выплаты" />
                {panelBody}
            </Panel>

            <Drawer
                open={deleteTarget !== null}
                onClose={() => {
                    setDeleteTarget(null);
                    setDeleteComment('');
                }}
                title="Удалить выплату?"
                footer={(
                    <>
                        <Button size="sm" onClick={() => setDeleteTarget(null)}>Отмена</Button>
                        <Button size="sm" variant="danger" disabled={isDeleting} onClick={confirmDelete}>
                            Удалить
                        </Button>
                    </>
                )}
            >
                {deleteTarget && (
                    <>
                        <p>
                            {formatMoney(deleteTarget.amount)}
                            {' '}
                            от
                            {' '}
                            {deleteTarget.receiverName}
                            ,
                            {' '}
                            {formatDate(deleteTarget.paidAt)}
                            . Остаток пересчитается, запись останется в истории удалённых.
                        </p>
                        <Textarea
                            placeholder="Комментарий — необязательно"
                            rows={3}
                            maxLength={500}
                            value={deleteComment}
                            onChange={event => setDeleteComment(event.target.value)}
                        />
                    </>
                )}
            </Drawer>
        </>
    );
};
