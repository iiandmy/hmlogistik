import type { FC } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { App, Button, Card, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { authApi, authKeys } from '~api/auth';
import { queryClient } from '~app/query-client';
import styles from './login-page.module.css';

interface LoginFormValues {
    nickname: string;
    password: string;
}

export const LoginPage: FC = () => {
    const { message } = App.useApp();
    const navigate = useNavigate();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const onFinish = async (values: LoginFormValues): Promise<void> => {
        setIsSubmitting(true);

        try {
            const user = await authApi.login(values);
            queryClient.setQueryData(authKeys.me, user);
            await navigate({ to: '/transfers' });
        }
        catch (error) {
            const text = error instanceof Error ? error.message : 'Неверный ник или пароль';
            message.error(text);
        }
        finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className={styles.page}>
            <Card className={styles.card}>
                <Typography.Title level={3}>Вход</Typography.Title>
                <Form<LoginFormValues>
                    layout="vertical"
                    onFinish={(values) => {
                        void onFinish(values);
                    }}
                >
                    <Form.Item
                        name="nickname"
                        label="Ник"
                        rules={[{ required: true, message: 'Введите ник' }]}
                    >
                        <Input autoComplete="username" />
                    </Form.Item>
                    <Form.Item
                        name="password"
                        label="Пароль"
                        rules={[{ required: true, message: 'Введите пароль' }]}
                    >
                        <Input.Password autoComplete="current-password" />
                    </Form.Item>
                    <Button type="primary" htmlType="submit" block loading={isSubmitting}>
                        Войти
                    </Button>
                </Form>
            </Card>
        </div>
    );
};
