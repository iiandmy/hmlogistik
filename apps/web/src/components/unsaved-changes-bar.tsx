import type { FC } from 'react';
import { useBlocker } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ActionBar, Button, Drawer } from '~ui';
import styles from './unsaved-changes-bar.module.css';

interface Props {
    dirty: boolean;
    saving?: boolean;
    message?: string;
    resetLabel?: string;
    saveLabel?: string;
    onReset: () => void;
    onSave: () => void;
}

export const UnsavedChangesBar: FC<Props> = ({
    dirty,
    saving = false,
    message = 'Есть несохранённые изменения',
    resetLabel = 'Сбросить',
    saveLabel = 'Сохранить',
    onReset,
    onSave,
}) => {
    const blocker = useBlocker({
        shouldBlockFn: () => dirty,
        enableBeforeUnload: dirty,
        withResolver: true,
    });

    const [leaveOpen, setLeaveOpen] = useState(false);

    useEffect(() => {
        if (blocker.status === 'blocked') {
            setLeaveOpen(true);
        }
    }, [blocker.status]);

    const closeLeave = (): void => {
        setLeaveOpen(false);
        blocker.reset?.();
    };

    return (
        <>
            <ActionBar show={dirty} label={message}>
                <div className={styles.actions}>
                    <Button size="sm" onClick={onReset} disabled={saving}>
                        {resetLabel}
                    </Button>
                    <Button
                        size="sm"
                        variant="primary"
                        data-variant="primary"
                        disabled={saving}
                        onClick={onSave}
                    >
                        {saving ? '…' : saveLabel}
                    </Button>
                </div>
            </ActionBar>

            <Drawer
                open={leaveOpen}
                onClose={closeLeave}
                title="Уйти без сохранения?"
                footer={(
                    <>
                        <Button size="sm" onClick={closeLeave}>
                            Остаться
                        </Button>
                        <Button
                            size="sm"
                            variant="danger"
                            onClick={() => {
                                setLeaveOpen(false);
                                blocker.proceed?.();
                            }}
                        >
                            Уйти
                        </Button>
                    </>
                )}
            >
                Несохранённые изменения будут потеряны.
            </Drawer>
        </>
    );
};
