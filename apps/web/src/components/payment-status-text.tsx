import type { FC } from 'react';
import { StatusText, type PaymentStatus } from '~ui';

export type { PaymentStatus };

interface Props {
    status: PaymentStatus;
    overdueDays?: number | null;
}

export const PaymentStatusText: FC<Props> = props => <StatusText {...props} />;