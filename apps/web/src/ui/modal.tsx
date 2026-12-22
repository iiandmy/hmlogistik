import type { FC, ReactNode } from 'react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import styles from './modal.module.css';

interface Props {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    description?: ReactNode;
    footer?: ReactNode;
    children?: ReactNode;
}

export const Modal: FC<Props> = ({ open, onClose, title, description, footer, children }) => {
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

    if (typeof document === 'undefined' || !open) {
        return null;
    }

    return createPortal(
        <>
            <div
                className={[styles.scrim, styles.scrimShow].join(' ')}
                aria-hidden
                onClick={onClose}
            />
            <div
                className={[styles.dialog, styles.dialogShow].join(' ')}
                role="dialog"
                aria-modal="true"
                aria-labelledby="ui-modal-title"
            >
                <h3 id="ui-modal-title" className={styles.title}>
                    {title}
                </h3>
                {description !== undefined && <p className={styles.description}>{description}</p>}
                {children !== undefined && <div className={styles.body}>{children}</div>}
                {footer !== undefined && <div className={styles.actions}>{footer}</div>}
            </div>
        </>,
        document.body,
    );
};
