import type { FC, ReactNode } from 'react';
import styles from './field.module.css';

interface FieldProps {
    label: ReactNode;
    required?: boolean;
    aside?: ReactNode;
    hint?: ReactNode;
    children: ReactNode;
    className?: string;
    full?: boolean;
}

export const Field: FC<FieldProps> = ({
    label,
    required,
    aside,
    hint,
    children,
    className,
    full,
}) => (
    <div className={[styles.field, full ? styles.full : null, className].filter(Boolean).join(' ')}>
        <div className={styles.label}>
            {label}
            {required && <span className={styles.req}>*</span>}
            {aside !== undefined && <span className={styles.aside}>{aside}</span>}
        </div>
        {children}
        {hint !== undefined && <div className={styles.hint}>{hint}</div>}
    </div>
);

interface FieldGridProps {
    children: ReactNode;
    className?: string;
}

export const FieldGrid: FC<FieldGridProps> = ({ children, className }) => (
    <div className={[styles.grid, className].filter(Boolean).join(' ')}>{children}</div>
);

// eslint-disable-next-line react-refresh/only-export-components -- shared CSS module for field hints
export const fieldStyles = styles;
