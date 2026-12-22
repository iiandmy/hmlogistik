import type { FC } from 'react';
import type { UpdateTransferPayload } from '~api/transfers';
import type { TransferFormFileItem, TransferFormHandle } from '~components/transfer-form';
import type { TransferFormValues } from '~utils/types/types';
import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useMemo, useRef, useState } from 'react';
import { useReceiversList } from '~api/receivers';
import { useTransferPaymentDetails } from '~api/transfer-payment-details';
import { useUpdateTransfer } from '~api/transfers';
import { useTransportersList } from '~api/transporters';
import {
    TransferForm,

} from '~components/transfer-form';
import { UnsavedChangesBar } from '~components/unsaved-changes-bar';
import { useTransfer } from '~modules/transfers/edit-transfer/hooks/use-transfer';
import { IconBack, Panel, Segmented, useToast } from '~ui';
import { formatId } from '~utils/lib/format-id';
import styles from './edit-transfer-page.module.css';
import { TransferPaymentTab } from './payment/transfer-payment-tab';

const resolveBackLabel = (back?: string): string => {
    if (back?.startsWith('/transfer-payments')) {
        return 'Оплаты ЖД';
    }

    return 'ЖД-отправки';
};

export const EditTransferPage: FC = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const formRef = useRef<TransferFormHandle>(null);
    const { id } = useParams({ from: '/transfers/$id' });
    const search = useSearch({ from: '/transfers/$id' });
    const activeTab = search.tab === 'payment' ? 'payment' : 'shipment';
    const backHref = search.back;

    const {
        transfer,
        transferMeta,
        files: transferFiles,
        isLoading,
        isError,
    } = useTransfer(id);
    const {
        data: paymentDetails,
        isLoading: isPaymentDetailsLoading,
        isError: isPaymentDetailsError,
    } = useTransferPaymentDetails({ transferId: id }, { enabled: !!transferMeta });
    const [detailsDiff, setDetailsDiff] = useState<Partial<TransferFormValues>>({});
    const [detailsError, setDetailsError] = useState<string | null>(null);
    const [newFiles, setNewFiles] = useState<TransferFormFileItem[]>([]);
    const [removedFileIds, setRemovedFileIds] = useState<number[]>([]);
    const { data: transportersData } = useTransportersList({ type: 'Rail' });
    const { data: receiversData } = useReceiversList();

    const handleEditTransferError = (): void => {
        setDetailsError('Ошибка при сохранении');
    };

    const handleEditTransferSuccess = (): void => {
        setDetailsError(null);
        toast.show('Данные об отправке успешно обновлены');
        setDetailsDiff({});
        setNewFiles([]);
        setRemovedFileIds([]);
    };

    const { mutate: updateTransfer, isPending: isTransferPending } = useUpdateTransfer(
        { id },
        {
            onError: handleEditTransferError,
            onSuccess: handleEditTransferSuccess,
        },
    );

    const existingFileList = useMemo(() => transferFiles
        .filter(file => !removedFileIds.includes(file.id))
        .map((file): TransferFormFileItem => ({
            uid: `existing-${file.id}`,
            name: file.originalName,
            url: file.downloadUrl,
        })), [removedFileIds, transferFiles]);

    const fileList = useMemo(() => [...existingFileList, ...newFiles], [existingFileList, newFiles]);

    const goBack = (): void => {
        if (backHref?.startsWith('/transfer-payments')) {
            const queryString = backHref.includes('?') ? backHref.slice(backHref.indexOf('?') + 1) : '';
            const params = new URLSearchParams(queryString);
            const status = params.get('status');
            const receiverId = params.get('receiverId');
            void navigate({
                to: '/transfer-payments',
                search: {
                    status: status === 'paid' || status === 'unpaid' || status === 'overdue' || status === 'all'
                        ? status
                        : undefined,
                    receiverId: receiverId ? Number(receiverId) : undefined,
                    q: params.get('q') ?? undefined,
                    page: params.get('page') ? Number(params.get('page')) : undefined,
                },
            });
            return;
        }

        void navigate({ to: '/transfers' });
    };

    const onEditTransfer = (): void => {
        setDetailsError(null);

        const files = newFiles.flatMap(file => (file.file ? [file.file] : []));

        const createdAt = detailsDiff.createdAt ? detailsDiff.createdAt.toISOString() : detailsDiff.createdAt;
        const shippedAt = detailsDiff.shippedAt ? detailsDiff.shippedAt.toISOString() : detailsDiff.shippedAt;
        const declarationDate = detailsDiff.declarationDate
            ? detailsDiff.declarationDate.toISOString()
            : detailsDiff.declarationDate;
        const actDate = detailsDiff.actDate ? detailsDiff.actDate.toISOString() : detailsDiff.actDate;

        const payload: UpdateTransferPayload = {
            container: detailsDiff.container === undefined ? undefined : (detailsDiff.container.trim() ? detailsDiff.container : null),
            price: detailsDiff.price ? Number(detailsDiff.price) : undefined,
            createdAt,
            shippedAt,
            declarationDate,
            actDate,
            cargo: detailsDiff.cargo === undefined ? undefined : detailsDiff.cargo.trim(),
            transporterId: detailsDiff.transporterId === undefined || detailsDiff.transporterId === null
                ? undefined
                : Number(detailsDiff.transporterId),
            receiverIds: detailsDiff.receiverIds,
        };

        updateTransfer({
            payload,
            files,
            removedFileIds,
        });
    };

    const onFileRemove = (file: TransferFormFileItem): void => {
        if (file.uid.startsWith('existing-')) {
            const fileId = Number(file.uid.replace('existing-', ''));
            if (Number.isFinite(fileId) && fileId > 0) {
                setRemovedFileIds(prevIds => (prevIds.includes(fileId) ? prevIds : [...prevIds, fileId]));
            }
        }
    };

    const onFileListChange = (nextFileList: TransferFormFileItem[]): void => {
        setNewFiles(nextFileList.filter(file => !file.uid.startsWith('existing-')));
    };

    const onValuesChange = (changedValues: Partial<TransferFormValues>): void => {
        setDetailsDiff(prevDiff => ({ ...prevDiff, ...changedValues }));
    };

    const resetTransferForm = (): void => {
        if (!transfer) {
            return;
        }

        formRef.current?.reset(transfer);
        setDetailsDiff({});
        setNewFiles([]);
        setRemovedFileIds([]);
        setDetailsError(null);
    };

    const hasTransferDiff = Object.keys(detailsDiff).length !== 0 || newFiles.length > 0 || removedFileIds.length > 0;
    const isOverdue = transferMeta?.paymentSummary.status === 'overdue';

    return (
        <div className={styles.page}>
            <button type="button" onClick={goBack} className={styles.crumb}>
                <IconBack aria-hidden />
                {resolveBackLabel(backHref)}
            </button>
            {isLoading && (
                <div className={styles.skeleton} aria-busy>
                    Загрузка…
                </div>
            )}
            {!isLoading && (isError || !transfer || !transferMeta) && (
                <Panel className={styles.cardNotFound}>
                    <div className={styles.notFound}>
                        <b>Отправка не найдена</b>
                        <button type="button" className={styles.notFoundLink} onClick={() => navigate({ to: '/transfers' })}>
                            К списку ЖД
                        </button>
                    </div>
                </Panel>
            )}
            {!isLoading && transfer && transferMeta && (
                <>
                    <div className={styles.head}>
                        <h2 className={styles.headTitle}>{formatId(transferMeta.id)}</h2>
                        <Segmented
                            className={styles.headSeg}
                            value={activeTab}
                            onChange={(value) => {
                                void navigate({
                                    to: '/transfers/$id',
                                    params: { id },
                                    search: prev => ({
                                        ...prev,
                                        tab: value,
                                    }),
                                    replace: true,
                                });
                            }}
                            options={[
                                { value: 'shipment', label: 'Отправка' },
                                {
                                    value: 'payment',
                                    label: 'Оплата',
                                    dot: isOverdue,
                                },
                            ]}
                        />
                    </div>

                    {activeTab === 'shipment' && (
                        <>
                            <TransferForm
                                ref={formRef}
                                initialValues={transfer}
                                onFinish={() => onEditTransfer()}
                                error={detailsError}
                                isReceiversEditable={transferMeta.isReceiversEditable}
                                isPriceEditable={transferMeta.isPriceEditable}
                                onValuesChange={onValuesChange}
                                fileList={fileList}
                                onFileListChange={onFileListChange}
                                onFileRemove={onFileRemove}
                                transporters={transportersData?.items ?? []}
                                receivers={receiversData?.items ?? []}
                            />
                            <UnsavedChangesBar
                                dirty={hasTransferDiff}
                                saving={isTransferPending}
                                onReset={resetTransferForm}
                                onSave={() => formRef.current?.submit()}
                            />
                        </>
                    )}

                    {activeTab === 'payment' && (
                        isPaymentDetailsLoading || !paymentDetails
                            ? (
                                    <div className={styles.skeleton} aria-busy>
                                        Загрузка…
                                    </div>
                                )
                            : isPaymentDetailsError
                                ? (
                                        <Panel>
                                            <div className={styles.notFound}>
                                                <b>Не удалось загрузить данные об оплате</b>
                                            </div>
                                        </Panel>
                                    )
                                : (
                                        <TransferPaymentTab
                                            transferId={id}
                                            paymentDetails={paymentDetails}
                                        />
                                    )
                    )}
                </>
            )}
        </div>
    );
};
