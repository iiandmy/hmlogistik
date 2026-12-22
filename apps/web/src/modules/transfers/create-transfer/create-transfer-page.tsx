import type { FC } from 'react';
import type { TransferFormFileItem, TransferFormHandle } from '~components/transfer-form';
import type { TransferFormValues } from '~utils/types/types';
import { useNavigate } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { useReceiversList } from '~api/receivers';
import { useCreateTransfer } from '~api/transfers';
import { useTransportersList } from '~api/transporters';
import {
    TransferForm,

} from '~components/transfer-form';
import { UnsavedChangesBar } from '~components/unsaved-changes-bar';
import { IconBack, useToast } from '~ui';
import styles from './create-transfer-page.module.css';

export const CreateTransferPage: FC = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const formRef = useRef<TransferFormHandle>(null);

    const [error, setError] = useState<string | null>(null);
    const [fileList, setFileList] = useState<TransferFormFileItem[]>([]);
    const { data: transportersData } = useTransportersList({ type: 'Rail' });
    const { data: receiversData } = useReceiversList();

    const handleCreateTransferError = (): void => {
        setError('Ошибка при создании отправки');
    };

    const handleCreateTransferSuccess = (result: { id: number }): void => {
        setError(null);
        toast.show('Отправка успешно создана');
        void navigate({
            to: '/transfers',
            state: { highlightId: result.id },
        });
    };

    const { mutate, isPending } = useCreateTransfer({
        onError: handleCreateTransferError,
        onSuccess: handleCreateTransferSuccess,
    });

    const onCreateTransfer = (transfer: TransferFormValues): void => {
        setError(null);
        const files = fileList.flatMap(file => (file.file ? [file.file] : []));

        mutate({
            payload: {
                container: transfer.container ? transfer.container.trim() : null,
                price: Number(transfer.price),
                createdAt: transfer.createdAt?.toISOString(),
                shippedAt: transfer.shippedAt?.toISOString(),
                declarationDate: transfer.declarationDate?.toISOString(),
                actDate: transfer.actDate?.toISOString(),
                cargo: transfer.cargo.trim(),
                transporterId: Number(transfer.transporterId),
                receiverIds: transfer.receiverIds,
            },
            files,
        });
    };

    return (
        <div>
            <button
                type="button"
                className={styles.crumb}
                onClick={() => navigate({ to: '/transfers' })}
            >
                <IconBack aria-hidden />
                ЖД-отправки
            </button>
            <div className={styles.head}>
                <h2 className={styles.headTitle}>Новая ЖД-отправка</h2>
            </div>
            <TransferForm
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
                onReset={() => navigate({ to: '/transfers' })}
                onSave={() => formRef.current?.submit()}
            />
        </div>
    );
};
