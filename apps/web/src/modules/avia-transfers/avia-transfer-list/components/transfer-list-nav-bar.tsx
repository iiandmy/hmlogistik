import type { FC } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Button, IconPlus } from '~ui';
import styles from './transfer-list-nav-bar.module.css';

export const TransferListNavBar: FC = () => {
    const navigate = useNavigate();

    return (
        <header className={styles.bar}>
            <h1 className={styles.title}>Отправки авиа</h1>
            <Button
                variant="primary"
                className={styles.createButton}
                onClick={() => navigate({ to: '/avia-transfers/create' })}
            >
                <IconPlus aria-hidden />
                <span className={styles.createLabel}>Новая авиа</span>
            </Button>
        </header>
    );
};
