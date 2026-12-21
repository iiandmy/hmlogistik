import type { FormInstance, FormProps, UploadFile } from 'antd';
import type { FC } from 'react';
import type { AviaTransferFormValues } from '~api/avia-transfers';
import type { ReceiverDto } from '~api/receivers';
import type { TransporterDto } from '~api/transporters';
import { UploadOutlined } from '@ant-design/icons';
import { Alert, App, Button, Col, DatePicker, Divider, Flex, Form, Input, InputNumber, Row, Select, Upload } from 'antd';
import dayjs from 'dayjs';
import styles from './form-shared.module.css';

dayjs.locale('ru');

const invoiceNumberPattern = /^\d{3}-\d{8}$/;

const layout: Pick<FormProps, 'labelCol' | 'wrapperCol' | 'labelWrap' | 'size' | 'layout'> = {
    labelWrap: true,
    size: 'large',
    layout: 'vertical',
};

interface Props {
    form: FormInstance<AviaTransferFormValues>;
    error: string | null;
    initialValues?: AviaTransferFormValues;
    onFinish: (values: AviaTransferFormValues) => void;
    onValuesChange?: FormProps<AviaTransferFormValues>['onValuesChange'];
    fileList: UploadFile[];
    onFileListChange: (fileList: UploadFile[]) => void;
    onFileRemove?: (file: UploadFile) => void;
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

export const AviaTransferForm: FC<Props> = ({
    form,
    error,
    initialValues,
    onFinish,
    onValuesChange,
    fileList,
    onFileListChange,
    onFileRemove,
    transporters,
    receivers,
}) => {
    const { message } = App.useApp();
    const transporterOptions = transporters.map(transporter => ({
        value: transporter.id,
        label: transporter.name,
    }));
    const receiverOptions = receivers.map(receiver => ({
        value: receiver.id,
        label: receiver.name,
    }));

    const handleBeforeUpload = (file: File): boolean | typeof Upload.LIST_IGNORE => {
        if (fileList.length >= MAX_FILES_PER_TRANSFER) {
            message.error(`Можно прикрепить не более ${MAX_FILES_PER_TRANSFER} файлов`);
            return Upload.LIST_IGNORE;
        }

        if (!ACCEPTED_MIME_TYPES.has(file.type)) {
            message.error('Разрешены только PDF, JPG, PNG, DOCX и XLSX');
            return Upload.LIST_IGNORE;
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            message.error('Максимальный размер файла — 20MB');
            return Upload.LIST_IGNORE;
        }

        return false;
    };

    const handleUploadChange = (nextFileList: UploadFile[]): void => {
        onFileListChange(nextFileList.slice(0, MAX_FILES_PER_TRANSFER));
    };

    return (
        <Form<AviaTransferFormValues>
            {...layout}
            form={form}
            className={styles.form_layout}
            name="avia-transfer-form"
            initialValues={initialValues}
            onFinish={onFinish}
            onValuesChange={onValuesChange}
        >
            <Row gutter={{ xs: 0, lg: 24 }}>
                <Col xs={24} lg={12}>
                    {error && <Alert title={error} type="error" showIcon style={{ marginBottom: 16 }} />}
                    <Flex gap={12}>
                        <Form.Item
                            rules={[{ required: true, message: 'Выберите перевозчика' }]}
                            name="transporterId"
                            label="Перевозчик"
                            className={styles.full_width}
                        >
                            <Select options={transporterOptions} />
                        </Form.Item>
                        <Form.Item
                            rules={[{ required: true, message: 'Выберите получателей' }]}
                            name="receiverIds"
                            label="Получатель"
                            className={styles.full_width}
                        >
                            <Select mode="multiple" options={receiverOptions} />
                        </Form.Item>
                    </Flex>
                    <Flex gap={12}>
                        <Form.Item
                            rules={[{ required: true, message: 'Введите кол-во мест' }]}
                            name={['cargoData', 'cargoSpaces']}
                            label="Грузовых мест"
                            className={styles.full_width}
                        >
                            <InputNumber placeholder="0" min={0} className={styles.full_width} />
                        </Form.Item>
                        <Form.Item
                            rules={[{ required: true, message: 'Введите объем' }]}
                            name={['cargoData', 'volume']}
                            label="Объем, м3"
                            className={styles.full_width}
                        >
                            <InputNumber placeholder="0" min={0} className={styles.full_width} />
                        </Form.Item>
                        <Form.Item
                            rules={[{ required: true, message: 'Введите вес' }]}
                            name={['cargoData', 'weight']}
                            label="Вес, кг"
                            className={styles.full_width}
                        >
                            <InputNumber placeholder="0" min={0} className={styles.full_width} />
                        </Form.Item>
                    </Flex>
                    <Flex gap={12}>
                        <Form.Item
                            rules={[{ required: true, message: 'Введите номер накладной' }, {
                                pattern: invoiceNumberPattern,
                                message: 'Проверьте номер накладной',
                            }]}
                            name="invoiceNumber"
                            label="Номер накладной"
                            className={styles.full_width}
                        >
                            <Input placeholder="000-00000000" />
                        </Form.Item>
                        <Form.Item
                            name="usdRate"
                            label="Ставка, $"
                            className={styles.full_width}
                        >
                            <InputNumber placeholder="0.00" min={0} className={styles.full_width} />
                        </Form.Item>
                        <Form.Item
                            name="cnyRate"
                            label="Ставка, ¥"
                            className={styles.full_width}
                        >
                            <InputNumber placeholder="0.00" min={0} className={styles.full_width} />
                        </Form.Item>
                    </Flex>
                    <Form.Item
                        name="departedAt"
                        label="Вылет"
                        className={styles.full_width}
                    >
                        <DatePicker className={styles.full_width} format="DD.MM.YYYY" />
                    </Form.Item>
                </Col>
                <Col span={1} className={styles.full_height}>
                    <Divider vertical className={styles.full_height} />
                </Col>
                <Col span={10}>
                    <Form.Item
                        label="Файлы"
                        extra="До 10 файлов размером до 20МБ, .pdf, .docx, .xlsx"
                    >
                        <Upload
                            multiple
                            accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx"
                            listType="picture"
                            fileList={fileList}
                            beforeUpload={handleBeforeUpload}
                            onChange={info => handleUploadChange(info.fileList)}
                            onRemove={(file) => {
                                onFileRemove?.(file);
                                return true;
                            }}
                            showUploadList={{ showDownloadIcon: true }}
                        >
                            <Button size="middle" icon={<UploadOutlined />}>Прикрепить файлы</Button>
                        </Upload>
                    </Form.Item>
                </Col>
            </Row>
        </Form>
    );
};
