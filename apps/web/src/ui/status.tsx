import type { FC } from 'react';
import styles from './status.module.css';

export type PaymentStatus = 'paid' | 'overdue' | 'awaiting' | 'noAct' | 'noShares';

interface Props {
    status: PaymentStatus;
    overdueDays?: number | null;
    className?: string;
}

const label = (status: PaymentStatus, overdueDays?: number | null): string => {
    switch (status) {
        case 'paid':
            return 'Оплачено';
        case 'overdue':
            return `Просрочка ${overdueDays ?? 0} дн`;
        case 'awaiting':
            return 'Ждёт оплаты';
        case 'noAct':
            return 'Нет акта';
        case 'noShares':
            return 'Доли не распределены';
    }
};

export const StatusText: FC<Props> = ({ status, overdueDays, className }) => {
    const classes = [
        styles.st,
        status === 'paid' ? styles.ok : null,
        status === 'overdue' ? styles.bad : null,
        status === 'noAct' ? styles.mute : null,
        className,
    ].filter(Boolean).join(' ');

    return <span className={classes}>{label(status, overdueDays)}</span>;
};
