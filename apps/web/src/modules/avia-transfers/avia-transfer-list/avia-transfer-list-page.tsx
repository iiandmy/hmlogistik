import type { FC } from 'react';
import { AviaTransferList } from './components/avia-transfer-list';
import { TransferListNavBar } from './components/transfer-list-nav-bar';
import styles from './avia-transfer-list-page.module.css';

export const AviaTransferListPage: FC = () => (
    <div className={styles.page}>
        <TransferListNavBar />
        <AviaTransferList />
    </div>
);