import type { ButtonHTMLAttributes, FC, ReactNode } from 'react';
import styles from './button.module.css';

type Variant = 'default' | 'primary' | 'ghost' | 'danger' | 'dangerGhost' | 'link';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    size?: 'md' | 'sm' | 'icon';
    children?: ReactNode;
}

const variantClass: Record<Variant, string | undefined> = {
    default: undefined,
    primary: styles.primary,
    ghost: styles.ghost,
    danger: styles.danger,
    dangerGhost: styles.dangerGhost,
    link: styles.link,
};

export const Button: FC<Props> = ({
    variant = 'default',
    size = 'md',
    className,
    type = 'button',
    children,
    ...rest
}) => {
    const classes = [
        styles.btn,
        variantClass[variant],
        size === 'sm' ? styles.sm : null,
        size === 'icon' ? styles.icon : null,
        className,
    ].filter(Boolean).join(' ');

    return (
        <button type={type} className={classes} {...rest}>
            {children}
        </button>
    );
};
