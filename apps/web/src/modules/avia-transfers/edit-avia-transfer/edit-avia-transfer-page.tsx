import type { FC } from 'react';
import type { AviaTransferFormValues } from '~api/avia-transfers';
import type { AviaTransferFormFileItem, AviaTransferFormHandle } from '~components/avia-transfer-form';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useMemo, useRef, useState } from 'react';
import { mapAviaTransferFormToPayload, useUpdateAviaTransfer } from '~api/avia-transfers';
import { useReceiversList } from '~api/receivers';
import { useTransportersList } from '~api/transporters';
import {
    AviaTransferForm,

} from '~components/avia-transfer-form';
import { UnsavedChangesBar } from '~components/unsaved-changes-bar';
import { IconBack, Panel, useToast } from '~ui';
import { formatId } from '~utils/lib/format-id';
import styles from './edit-avia-transfer-page.module.css';
import { useAviaTransfer } from './hooks/use-avia-transfer';

export const EditAviaTransferPage: FC = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const formRef = useRef<AviaTransferFormHandle>(null);
    const { id } = useParams({ from: '/avia-transfers/$id' });

    const {
        transfer,
        files: transferFiles,
        isLoading,
        isError,
    } = useAviaTransfer(id);
    const [error, setError] = useState<string | null>(null);
    const [isDirty, setIsDirty] = useState(false);
    const [newFiles, setNewFiles] = useState<AviaTransferFormFileItem[]>([]);
    const [removedFileIds, setRemovedFileIds] = useState<number[]>([]);
    const { data: transportersData } = useTransportersList({ type: 'Avia' });
    const { data: receiversData } = useReceiversList();

    const handleEditTransferError = (): void => {
        setError('Ошибка при редактировании отправки авиа');
    };

    const handleEditTransferSuccess = (): void => {
        setError(null);
        toast.show('Отправка авиа успешно отредактирована');
        setIsDirty(false);
        setNewFiles([]);
        setRemovedFileIds([]);
    };

    const { mutate, isPending } = useUpdateAviaTransfer(
        { id },
        {
            onError: handleEditTransferError,
            onSuccess: handleEditTransferSuccess,
        },
    );

    const existingFileList = useMemo(() => transferFiles
        .filter(file => !removedFileIds.includes(file.id))
        .map((file): AviaTransferFormFileItem => ({
            uid: `existing-${file.id}`,
            name: file.originalName,
            url: file.downloadUrl,
        })), [removedFileIds, transferFiles]);

    const fileList = useMemo(() => [...existingFileList, ...newFiles], [existingFileList, newFiles]);

    const onFileRemove = (file: AviaTransferFormFileItem): void => {
        if (file.uid.startsWith('existing-')) {
            const fileId = Number(file.uid.replace('existing-', ''));
            if (Number.isFinite(fileId) && fileId > 0) {
                setRemovedFileIds(prevIds => (prevIds.includes(fileId) ? prevIds : [...prevIds, fileId]));
            }
        }
    };

    const onFileListChange = (nextFileList: AviaTransferFormFileItem[]): void => {
        setNewFiles(nextFileList.filter(file => !file.uid.startsWith('existing-')));
        setIsDirty(true);
    };

    const onEditTransfer = (values: AviaTransferFormValues): void => {
        setError(null);
        const files = newFiles.flatMap(file => (file.file ? [file.file] : []));

        mutate({
            payload: mapAviaTransferFormToPayload(values),
            files,
            removedFileIds,
        });
    };

    const hasChanges = isDirty || newFiles.length > 0 || removedFileIds.length > 0;

    const resetForm = (): void => {
        if (!transfer) {
            return;
        }

        formRef.current?.reset(transfer);
        setIsDirty(false);
        setNewFiles([]);
        setRemovedFileIds([]);
        setError(null);
    };

    return (
        <div className={styles.page}>
            <button type="button" onClick={() => navigate({ to: '/avia-transfers' })} className={styles.crumb}>
                <IconBack aria-hidden />
                Отправки авиа
            </button>
            {isLoading && (
                <div className={styles.skeleton} aria-busy>
                    Загрузка…
                </div>
            )}
            {!isLoading && (isError || !transfer) && (
                <Panel className={styles.cardNotFound}>
                    <div className={styles.notFound}>
                        <b>Отправка не найдена</b>
                        <button type="button" className={styles.notFoundLink} onClick={() => navigate({ to: '/avia-transfers' })}>
                            К списку авиа
                        </button>
                    </div>
                </Panel>
            )}
            {!isLoading && transfer && (
                <>
                    <div className={styles.head}>
                        <h2 className={styles.headTitle}>
                            Отправка
                            {' '}
                            {formatId(transfer.id, 'А')}
                        </h2>
                    </div>
                    <AviaTransferForm
                        ref={formRef}
                        initialValues={transfer}
                        onFinish={onEditTransfer}
                        error={error}
                        onValuesChange={() => setIsDirty(true)}
                        fileList={fileList}
                        onFileListChange={onFileListChange}
                        onFileRemove={onFileRemove}
                        transporters={transportersData?.items ?? []}
                        receivers={receiversData?.items ?? []}
                    />
                    <UnsavedChangesBar
                        dirty={hasChanges}
                        saving={isPending}
                        onReset={resetForm}
                        onSave={() => formRef.current?.submit()}
                    />
                </>
            )}
        </div>
    );
};
