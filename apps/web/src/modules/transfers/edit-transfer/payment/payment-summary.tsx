import type { FC } from 'react';
import type { TransferPaymentDetailsDto } from '~api/transfer-payment-details';
import { Panel } from '~ui';
import { formatMoney } from '~utils/lib/format';
import styles from './transfer-payment-tab.module.css';

interface Props {
    paymentDetails: TransferPaymentDetailsDto;
}

export const PaymentSummary: FC<Props> = ({ paymentDetails }) => {
    const { totalDebt, totalPaid, totalRemaining, paymentSummary } = paymentDetails;
    const percent = totalDebt > 0 ? Math.min(100, Math.round((totalPaid / totalDebt) * 100)) : 0;
    const remainingClass = totalRemaining <= 0
        ? styles.kpiOk
        : paymentSummary.status === 'overdue'
            ? styles.kpiBad
            : '';

    return (
        <Panel>
            <div className={styles.kpis}>
                <div className={styles.kpi}>
                    <div className={styles.kpiLabel}>Долг, $</div>
                    <div className={[styles.kpiValue, styles.money].join(' ')}>{formatMoney(totalDebt)}</div>
                </div>
                <div className={styles.kpi}>
                    <div className={styles.kpiLabel}>Оплачено, $</div>
                    <div className={[styles.kpiValue, styles.money, totalPaid > 0 ? styles.kpiOk : null].filter(Boolean).join(' ')}>
                        {formatMoney(totalPaid)}
                    </div>
                </div>
                <div className={styles.kpi}>
                    <div className={styles.kpiLabel}>Остаток, $</div>
                    <div className={[styles.kpiValue, styles.money, remainingClass].filter(Boolean).join(' ')}>
                        {formatMoney(Math.max(totalRemaining, 0))}
                    </div>
                </div>
            </div>
            <div className={styles.progress} role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                <i style={{ width: `${percent}%` }} />
            </div>
        </Panel>
    );
};
