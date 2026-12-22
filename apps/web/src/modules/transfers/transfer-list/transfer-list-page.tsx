import type { FC } from 'react';
import { TransferList } from './components/transfer-list';
import { TransferListNavBar } from './components/transfer-list-nav-bar';
import styles from './transfer-list-page.module.css';

export const TransferListPage: FC = () => (
    <div className={styles.page}>
        <TransferListNavBar />
        <TransferList />
    </div>
);
