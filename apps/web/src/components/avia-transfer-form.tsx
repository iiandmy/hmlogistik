import type { FormEvent } from 'react';
import type { AviaTransferFormValues } from '~api/avia-transfers';
import type { ReceiverDto } from '~api/receivers';
import type { TransporterDto } from '~api/transporters';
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
    Button,
    DateField,
    Field,
    FieldGrid,
    IconX,
    Input,
    Panel,
    PanelSection,
    Select,
    useToast,
} from '~ui';
import styles from './avia-transfer-form.module.css';

dayjs.locale('ru');

export interface AviaTransferFormFileItem {
    uid: string;
    name: string;
    url?: string;
    file?: File;
}

export interface AviaTransferFormHandle {
    submit: () => void;
    reset: (values: AviaTransferFormValues) => void;
}

interface Props {
    error: string | null;
    initialValues?: AviaTransferFormValues;
    onFinish: (values: AviaTransferFormValues) => void;
    onValuesChange?: (changedValues: Partial<AviaTransferFormValues>, allValues: AviaTransferFormValues) => void;
    fileList: AviaTransferFormFileItem[];
    onFileListChange: (fileList: AviaTransferFormFileItem[]) => void;
    onFileRemove?: (file: AviaTransferFormFileItem) => void;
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
const invoiceNumberPattern = /^\d{3}-\d{8}$/;

const emptyValues = (): AviaTransferFormValues => ({
    id: 0,
    departedAt: null,
    invoiceNumber: '',
    cargoData: {
        cargoSpaces: null,
        volume: null,
        weight: null,
    },
    usdRate: null,
    cnyRate: null,
    transporterId: null,
    receiverIds: [],
});

const fileExtension = (name: string): string => {
    const parts = name.split('.');
    return parts.length > 1 ? (parts.pop()?.toUpperCase() ?? 'FILE') : 'FILE';
};

const parseOptionalNumber = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) {
        return null;
    }
    const value = Number(trimmed.replace(',', '.'));
    return Number.isFinite(value) ? value : null;
};

const numberToInput = (value: number | null): string => (value == null ? '' : String(value));

export const AviaTransferForm = forwardRef<AviaTransferFormHandle, Props>(({
    initialValues,
    onFinish,
    error,
    onValuesChange,
    fileList,
    onFileListChange,
    onFileRemove,
    transporters,
    receivers,
}, ref) => {
    const toast = useToast();
    const [values, setValues] = useState<AviaTransferFormValues>(initialValues ?? emptyValues());
    const [invoiceTouched, setInvoiceTouched] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [dragOver, setDragOver] = useState(false);
    const valuesRef = useRef(values);
    valuesRef.current = values;

    useEffect(() => {
        if (initialValues) {
            setValues(initialValues);
        }
    }, [initialValues]);

    const patch = useCallback((partial: Partial<AviaTransferFormValues>): void => {
        setValues((prev) => {
            const next = { ...prev, ...partial };
            onValuesChange?.(partial, next);
            return next;
        });
    }, [onValuesChange]);

    const patchCargo = useCallback((partial: Partial<AviaTransferFormValues['cargoData']>): void => {
        setValues((prev) => {
            const next = {
                ...prev,
                cargoData: { ...prev.cargoData, ...partial },
            };
            onValuesChange?.({ cargoData: next.cargoData }, next);
            return next;
        });
    }, [onValuesChange]);

    const transporterOptions = transporters.map(transporter => ({
        value: transporter.id,
        label: transporter.name,
    }));

    const receiverOptions = receivers.map(receiver => ({
        value: receiver.id,
        label: receiver.name,
    }));

    const invoiceError = values.invoiceNumber.trim() && !invoiceNumberPattern.test(values.invoiceNumber.trim())
        ? 'Формат: 000-00000000'
        : null;

    const runValidate = (v: AviaTransferFormValues): string | null => {
        if (v.transporterId == null) {
            return 'Выберите перевозчика';
        }
        if (!v.receiverIds.length) {
            return 'Выберите получателей';
        }
        if (v.cargoData.cargoSpaces == null || v.cargoData.cargoSpaces < 0) {
            return 'Введите кол-во мест';
        }
        if (v.cargoData.volume == null || v.cargoData.volume < 0) {
            return 'Введите объем';
        }
        if (v.cargoData.weight == null || v.cargoData.weight < 0) {
            return 'Введите вес';
        }
        if (!v.invoiceNumber.trim()) {
            return 'Введите номер накладной';
        }
        if (!invoiceNumberPattern.test(v.invoiceNumber.trim())) {
            return 'Проверьте номер накладной';
        }
        return null;
    };

    const handleSubmit = (event?: FormEvent): void => {
        event?.preventDefault();
        setInvoiceTouched(true);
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
        reset: (next: AviaTransferFormValues): void => {
            setValues(next);
            setInvoiceTouched(false);
        },
    }), [onFinish, toast]);

    const addFiles = (files: FileList | File[]): void => {
        const incoming = Array.from(files);
        if (!incoming.length) {
            return;
        }

        const next: AviaTransferFormFileItem[] = [...fileList];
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

    const removeFile = (item: AviaTransferFormFileItem): void => {
        if (item.uid.startsWith('existing-')) {
            onFileRemove?.(item);
        }
        onFileListChange(fileList.filter(file => file.uid !== item.uid));
    };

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
                            <Field label="Получатель" required>
                                <Select
                                    mode="multiple"
                                    options={receiverOptions}
                                    value={values.receiverIds}
                                    placeholder="Выберите получателей"
                                    onChange={next => patch({ receiverIds: next as number[] })}
                                />
                            </Field>
                        </FieldGrid>
                    </PanelSection>

                    <PanelSection title="Груз">
                        <FieldGrid>
                            <Field label="Грузовых мест" required>
                                <Input
                                    className={styles.numInput}
                                    inputMode="numeric"
                                    placeholder="0"
                                    value={numberToInput(values.cargoData.cargoSpaces)}
                                    onChange={event => patchCargo({
                                        cargoSpaces: parseOptionalNumber(event.target.value),
                                    })}
                                />
                            </Field>
                            <Field label="Объем, м³" required>
                                <Input
                                    className={styles.numInput}
                                    inputMode="decimal"
                                    placeholder="0"
                                    value={numberToInput(values.cargoData.volume)}
                                    onChange={event => patchCargo({
                                        volume: parseOptionalNumber(event.target.value),
                                    })}
                                />
                            </Field>
                            <Field label="Вес, кг" required>
                                <Input
                                    className={styles.numInput}
                                    inputMode="decimal"
                                    placeholder="0"
                                    value={numberToInput(values.cargoData.weight)}
                                    onChange={event => patchCargo({
                                        weight: parseOptionalNumber(event.target.value),
                                    })}
                                />
                            </Field>
                        </FieldGrid>
                    </PanelSection>

                    <PanelSection title="Накладная и ставки">
                        <FieldGrid>
                            <Field
                                label="Номер накладной"
                                required
                                hint={invoiceTouched && invoiceError ? invoiceError : undefined}
                            >
                                <Input
                                    value={values.invoiceNumber}
                                    placeholder="000-00000000"
                                    invalid={Boolean(invoiceTouched && invoiceError)}
                                    onChange={(event) => {
                                        setInvoiceTouched(true);
                                        patch({ invoiceNumber: event.target.value });
                                    }}
                                    onBlur={() => setInvoiceTouched(true)}
                                />
                            </Field>
                            <Field label="Ставка, $">
                                <Input
                                    className={styles.numInput}
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    value={numberToInput(values.usdRate)}
                                    onChange={event => patch({ usdRate: parseOptionalNumber(event.target.value) })}
                                />
                            </Field>
                            <Field label="Ставка, ¥">
                                <Input
                                    className={styles.numInput}
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    value={numberToInput(values.cnyRate)}
                                    onChange={event => patch({ cnyRate: parseOptionalNumber(event.target.value) })}
                                />
                            </Field>
                        </FieldGrid>
                    </PanelSection>

                    <PanelSection title="Даты">
                        <FieldGrid>
                            <Field label="Вылет">
                                <DateField
                                    value={values.departedAt}
                                    onChange={date => patch({ departedAt: date })}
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
AviaTransferForm.displayName = 'AviaTransferForm';
