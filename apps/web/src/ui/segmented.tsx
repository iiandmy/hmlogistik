import type { FC, ReactNode } from 'react';
import styles from './segmented.module.css';

export interface SegmentedOption<T extends string> {
    value: T;
    label: ReactNode;
    count?: number;
    dot?: boolean;
}

interface Props<T extends string> {
    'value': T;
    'options': Array<SegmentedOption<T>>;
    'onChange': (value: T) => void;
    'className'?: string;
    'aria-label'?: string;
}

export const Segmented = <T extends string>({
    value,
    options,
    onChange,
    className,
    'aria-label': ariaLabel,
}: Props<T>): ReturnType<FC> => (
    <div
        className={[styles.seg, className].filter(Boolean).join(' ')}
        role="radiogroup"
        aria-label={ariaLabel}
    >
        {options.map(option => (
            <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={option.value === value}
                className={[styles.item, option.value === value ? styles.on : null].filter(Boolean).join(' ')}
                onClick={() => onChange(option.value)}
            >
                {option.label}
                {option.count !== undefined && <span className={styles.count}>{option.count}</span>}
                {option.dot && <span className={styles.dot} aria-hidden />}
            </button>
        ))}
    </div>
);
