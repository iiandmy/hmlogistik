import type { FormEvent } from 'react';
import type { ReceiverDto } from '~api/receivers';
import type { TransporterDto } from '~api/transporters';
import type { TransferFormValues } from '~utils/types/types';
import dayjs from 'dayjs';
import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
} from 'react';
import {
    Affix,
    Button,
    DateField,
    Field,
    FieldGrid,
    fieldStyles,
    IconLock,
    IconX,
    Input,
    Panel,
    PanelSection,
    Select,
    useToast,
} from '~ui';
import inputStyles from '~ui/input.module.css';
import styles from './transfer-form.module.css';

dayjs.locale('ru');

export interface TransferFormFileItem {
    uid: string;
    name: string;
    url?: string;
    file?: File;
}

export interface TransferFormHandle {
    submit: () => void;
    reset: (values: TransferFormValues) => void;
}

interface Props {
    error: string | null;
    initialValues?: TransferFormValues;
    isReceiversEditable?: boolean;
    isPriceEditable?: boolean;
    onFinish: (values: TransferFormValues) => void;
    onValuesChange?: (changedValues: Partial<TransferFormValues>, allValues: TransferFormValues) => void;
    fileList: TransferFormFileItem[];
    onFileListChange: (fileList: TransferFormFileItem[]) => void;
    onFileRemove?: (file: TransferFormFileItem) => void;
    transporters: TransporterDto[];
    receivers: ReceiverDto[];
}

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
const MAX_FILES_PER_TRANSFER = 10;
const ACCEPTED_MIME_TYPES = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const ACCEPT_EXTENSIONS = '.pdf,.jpg,.jpeg,.png,.docx,.xlsx';
const containerNumberFormat = /^[A-Z]{4}\d{7}$/i;

const emptyValues = (): TransferFormValues => ({
    id: 0,
    createdAt: null,
    shippedAt: null,
    declarationDate: null,
    actDate: null,
    transporterId: null,
    receiverIds: [],
    container: '',
    price: '',
    cargo: '',
});

const fileExtension = (name: string): string => {
    const parts = name.split('.');
    return parts.length > 1 ? (parts.pop()?.toUpperCase() ?? 'FILE') : 'FILE';
};

export const TransferForm = forwardRef<TransferFormHandle, Props>(({
    initialValues,
    onFinish,
    error,
    isReceiversEditable = true,
    isPriceEditable = true,
    onValuesChange,
    fileList,
    onFileListChange,
    onFileRemove,
    transporters,
    receivers,
}, ref) => {
    const toast = useToast();
    const [values, setValues] = useState<TransferFormValues>(initialValues ?? emptyValues());
    const [containerTouched, setContainerTouched] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [dragOver, setDragOver] = useState(false);
    const valuesRef = useRef(values);
    valuesRef.current = values;

    useEffect(() => {
        if (initialValues) {
            setValues(initialValues);
        }
    }, [initialValues]);

    const patch = useCallback((partial: Partial<TransferFormValues>): void => {
        setValues((prev) => {
            const next = { ...prev, ...partial };
            onValuesChange?.(partial, next);
            return next;
        });
    }, [onValuesChange]);

    const locked = !isReceiversEditable || !isPriceEditable;
    const lockWhy = 'Есть выплаты';

    const transporterOptions = transporters.map(transporter => ({
        value: transporter.id,
        label: transporter.name,
        sub: `${transporter.paymentDelayDays ?? 0} дн${
            transporter.paymentDelayExceptions.length
                ? ` · ${transporter.paymentDelayExceptions.length} искл.`
                : ''
        }`,
    }));

    const receiverOptions = receivers.map(receiver => ({
        value: receiver.id,
        label: receiver.name,
    }));

    const selectedTransporter = transporters.find(t => t.id === values.transporterId);
    const delayRows = selectedTransporter && values.receiverIds.length > 0
        ? values.receiverIds.map((receiverId) => {
                const receiver = receivers.find(item => item.id === receiverId);
                const exception = selectedTransporter.paymentDelayExceptions.find(
                    rule => rule.receiver.id === receiverId,
                );
                return {
                    receiverId,
                    name: receiver?.name ?? String(receiverId),
                    days: exception?.paymentDelayDays ?? selectedTransporter.paymentDelayDays ?? 0,
                    isException: Boolean(exception),
                };
            })
        : null;

    const containerError = values.container.trim().length >= 11 && !containerNumberFormat.test(values.container.trim())
        ? 'Формат: 4 латинские буквы и 7 цифр'
        : null;

    const runValidate = (v: TransferFormValues): string | null => {
        if (v.transporterId == null) {
            return 'Выберите перевозчика';
        }
        if (!v.receiverIds.length) {
            return 'Выберите получателей';
        }
        if (!v.cargo.trim()) {
            return 'Введите название груза';
        }
        const containerErr = v.container.trim().length >= 11 && !containerNumberFormat.test(v.container.trim())
            ? 'Формат: 4 латинские буквы и 7 цифр'
            : null;
        if (containerErr) {
            return containerErr;
        }
        if (!String(v.price).trim()) {
            return 'Введите цену';
        }
        const priceNum = Number(v.price);
        if (!Number.isFinite(priceNum) || priceNum < 0) {
            return 'Введите корректную цену';
        }
        return null;
    };

    const handleSubmit = (event?: FormEvent): void => {
        event?.preventDefault();
        setContainerTouched(true);
        const current = valuesRef.current;
        const validationError = runValidate(current);
        if (validationError) {
            toast.show(validationError);
            return;
        }
        onFinish(current);
    };

    useImperativeHandle(ref, () => ({
        submit: (): void => handleSubmit(),
        reset: (next: TransferFormValues): void => {
            setValues(next);
            setContainerTouched(false);
        },
    }), [onFinish, toast]);

    const addFiles = (files: FileList | File[]): void => {
        const incoming = Array.from(files);
        if (!incoming.length) {
            return;
        }

        const next: TransferFormFileItem[] = [...fileList];
        for (const file of incoming) {
            if (next.length >= MAX_FILES_PER_TRANSFER) {
                toast.show(`Можно прикрепить не более ${MAX_FILES_PER_TRANSFER} файлов`);
                break;
            }
            if (!ACCEPTED_MIME_TYPES.has(file.type)) {
                toast.show('Разрешены только PDF, JPG, PNG, DOCX и XLSX');
                continue;
            }
            if (file.size > MAX_FILE_SIZE_BYTES) {
                toast.show('Максимальный размер файла — 20 МБ');
                continue;
            }
            next.push({
                uid: `new-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                name: file.name,
                file,
            });
        }
        onFileListChange(next.slice(0, MAX_FILES_PER_TRANSFER));
    };

    const removeFile = (item: TransferFormFileItem): void => {
        if (item.uid.startsWith('existing-')) {
            onFileRemove?.(item);
        }
        onFileListChange(fileList.filter(file => file.uid !== item.uid));
    };

    const delayHint = delayRows
        ? (
                <>
                    Отсрочка:
                    {' '}
                    {delayRows.map((row, index) => (
                        <span key={row.receiverId}>
                            {index > 0 ? ', ' : ''}
                            {row.name}
                            {' '}
                            —
                            {' '}
                            <span className={fieldStyles.hintStrong}>
                                {row.days}
                                {' '}
                                дн
                            </span>
                            {row.isException && (
                                <>
                                    {' '}
                                    <span className={fieldStyles.hintException}>(исключение)</span>
                                </>
                            )}
                        </span>
                    ))}
                </>
            )
        : 'Отсрочка оплаты появится после выбора перевозчика и получателей';

    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {error && <div className={styles.formError} role="alert">{error}</div>}

            <div className={styles.grid}>
                <Panel>
                    <PanelSection title="Стороны">
                        <FieldGrid>
                            <Field label="Перевозчик" required>
                                <Select
                                    options={transporterOptions}
                                    value={values.transporterId}
                                    placeholder="Выберите перевозчика"
                                    onChange={(value) => {
                                        if (value != null) {
                                            patch({ transporterId: value });
                                        }
                                    }}
                                />
                            </Field>
                            <Field label="Получатели" required>
                                <Select
                                    mode="multiple"
                                    options={receiverOptions}
                                    value={values.receiverIds}
                                    disabled={!isReceiversEditable}
                                    placeholder="Выберите получателей"
                                    title={!isReceiversEditable ? `${lockWhy} — состав получателей не меняется` : undefined}
                                    onChange={next => patch({ receiverIds: next as number[] })}
                                />
                            </Field>
                            <div className={[fieldStyles.full, fieldStyles.hint, styles.delayField].join(' ')}>
                                {delayHint}
                                {locked && (
                                    <span className={styles.lockHint}>
                                        {' · '}
                                        <IconLock width={12} height={12} />
                                        {lockWhy}
                                        {' '}
                                        — получатели и цена зафиксированы
                                    </span>
                                )}
                            </div>
                        </FieldGrid>
                    </PanelSection>

                    <PanelSection title="Груз и цена">
                        <FieldGrid>
                            <Field label="Груз" required full>
                                <Input
                                    value={values.cargo}
                                    placeholder="Например, шестерни, тросы, камеры"
                                    onChange={event => patch({ cargo: event.target.value })}
                                />
                            </Field>
                            <Field
                                label="Контейнер"
                                hint={containerTouched && containerError ? containerError : undefined}
                            >
                                <Input
                                    value={values.container}
                                    placeholder="AAAA0000000"
                                    maxLength={11}
                                    invalid={Boolean(containerTouched && containerError)}
                                    onChange={(event) => {
                                        setContainerTouched(true);
                                        patch({ container: event.target.value });
                                    }}
                                    onBlur={() => setContainerTouched(true)}
                                />
                            </Field>
                            <Field label="Цена, $" required>
                                {isPriceEditable
                                    ? (
                                            <Input
                                                className={styles.money}
                                                inputMode="decimal"
                                                value={values.price}
                                                placeholder="0"
                                                onChange={event => patch({ price: event.target.value })}
                                            />
                                        )
                                    : (
                                            <Affix
                                                suffix={<IconLock width={12} height={12} />}
                                                suffixIcon
                                            >
                                                <Input
                                                    className={[styles.money, inputStyles.withSuf].join(' ')}
                                                    inputMode="decimal"
                                                    disabled
                                                    title={`${lockWhy} — цену менять нельзя`}
                                                    value={values.price}
                                                    placeholder="0"
                                                    onChange={event => patch({ price: event.target.value })}
                                                />
                                            </Affix>
                                        )}
                            </Field>
                        </FieldGrid>
                    </PanelSection>

                    <PanelSection title="Даты">
                        <FieldGrid>
                            <Field label="Выход">
                                <DateField
                                    value={values.createdAt}
                                    onChange={date => patch({ createdAt: date })}
                                />
                            </Field>
                            <Field label="Доставлено">
                                <DateField
                                    value={values.shippedAt}
                                    onChange={date => patch({ shippedAt: date })}
                                />
                            </Field>
                            <Field label="Декларация">
                                <DateField
                                    value={values.declarationDate}
                                    onChange={date => patch({ declarationDate: date })}
                                />
                            </Field>
                            <Field label="Акт" hint="С даты акта начинается отсрочка оплаты">
                                <DateField
                                    value={values.actDate}
                                    onChange={date => patch({ actDate: date })}
                                />
                            </Field>
                        </FieldGrid>
                    </PanelSection>
                </Panel>

                <Panel className={styles.filesPanel}>
                    <PanelSection title={`Файлы · ${fileList.length} из ${MAX_FILES_PER_TRANSFER}`}>
                        <input
                            ref={fileInputRef}
                            type="file"
                            className={styles.fileInput}
                            accept={ACCEPT_EXTENSIONS}
                            multiple
                            onChange={(event) => {
                                if (event.target.files) {
                                    addFiles(event.target.files);
                                }
                                event.target.value = '';
                            }}
                        />
                        <div
                            className={[styles.drop, dragOver ? styles.dropOver : null].filter(Boolean).join(' ')}
                            role="button"
                            tabIndex={0}
                            onClick={() => fileInputRef.current?.click()}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    fileInputRef.current?.click();
                                }
                            }}
                            onDragOver={(event) => {
                                event.preventDefault();
                                setDragOver(true);
                            }}
                            onDragLeave={() => setDragOver(false)}
                            onDrop={(event) => {
                                event.preventDefault();
                                setDragOver(false);
                                if (event.dataTransfer.files.length) {
                                    addFiles(event.dataTransfer.files);
                                }
                            }}
                        >
                            <div className={styles.dropText}>
                                Перетащите файлы или
                                {' '}
                                <b>выберите</b>
                            </div>
                            <div className={styles.dropHint}>PDF, JPG, PNG, DOCX, XLSX · до 20 МБ</div>
                        </div>
                        {fileList.length > 0 && (
                            <ul className={styles.files}>
                                {fileList.map(item => (
                                    <li key={item.uid}>
                                        <span className={styles.ext}>{fileExtension(item.name)}</span>
                                        {item.url
                                            ? (
                                                    <a className={styles.name} href={item.url} download>
                                                        {item.name}
                                                    </a>
                                                )
                                            : (
                                                    <span className={styles.name}>{item.name}</span>
                                                )}
                                        <Button
                                            type="button"
                                            variant="dangerGhost"
                                            size="icon"
                                            className={styles.fileRemove}
                                            aria-label="Убрать файл"
                                            onClick={() => removeFile(item)}
                                        >
                                            <IconX width={14} height={14} />
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </PanelSection>
                </Panel>
            </div>
        </form>
    );
});
TransferForm.displayName = 'TransferForm';
