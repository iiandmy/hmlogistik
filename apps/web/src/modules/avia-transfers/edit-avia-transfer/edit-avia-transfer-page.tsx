import type { UploadFile } from 'antd';
import type { FC } from 'react';
import type { AviaTransferFormValues } from '~api/avia-transfers';
import { LeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from '@tanstack/react-router';
import { App, Button, Card, Empty, Flex, Form, Skeleton, Tooltip, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { mapAviaTransferFormToPayload, useUpdateAviaTransfer } from '~api/avia-transfers';
import { useReceiversList } from '~api/receivers';
import { useTransportersList } from '~api/transporters';
import { AviaTransferForm } from '~components/avia-transfer-form';
import { formatId } from '~utils/lib/format-id';
import styles from './edit-avia-transfer-page.module.css';
import { useAviaTransfer } from './hooks/use-avia-transfer';

export const EditAviaTransferPage: FC = () => {
    const navigate = useNavigate();
    const { message } = App.useApp();
    const { id } = useParams({ from: '/avia-transfers/$id' });

    const {
        transfer,
        files: transferFiles,
        isLoading,
        isError,
    } = useAviaTransfer(id);
    const [error, setError] = useState<string | null>(null);
    const [isDirty, setIsDirty] = useState(false);
    const [newFiles, setNewFiles] = useState<UploadFile[]>([]);
    const [removedFileIds, setRemovedFileIds] = useState<number[]>([]);
    const { data: transportersData } = useTransportersList({ type: 'Avia' });
    const { data: receiversData } = useReceiversList();

    const [transferForm] = Form.useForm<AviaTransferFormValues>();

    const handleEditTransferError = (): void => {
        setError('Ошибка при редактировании отправки авиа');
    };

    const handleEditTransferSuccess = (): void => {
        setError(null);
        message.success('Отправка авиа успешно отредактирована');
        navigate({ to: '/avia-transfers' });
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
        .map((file): UploadFile => ({
            uid: `existing-${file.id}`,
            name: file.originalName,
            status: 'done',
            url: file.downloadUrl,
            type: file.mimeType,
            size: file.sizeBytes,
        })), [removedFileIds, transferFiles]);

    const fileList = useMemo(() => [...existingFileList, ...newFiles], [existingFileList, newFiles]);

    const onFileRemove = (file: UploadFile): void => {
        if (file.uid.startsWith('existing-')) {
            const fileId = Number(file.uid.replace('existing-', ''));
            if (Number.isFinite(fileId) && fileId > 0) {
                setRemovedFileIds(prevIds => (prevIds.includes(fileId) ? prevIds : [...prevIds, fileId]));
            }
        }
    };

    const onFileListChange = (nextFileList: UploadFile[]): void => {
        setNewFiles(nextFileList.filter(file => !file.uid.startsWith('existing-')));
    };

    const onEditTransfer = (values: AviaTransferFormValues): void => {
        setError(null);
        const files = newFiles.flatMap(file => (file.originFileObj ? [file.originFileObj as File] : []));

        mutate({
            payload: mapAviaTransferFormToPayload(values),
            files,
            removedFileIds,
        });
    };

    const hasErrors = Object.values(transferForm.getFieldsError()).some(field => field.errors.length > 0);
    const hasChanges = isDirty || newFiles.length > 0 || removedFileIds.length > 0;

    return (
        <Flex vertical>
            <Flex align="center" className={styles.navigation_margin}>
                <Button type="default" onClick={() => navigate({ to: '/avia-transfers' })}>
                    <LeftOutlined />
                    <Typography.Text>Назад</Typography.Text>
                </Button>
            </Flex>
            {isLoading && (
                <Skeleton
                    active
                    paragraph={{ rows: 6 }}
                />
            )}
            {!isLoading && (isError || !transfer) && (
                <Card className={styles.card_not_found}>
                    <Empty
                        description="Не найдено"
                    />
                </Card>
            )}
            {!isLoading && transfer && (
                <>
                    <Typography.Title>
                        Отправка
                        {' '}
                        {formatId(transfer.id, 'А')}
                    </Typography.Title>
                    <AviaTransferForm
                        form={transferForm}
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
                    <Flex gap={8}>
                        <Tooltip
                            title={hasErrors ? 'Исправьте ошибки в форме' : 'Внесите изменение, чтобы сохранить'}
                            trigger={hasChanges && !hasErrors ? [] : ['hover']}
                        >
                            <Button
                                disabled={!hasChanges || hasErrors}
                                loading={isPending}
                                type="primary"
                                onClick={() => transferForm.submit()}
                            >
                                Сохранить
                            </Button>
                        </Tooltip>
                        <Button type="default" onClick={() => navigate({ to: '/avia-transfers' })}>Отменить</Button>
                    </Flex>
                </>
            )}
        </Flex>
    );
};
