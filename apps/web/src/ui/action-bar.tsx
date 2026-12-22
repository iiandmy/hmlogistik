import type { FC, ReactNode } from 'react';
import styles from './action-bar.module.css';

interface Props {
    show: boolean;
    label: ReactNode;
    children: ReactNode;
}

export const ActionBar: FC<Props> = ({ show, label, children }) => (
    <div className={[styles.bar, show ? styles.show : null].filter(Boolean).join(' ')}>
        <span className={styles.label}>{label}</span>
        {children}
    </div>
);
