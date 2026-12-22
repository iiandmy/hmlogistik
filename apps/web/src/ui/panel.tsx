import type { FC, HTMLAttributes, ReactNode } from 'react';
import styles from './panel.module.css';

interface PanelProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
}

export const Panel: FC<PanelProps> = ({ className, children, ...rest }) => (
    <div className={[styles.panel, className].filter(Boolean).join(' ')} {...rest}>
        {children}
    </div>
);

interface PanelHeadProps {
    title: ReactNode;
    right?: ReactNode;
}

export const PanelHead: FC<PanelHeadProps> = ({ title, right }) => (
    <div className={styles.head}>
        <h3 className={styles.title}>{title}</h3>
        {right !== undefined && <div className={styles.right}>{right}</div>}
    </div>
);

interface PanelSectionProps {
    title?: ReactNode;
    children: ReactNode;
    className?: string;
}

export const PanelSection: FC<PanelSectionProps> = ({ title, children, className }) => (
    <div className={[styles.section, className].filter(Boolean).join(' ')}>
        {title !== undefined && <h3 className={styles.sectionTitle}>{title}</h3>}
        {children}
    </div>
);
