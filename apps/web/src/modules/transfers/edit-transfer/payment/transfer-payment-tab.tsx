import type { FC } from 'react';
import type { TransferPaymentDetailsDto } from '~api/transfer-payment-details';
import { PaymentSummary } from './payment-summary';
import { PaymentsTable } from './payments-table';
import { ReceiverSharesTable } from './receiver-shares-table';
import styles from './transfer-payment-tab.module.css';

interface Props {
    transferId: string;
    paymentDetails: TransferPaymentDetailsDto;
}

export const TransferPaymentTab: FC<Props> = ({ transferId, paymentDetails }) => (
    <div className={styles.stack}>
        <PaymentSummary paymentDetails={paymentDetails} />
        <ReceiverSharesTable transferId={transferId} paymentDetails={paymentDetails} />
        <PaymentsTable transferId={transferId} paymentDetails={paymentDetails} />
    </div>
);
