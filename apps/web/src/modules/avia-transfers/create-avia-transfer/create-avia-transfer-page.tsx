import type { FC } from 'react';
import type { AviaTransferFormValues } from '~api/avia-transfers';
import type { AviaTransferFormFileItem, AviaTransferFormHandle } from '~components/avia-transfer-form';
import { useNavigate } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { mapAviaTransferFormToPayload, useCreateAviaTransfer } from '~api/avia-transfers';
import { useReceiversList } from '~api/receivers';
import { useTransportersList } from '~api/transporters';
import {
    AviaTransferForm,

} from '~components/avia-transfer-form';
import { UnsavedChangesBar } from '~components/unsaved-changes-bar';
import { IconBack, useToast } from '~ui';
import styles from './create-avia-transfer-page.module.css';

export const CreateAviaTransferPage: FC = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const formRef = useRef<AviaTransferFormHandle>(null);

    const [error, setError] = useState<string | null>(null);
    const [fileList, setFileList] = useState<AviaTransferFormFileItem[]>([]);
    const { data: transportersData } = useTransportersList({ type: 'Avia' });
    const { data: receiversData } = useReceiversList();

    const handleCreateTransferError = (): void => {
        setError('Ошибка при создании отправки авиа');
    };

    const handleCreateTransferSuccess = (): void => {
        setError(null);
        toast.show('Отправка авиа успешно создана');
        void navigate({ to: '/avia-transfers' });
    };

    const { mutate, isPending } = useCreateAviaTransfer({
        onError: handleCreateTransferError,
        onSuccess: handleCreateTransferSuccess,
    });

    const onCreateTransfer = (transfer: AviaTransferFormValues): void => {
        setError(null);
        const files = fileList.flatMap(file => (file.file ? [file.file] : []));

        mutate({
            payload: mapAviaTransferFormToPayload(transfer),
            files,
        });
    };

    return (
        <div>
            <button
                type="button"
                className={styles.crumb}
                onClick={() => navigate({ to: '/avia-transfers' })}
            >
                <IconBack aria-hidden />
                Отправки авиа
            </button>
            <div className={styles.head}>
                <h2 className={styles.headTitle}>Новая авиа-отправка</h2>
            </div>
            <AviaTransferForm
                ref={formRef}
                onFinish={onCreateTransfer}
                error={error}
                fileList={fileList}
                onFileListChange={setFileList}
                transporters={transportersData?.items ?? []}
                receivers={receiversData?.items ?? []}
            />
            <UnsavedChangesBar
                dirty
                saving={isPending}
                message="Новая отправка"
                resetLabel="Отмена"
                saveLabel="Создать"
                onReset={() => navigate({ to: '/avia-transfers' })}
                onSave={() => formRef.current?.submit()}
            />
        </div>
    );
};
