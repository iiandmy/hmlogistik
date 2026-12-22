import type { FC } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import {
    useCreateReceiver,
    useReceiversList,
    useUpdateReceiver,
} from '~api/receivers';
import {
    Button,
    Field,
    IconBack,
    IconEdit,
    IconPlus,
    Input,
    Modal,
    Panel,
    tableStyles,
    useToast,
} from '~ui';
import { useIsMobile } from '~utils/hooks/use-is-mobile';
import { formatMoney } from '~utils/lib/format';
import styles from './receivers-page.module.css';

export const ReceiversPage: FC = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const isMobile = useIsMobile();
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingReceiver, setEditingReceiver] = useState<{ id: number; name: string } | null>(null);
    const [name, setName] = useState('');
    const [nameError, setNameError] = useState<string | null>(null);
    const { data, isLoading } = useReceiversList();

    const modalOpen = isCreateOpen || editingReceiver !== null;

    const resetModal = (): void => {
        setIsCreateOpen(false);
        setEditingReceiver(null);
        setName('');
        setNameError(null);
    };

    const openCreate = (): void => {
        setEditingReceiver(null);
        setName('');
        setNameError(null);
        setIsCreateOpen(true);
    };

    const openEdit = (record: { id: number; name: string }): void => {
        setIsCreateOpen(false);
        setEditingReceiver(record);
        setName(record.name);
        setNameError(null);
    };

    const createMutation = useCreateReceiver({
        onError: () => toast.show('Не удалось создать получателя'),
        onSuccess: () => {
            toast.show('Получатель создан');
            resetModal();
        },
    });

    const updateMutation = useUpdateReceiver(
        { id: String(editingReceiver?.id ?? 0) },
        {
            onError: () => toast.show('Не удалось обновить получателя'),
            onSuccess: () => {
                toast.show('Получатель обновлен');
                resetModal();
            },
        },
    );

    const validateName = (value: string): string | null => {
        const trimmed = value.trim();
        if (!trimmed) {
            return 'Введите название';
        }
        const duplicate = (data?.items ?? []).some(
            item => item.name.toLowerCase() === trimmed.toLowerCase()
                && item.id !== editingReceiver?.id,
        );
        if (duplicate) {
            return 'Такой получатель уже есть';
        }
        return null;
    };

    const submitReceiver = (): void => {
        const err = validateName(name);
        if (err) {
            setNameError(err);
            return;
        }
        const trimmed = name.trim();
        if (editingReceiver) {
            updateMutation.mutate({ name: trimmed });
        }
        else {
            createMutation.mutate({ name: trimmed });
        }
    };

    const items = data?.items ?? [];
    const isSaving = createMutation.isPending || updateMutation.isPending;

    return (
        <div className={styles.page}>
            {isMobile && (
                <button
                    type="button"
                    className={styles.crumb}
                    onClick={() => {
                        void navigate({ to: '/directories' });
                    }}
                >
                    <IconBack aria-hidden />
                    Справочники
                </button>
            )}
            <header className={styles.bar}>
                <h1 className={styles.title}>Получатели</h1>
                <Button variant="primary" className={styles.createButton} onClick={openCreate}>
                    <IconPlus aria-hidden />
                    <span className={styles.createLabel}>Новый получатель</span>
                </Button>
            </header>

            <Panel className={isLoading ? styles.loading : undefined}>
                <div className={[tableStyles.wrap, styles.tableWrap].join(' ')}>
                    <table className={tableStyles.tbl}>
                        <thead>
                            <tr>
                                <th>Название</th>
                                <th className={tableStyles.r}>Отправок</th>
                                <th className={tableStyles.r}>Долг, $</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {items.map(record => (
                                <tr key={record.id}>
                                    <td className={tableStyles.strong}>{record.name}</td>
                                    <td className={[tableStyles.r, styles.num].join(' ')}>
                                        {record.transfersCount}
                                    </td>
                                    <td className={[tableStyles.r, styles.money].join(' ')}>
                                        {record.debt > 0
                                            ? formatMoney(record.debt)
                                            : <span className={styles.dash}>—</span>}
                                    </td>
                                    <td className={styles.rowActions}>
                                        <Button size="sm" onClick={() => openEdit(record)}>
                                            <IconEdit aria-hidden />
                                            Переименовать
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {isMobile && (
                    <div className={styles.mcards}>
                        {items.map(record => (
                            <div key={record.id} className={styles.mcard}>
                                <div className={styles.mcardRow}>
                                    <span className={styles.mcardId}>{record.name}</span>
                                    <span className={styles.mcardMeta}>
                                        {record.transfersCount}
                                        {' '}
                                        отпр.
                                        {record.debt > 0 ? ` · долг $ ${formatMoney(record.debt)}` : ''}
                                    </span>
                                </div>
                                <div className={styles.mcardActions}>
                                    <Button size="sm" onClick={() => openEdit(record)}>
                                        <IconEdit aria-hidden />
                                        Переименовать
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Panel>

            <Modal
                open={modalOpen}
                onClose={resetModal}
                title={editingReceiver ? 'Переименовать получателя' : 'Новый получатель'}
                description="Название общее для ЖД и авиа."
                footer={(
                    <>
                        <Button onClick={resetModal}>Отмена</Button>
                        <Button
                            variant="primary"
                            disabled={isSaving}
                            onClick={submitReceiver}
                        >
                            {isSaving ? '…' : (editingReceiver ? 'Сохранить' : 'Создать')}
                        </Button>
                    </>
                )}
            >
                <Field label="Название">
                    <Input
                        value={name}
                        invalid={nameError !== null}
                        placeholder="Название получателя"
                        autoFocus
                        onChange={(e) => {
                            setName(e.target.value);
                            if (nameError) {
                                setNameError(null);
                            }
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                submitReceiver();
                            }
                        }}
                    />
                    {nameError && (
                        <span style={{ color: 'var(--hm-bad)', fontSize: 12, marginTop: 4, display: 'block' }}>
                            {nameError}
                        </span>
                    )}
                </Field>
            </Modal>
        </div>
    );
};
