import type { FC, FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { authApi, authKeys } from '~api/auth';
import { queryClient } from '~app/query-client';
import { Button, Field, Input, Panel, useToast } from '~ui';
import styles from './login-page.module.css';

export const LoginPage: FC = () => {
    const toast = useToast();
    const navigate = useNavigate();
    const [nickname, setNickname] = useState('');
    const [password, setPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const onSubmit = async (event: FormEvent): Promise<void> => {
        event.preventDefault();
        if (!nickname.trim() || !password) {
            toast.show('Введите ник и пароль');
            return;
        }

        setIsSubmitting(true);
        try {
            const user = await authApi.login({ nickname: nickname.trim(), password });
            queryClient.setQueryData(authKeys.me, user);
            await navigate({ to: '/transfers' });
        }
        catch (error) {
            const text = error instanceof Error ? error.message : 'Неверный ник или пароль';
            toast.show(text);
        }
        finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className={styles.page}>
            <Panel className={styles.card}>
                <form className={styles.form} onSubmit={(event) => { void onSubmit(event); }}>
                    <h1 className={styles.title}>Вход</h1>
                    <Field label="Ник" required>
                        <Input
                            autoComplete="username"
                            value={nickname}
                            onChange={event => setNickname(event.target.value)}
                        />
                    </Field>
                    <Field label="Пароль" required>
                        <Input
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={event => setPassword(event.target.value)}
                        />
                    </Field>
                    <Button type="submit" variant="primary" disabled={isSubmitting} style={{ width: '100%' }}>
                        {isSubmitting ? 'Входим…' : 'Войти'}
                    </Button>
                </form>
            </Panel>
        </div>
    );
};
