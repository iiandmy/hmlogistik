import type { ReactNode } from 'react';

interface ToastLike {
    show: (
        message: ReactNode,
        opts?: { actionLabel?: string; onAction?: () => void; duration?: number },
    ) => void;
}

interface ShowUndoToastParams {
    toast: ToastLike;
    message: string;
    onUndo: () => void | Promise<void>;
    duration?: number;
}

export const showUndoToast = ({
    toast,
    message,
    onUndo,
    duration = 8000,
}: ShowUndoToastParams): void => {
    toast.show(message, {
        actionLabel: 'Отменить',
        duration,
        onAction: () => {
            void onUndo();
        },
    });
};
