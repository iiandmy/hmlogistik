import type { FC, ReactNode } from 'react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './button';
import styles from './toast.module.css';

interface ToastItem {
    id: number;
    message: ReactNode;
    actionLabel?: string;
    onAction?: () => void;
}

interface ToastApi {
    show: (message: ReactNode, opts?: { actionLabel?: string; onAction?: () => void; duration?: number }) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

let seq = 0;

export const ToastProvider: FC<{ children: ReactNode }> = ({ children }) => {
    const [items, setItems] = useState<ToastItem[]>([]);

    const show = useCallback<ToastApi['show']>((message, opts) => {
        const id = ++seq;
        setItems(prev => [...prev, {
            id,
            message,
            actionLabel: opts?.actionLabel,
            onAction: opts?.onAction,
        }]);
        window.setTimeout(() => {
            setItems(prev => prev.filter(item => item.id !== id));
        }, opts?.duration ?? 4000);
    }, []);

    const api = useMemo(() => ({ show }), [show]);

    return (
        <ToastContext.Provider value={api}>
            {children}
            {typeof document !== 'undefined' && createPortal(
                <div className={styles.host}>
                    {items.map(item => (
                        <div key={item.id} className={[styles.toast, styles.show].join(' ')}>
                            <span>{item.message}</span>
                            {item.onAction && (
                                <Button
                                    variant="link"
                                    onClick={() => {
                                        item.onAction?.();
                                        setItems(prev => prev.filter(x => x.id !== item.id));
                                    }}
                                >
                                    {item.actionLabel ?? 'Отменить'}
                                </Button>
                            )}
                        </div>
                    ))}
                </div>,
                document.body,
            )}
        </ToastContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components -- hook pairs with ToastProvider
export const useToast = (): ToastApi => {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error('useToast outside ToastProvider');
    }
    return ctx;
};
