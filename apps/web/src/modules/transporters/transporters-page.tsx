import type { FC } from 'react';
import type { CreateTransporterPayload, TransporterDto, TransporterType } from '~api/transporters';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useReceiversList } from '~api/receivers';
import {
    useCreateTransporter,
    useTransportersList,
    useUpdateTransporter,
} from '~api/transporters';
import {
    Affix,
    Button,
    Drawer,
    Field,
    IconBack,
    IconEdit,
    IconLock,
    IconPlus,
    IconTrash,
    Input,
    Panel,
    Segmented,
    Select,
    tableStyles,
    useToast,
} from '~ui';
import { useIsMobile } from '~utils/hooks/use-is-mobile';
import styles from './transporters-page.module.css';

interface DelayExceptionValue {
    receiverId: number | null;
    paymentDelayDays: number;
}

interface TransporterFormState {
    name: string;
    type: TransporterType;
    paymentDelayDays: number;
    paymentDelayExceptions: DelayExceptionValue[];
}

const emptyForm = (): TransporterFormState => ({
    name: '',
    type: 'Rail',
    paymentDelayDays: 0,
    paymentDelayExceptions: [],
});

const fromTransporter = (record: TransporterDto): TransporterFormState => ({
    name: record.name,
    type: record.type,
    paymentDelayDays: record.paymentDelayDays ?? 0,
    paymentDelayExceptions: record.paymentDelayExceptions.map(rule => ({
        receiverId: rule.receiver.id,
        paymentDelayDays: rule.paymentDelayDays,
    })),
});

const parseIntSafe = (text: string): number => {
    const value = Number.parseInt(text, 10);
    return Number.isFinite(value) ? value : 0;
};

export const TransportersPage: FC = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const isMobile = useIsMobile();
    const [drawerMode, setDrawerMode] = useState<'closed' | 'create' | 'edit'>('closed');
    const [editing, setEditing] = useState<TransporterDto | null>(null);
    const [form, setForm] = useState<TransporterFormState>(emptyForm);

    const { data, isLoading } = useTransportersList();
    const { data: receiversData } = useReceiversList();

    const receiverOptions = (receiversData?.items ?? []).map(receiver => ({
        value: receiver.id,
        label: receiver.name,
    }));

    const closeDrawer = (): void => {
        setDrawerMode('closed');
        setEditing(null);
        setForm(emptyForm());
    };

    const createMutation = useCreateTransporter({
        onError: () => toast.show('Не удалось создать перевозчика'),
        onSuccess: () => {
            toast.show('Перевозчик создан');
            closeDrawer();
        },
    });

    const updateMutation = useUpdateTransporter(
        { id: String(editing?.id ?? 0) },
        {
            onError: () => toast.show('Не удалось обновить перевозчика'),
            onSuccess: () => {
                toast.show('Перевозчик обновлен');
                closeDrawer();
            },
        },
    );

    const openCreate = (): void => {
        setEditing(null);
        setForm(emptyForm());
        setDrawerMode('create');
    };

    const openEdit = (record: TransporterDto): void => {
        setEditing(record);
        setForm(fromTransporter(record));
        setDrawerMode('edit');
    };

    useEffect(() => {
        if (drawerMode === 'closed') {
            setForm(emptyForm());
        }
    }, [drawerMode]);

    const mapDelayExceptionsToPayload = (
        exceptions: DelayExceptionValue[],
    ): CreateTransporterPayload['paymentDelayExceptions'] => exceptions
        .filter(exception => exception.receiverId !== null)
        .map(exception => ({
            receiverId: Number(exception.receiverId),
            paymentDelayDays: Number(exception.paymentDelayDays ?? 0),
        }));

    const saveTransporter = (): void => {
        const trimmed = form.name.trim();
        if (!trimmed) {
            toast.show('Введите название');
            return;
        }

        if (drawerMode === 'create') {
            const payload: CreateTransporterPayload = {
                name: trimmed,
                type: form.type,
                paymentDelayDays: form.type === 'Rail' ? form.paymentDelayDays : null,
                paymentDelayExceptions: form.type === 'Rail'
                    ? mapDelayExceptionsToPayload(form.paymentDelayExceptions)
                    : [],
            };
            createMutation.mutate(payload);
            return;
        }

        if (!editing) {
            return;
        }

        updateMutation.mutate({
            name: trimmed,
            paymentDelayDays: editing.type === 'Rail' ? form.paymentDelayDays : null,
            paymentDelayExceptions: editing.type === 'Rail'
                ? mapDelayExceptionsToPayload(form.paymentDelayExceptions)
                : [],
        });
    };

    const addException = (): void => {
        const used = new Set(
            form.paymentDelayExceptions
                .map(rule => rule.receiverId)
                .filter((id): id is number => id !== null),
        );
        const free = receiverOptions.find(option => !used.has(option.value));
        if (!free) {
            toast.show('Исключения уже есть для всех получателей');
            return;
        }
        setForm(prev => ({
            ...prev,
            paymentDelayExceptions: [
                ...prev.paymentDelayExceptions,
                { receiverId: free.value, paymentDelayDays: 30 },
            ],
        }));
    };

    const removeException = (index: number): void => {
        setForm(prev => ({
            ...prev,
            paymentDelayExceptions: prev.paymentDelayExceptions.filter((_, i) => i !== index),
        }));
    };

    const updateException = (
        index: number,
        patch: Partial<DelayExceptionValue>,
    ): void => {
        setForm(prev => ({
            ...prev,
            paymentDelayExceptions: prev.paymentDelayExceptions.map((rule, i) => (
                i === index ? { ...rule, ...patch } : rule
            )),
        }));
    };

    const formatExceptions = (record: TransporterDto): string => {
        if (record.type !== 'Rail' || record.paymentDelayExceptions.length === 0) {
            return '—';
        }
        return record.paymentDelayExceptions
            .map(rule => `${rule.receiver.name} — ${rule.paymentDelayDays} дн`)
            .join(', ');
    };

    const drawerOpen = drawerMode !== 'closed';
    const isRailForm = drawerMode === 'create' ? form.type === 'Rail' : editing?.type === 'Rail';
    const isSaving = createMutation.isPending || updateMutation.isPending;
    const items = data?.items ?? [];

    const optionsForRule = (index: number): typeof receiverOptions => {
        const selectedElsewhere = new Set(
            form.paymentDelayExceptions
                .map((rule, i) => (i === index ? null : rule.receiverId))
                .filter((id): id is number => id !== null),
        );
        return receiverOptions.filter(option => !selectedElsewhere.has(option.value));
    };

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
                <h1 className={styles.title}>Перевозчики</h1>
                <Button variant="primary" className={styles.createButton} onClick={openCreate}>
                    <IconPlus aria-hidden />
                    <span className={styles.createLabel}>Новый перевозчик</span>
                </Button>
            </header>

            <Panel className={isLoading ? styles.loading : undefined}>
                <div className={[tableStyles.wrap, styles.tableWrap].join(' ')}>
                    <table className={tableStyles.tbl}>
                        <thead>
                            <tr>
                                <th>Название</th>
                                <th>Тип</th>
                                <th>Отсрочка по умолчанию</th>
                                <th>Исключения по получателям</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {items.map(record => (
                                <tr
                                    key={record.id}
                                    className={tableStyles.click}
                                    onClick={() => openEdit(record)}
                                >
                                    <td className={tableStyles.strong}>{record.name}</td>
                                    <td>{record.type === 'Rail' ? 'ЖД' : 'Авиа'}</td>
                                    <td className={styles.num}>
                                        {record.type === 'Rail'
                                            ? `${record.paymentDelayDays ?? 0} дн`
                                            : <span className={styles.dash}>—</span>}
                                    </td>
                                    <td className={styles.wrapCell}>
                                        {record.type === 'Rail'
                                            ? formatExceptions(record)
                                            : <span className={styles.dash}>—</span>}
                                    </td>
                                    <td className={styles.rowActions}>
                                        <Button
                                            size="sm"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                openEdit(record);
                                            }}
                                        >
                                            <IconEdit aria-hidden />
                                            Изменить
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
                                        {record.type === 'Rail' ? 'ЖД' : 'Авиа'}
                                    </span>
                                </div>
                                {record.type === 'Rail' && (
                                    <>
                                        <div className={styles.mcardLine}>
                                            Отсрочка
                                            {' '}
                                            {record.paymentDelayDays ?? 0}
                                            {' '}
                                            дн
                                        </div>
                                        <div className={styles.mcardLine}>
                                            Исключения:
                                            {' '}
                                            {formatExceptions(record)}
                                        </div>
                                    </>
                                )}
                                <div className={styles.mcardActions}>
                                    <Button size="sm" onClick={() => openEdit(record)}>
                                        <IconEdit aria-hidden />
                                        Изменить
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Panel>

            <Drawer
                open={drawerOpen}
                onClose={closeDrawer}
                title={drawerMode === 'create' ? 'Новый перевозчик' : 'Перевозчик'}
                footer={(
                    <div className={styles.drawerFoot}>
                        <Button onClick={closeDrawer}>Отмена</Button>
                        <Button variant="primary" disabled={isSaving} onClick={saveTransporter}>
                            {isSaving ? '…' : (drawerMode === 'create' ? 'Создать' : 'Сохранить')}
                        </Button>
                    </div>
                )}
            >
                <Field label="Название" required>
                    <Input
                        value={form.name}
                        placeholder="Название перевозчика"
                        onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                </Field>

                <Field
                    label="Тип"
                    aside={drawerMode === 'edit'
                        ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12 }}>
                                    <IconLock aria-hidden />
                                    после создания не меняется
                                </span>
                            )
                        : undefined}
                >
                    {drawerMode === 'edit'
                        ? (
                                <span>{editing?.type === 'Rail' ? 'ЖД' : 'Авиа'}</span>
                            )
                        : (
                                <Segmented<TransporterType>
                                    value={form.type}
                                    options={[
                                        { label: 'ЖД', value: 'Rail' },
                                        { label: 'Авиа', value: 'Avia' },
                                    ]}
                                    onChange={type => setForm(prev => ({ ...prev, type }))}
                                    aria-label="Тип перевозчика"
                                />
                            )}
                </Field>

                {isRailForm
                    ? (
                            <>
                                <Field
                                    label="Отсрочка по умолчанию"
                                    hint="Срок оплаты = дата акта + отсрочка. Действует для всех получателей, кроме исключений ниже."
                                >
                                    <Affix suffix="дн" suffixIcon className={styles.delayInput}>
                                        <Input
                                            className={styles.num}
                                            inputMode="numeric"
                                            value={String(form.paymentDelayDays)}
                                            onChange={e => setForm(prev => ({
                                                ...prev,
                                                paymentDelayDays: parseIntSafe(e.target.value),
                                            }))}
                                        />
                                    </Affix>
                                </Field>
                                <Field label="Исключения по получателям">
                                    <div className={styles.ruleStack}>
                                        {form.paymentDelayExceptions.map((rule, index) => (
                                            <div key={index} className={styles.rule}>
                                                <Select
                                                    options={optionsForRule(index)}
                                                    value={rule.receiverId}
                                                    onChange={receiverId => updateException(index, { receiverId })}
                                                />
                                                <Affix suffix="дн" suffixIcon>
                                                    <Input
                                                        className={styles.num}
                                                        inputMode="numeric"
                                                        value={String(rule.paymentDelayDays)}
                                                        onChange={e => updateException(index, {
                                                            paymentDelayDays: parseIntSafe(e.target.value),
                                                        })}
                                                    />
                                                </Affix>
                                                <Button
                                                    variant="dangerGhost"
                                                    size="icon"
                                                    aria-label="Удалить исключение"
                                                    onClick={() => removeException(index)}
                                                >
                                                    <IconTrash />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                    <Button size="sm" style={{ marginTop: 10 }} onClick={addException}>
                                        <IconPlus aria-hidden />
                                        Добавить исключение
                                    </Button>
                                </Field>
                            </>
                        )
                    : (
                            <p className={styles.mutedNote}>У авиаперевозчиков нет отсрочки и оплат.</p>
                        )}
            </Drawer>
        </div>
    );
};
