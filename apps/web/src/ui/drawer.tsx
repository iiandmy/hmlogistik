import type { FC, ReactNode } from 'react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './button';
import styles from './drawer.module.css';
import { IconX } from './icons';

interface Props {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    sub?: ReactNode;
    footer?: ReactNode;
    children: ReactNode;
}

export const Drawer: FC<Props> = ({ open, onClose, title, sub, footer, children }) => {
    useEffect(() => {
        if (!open) {
            return;
        }
        const onKey = (event: KeyboardEvent): void => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        document.addEventListener('keydown', onKey);
        return (): void => document.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (typeof document === 'undefined') {
        return null;
    }

    return createPortal(
        <>
            <div className={styles.scrim} aria-hidden />
            <aside className={[styles.root, open ? styles.open : null].filter(Boolean).join(' ')} aria-hidden={!open}>
                <div className={styles.head}>
                    <div style={{ flex: 1 }}>
                        <h3 className={styles.title}>{title}</h3>
                        {sub !== undefined && <div className={styles.sub}>{sub}</div>}
                    </div>
                    <Button variant="ghost" size="icon" aria-label="Закрыть" onClick={onClose}>
                        <IconX />
                    </Button>
                </div>
                <div className={styles.body}>{children}</div>
                {footer !== undefined && <div className={styles.foot}>{footer}</div>}
            </aside>
        </>,
        document.body,
    );
};
