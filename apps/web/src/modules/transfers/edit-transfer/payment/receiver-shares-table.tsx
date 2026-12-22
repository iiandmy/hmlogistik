import type { FC, ReactNode } from 'react';
import type { TransferPaymentDetailsDto } from '~api/transfer-payment-details';
import { useState } from 'react';
import { useUpdateTransferPaymentDetails } from '~api/transfer-payment-details';
import { PaymentStatusText } from '~components/payment-status-text';
import {
    Button,
    IconEdit,
    IconLock,
    Input,
    Panel,
    PanelHead,
    tableStyles,
    useToast,
} from '~ui';
import { formatDate, formatMoney } from '~utils/lib/format';
import styles from './transfer-payment-tab.module.css';

interface Props {
    transferId: string;
    paymentDetails: TransferPaymentDetailsDto;
}

export const ReceiverSharesTable: FC<Props> = ({ transferId, paymentDetails }) => {
    const toast = useToast();
    const isSingleReceiver = paymentDetails.shares.length === 1;
    const canEdit = !paymentDetails.sharesLocked && !isSingleReceiver;
    const [editing, setEditing] = useState(!paymentDetails.sharesAssigned && canEdit);
    const [draftAmounts, setDraftAmounts] = useState<Record<number, string>>(
        Object.fromEntries(
            paymentDetails.shares.map(share => [share.receiverId, share.amount != null ? String(share.amount) : '']),
        ),
    );

    const { mutate: updateShares, isPending } = useUpdateTransferPaymentDetails(
        { transferId },
        {
            onSuccess: () => {
                toast.show('Доли сохранены');
                setEditing(false);
            },
            onError: (error) => {
                toast.show(error.message);
            },
        },
    );

    const draftTotal = Number(
        paymentDetails.shares
            .reduce((sum, share) => sum + Number(draftAmounts[share.receiverId] || 0), 0)
            .toFixed(2),
    );
    const totalsMatch = draftTotal === paymentDetails.totalDebt;
    const hasEmpty = paymentDetails.shares.some(
        share => !draftAmounts[share.receiverId]?.trim(),
    );

    const startEditing = (): void => {
        setDraftAmounts(
            Object.fromEntries(
                paymentDetails.shares.map(share => [share.receiverId, share.amount != null ? String(share.amount) : '']),
            ),
        );
        setEditing(true);
    };

    const splitEvenly = (): void => {
        const count = paymentDetails.shares.length;
        const base = Math.floor((paymentDetails.totalDebt / count) * 100) / 100;
        const amounts = paymentDetails.shares.map(() => base);
        const remainder = Number((paymentDetails.totalDebt - base * count).toFixed(2));
        amounts[amounts.length - 1] = Number((base + remainder).toFixed(2));
        setDraftAmounts(
            Object.fromEntries(
                paymentDetails.shares.map((share, index) => [share.receiverId, String(amounts[index] ?? '')]),
            ),
        );
    };

    const saveShares = (): void => {
        updateShares({
            shares: paymentDetails.shares.map(share => ({
                receiverId: share.receiverId,
                amount: draftAmounts[share.receiverId] ? Number(draftAmounts[share.receiverId]) : null,
            })),
        });
    };

    const headRight = ((): ReactNode => {
        if (isSingleReceiver) {
            return (
                <span className={styles.lockline}>
                    <IconLock width={12} height={12} />
                    Один получатель — доля равна цене
                </span>
            );
        }
        if (paymentDetails.sharesLocked) {
            return (
                <span className={styles.lockline}>
                    <IconLock width={12} height={12} />
                    Есть выплаты — доли зафиксированы
                </span>
            );
        }
        if (canEdit && !editing) {
            return (
                <Button size="sm" onClick={startEditing}>
                    <IconEdit width={14} height={14} />
                    Изменить доли
                </Button>
            );
        }
        return null;
    })();

    const title = editing && !paymentDetails.sharesAssigned
        ? 'Распределите долг между получателями'
        : 'Получатели';

    return (
        <Panel>
            <PanelHead title={title} right={headRight ?? undefined} />
            <div className={tableStyles.wrap}>
                <table className={[tableStyles.tbl, 'payment-stack-table'].join(' ')}>
                    <thead>
                        <tr>
                            <th>Получатель</th>
                            <th className={tableStyles.r}>Доля, $</th>
                            <th className={tableStyles.r}>Оплачено, $</th>
                            <th className={tableStyles.r}>Остаток, $</th>
                            <th>Срок оплаты</th>
                            <th>Статус</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paymentDetails.shares.map(share => (
                            <tr key={share.receiverId}>
                                <td className={[tableStyles.strong, 'title'].join(' ')} data-label="Получатель">
                                    {share.receiverName}
                                </td>
                                <td className={tableStyles.r} data-label="Доля, $">
                                    {editing
                                        ? (
                                                <Input
                                                    className={[styles.money, styles.shareAffix].join(' ')}
                                                    inputMode="decimal"
                                                    placeholder="0"
                                                    value={draftAmounts[share.receiverId] ?? ''}
                                                    onChange={(event) => {
                                                        const value = event.target.value;
                                                        setDraftAmounts(prev => ({ ...prev, [share.receiverId]: value }));
                                                    }}
                                                />
                                            )
                                        : (
                                                <span className={styles.money}>{formatMoney(share.amount ?? 0)}</span>
                                            )}
                                </td>
                                <td className={[tableStyles.r, styles.money].join(' ')} data-label="Оплачено, $">
                                    {formatMoney(share.paidAmount)}
                                </td>
                                <td className={[tableStyles.r, styles.money, tableStyles.strong].join(' ')} data-label="Остаток, $">
                                    {share.remainingAmount === null ? '—' : formatMoney(share.remainingAmount)}
                                </td>
                                <td data-label="Срок оплаты">
                                    {share.dueDate
                                        ? (
                                                <>
                                                    {formatDate(share.dueDate)}
                                                    <div className={tableStyles.sub}>
                                                        акт +
                                                        {' '}
                                                        {share.delayDays}
                                                        {' '}
                                                        дн
                                                        {share.isDelayException ? ' · исключение' : ''}
                                                    </div>
                                                </>
                                            )
                                        : (
                                                <span className={tableStyles.sub}>
                                                    {share.amount == null ? '—' : 'нет даты акта'}
                                                </span>
                                            )}
                                </td>
                                <td data-label="Статус">
                                    <PaymentStatusText status={share.status} overdueDays={share.overdueDays} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    {editing && (
                        <tfoot>
                            <tr>
                                <td className="title">Итого</td>
                                <td className={tableStyles.r} data-label="Распределено">
                                    <span className={[styles.shareSum, !totalsMatch ? styles.shareSumBad : null].filter(Boolean).join(' ')}>
                                        {formatMoney(draftTotal)}
                                        {' '}
                                        из
                                        {' '}
                                        {formatMoney(paymentDetails.totalDebt)}
                                    </span>
                                </td>
                                <td className="mHide" colSpan={2} />
                                <td colSpan={2} className={[tableStyles.r, 'mHide'].join(' ')}>
                                    <div className={styles.footerActions}>
                                        <Button size="sm" variant="ghost" onClick={splitEvenly}>Поровну</Button>
                                        {paymentDetails.sharesAssigned && (
                                            <Button size="sm" onClick={() => setEditing(false)}>Отмена</Button>
                                        )}
                                        <Button
                                            size="sm"
                                            variant="primary"
                                            disabled={!totalsMatch || hasEmpty || isPending}
                                            onClick={saveShares}
                                        >
                                            Сохранить доли
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
            {editing && (
                <div className={styles.mobileFooter}>
                    <div className={styles.footerActions}>
                        <Button size="sm" variant="ghost" onClick={splitEvenly}>Поровну</Button>
                        {paymentDetails.sharesAssigned && (
                            <Button size="sm" onClick={() => setEditing(false)}>Отмена</Button>
                        )}
                        <Button
                            size="sm"
                            variant="primary"
                            disabled={!totalsMatch || hasEmpty || isPending}
                            onClick={saveShares}
                        >
                            Сохранить доли
                        </Button>
                    </div>
                </div>
            )}
        </Panel>
    );
};
