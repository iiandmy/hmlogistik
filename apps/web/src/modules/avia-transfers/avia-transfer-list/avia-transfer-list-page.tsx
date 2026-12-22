import type { FC } from 'react';
import styles from './avia-transfer-list-page.module.css';
import { AviaTransferList } from './components/avia-transfer-list';
import { TransferListNavBar } from './components/transfer-list-nav-bar';

export const AviaTransferListPage: FC = () => (
    <div className={styles.page}>
        <TransferListNavBar />
        <AviaTransferList />
    </div>
);
