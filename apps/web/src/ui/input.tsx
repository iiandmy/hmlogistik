import type { InputHTMLAttributes, ReactElement, ReactNode, TextareaHTMLAttributes } from 'react';
import { Children, cloneElement, forwardRef, isValidElement } from 'react';
import styles from './input.module.css';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ className, invalid, ...rest }, ref) => (
        <input
            ref={ref}
            className={[styles.input, invalid ? styles.invalid : null, className].filter(Boolean).join(' ')}
            {...rest}
        />
    ),
);
Input.displayName = 'Input';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ className, invalid, ...rest }, ref) => (
        <textarea
            ref={ref}
            className={[styles.textarea, invalid ? styles.invalid : null, className].filter(Boolean).join(' ')}
            {...rest}
        />
    ),
);
Textarea.displayName = 'Textarea';

interface AffixProps {
    prefix?: ReactNode;
    suffix?: ReactNode;
    suffixIcon?: boolean;
    /** шире отступ слева — для иконки поиска */
    widePrefix?: boolean;
    /** шире отступ справа — для кнопки «Весь остаток» */
    wideSuffix?: boolean;
    children: ReactNode;
    className?: string;
}

export const Affix = ({
    prefix,
    suffix,
    suffixIcon,
    widePrefix,
    wideSuffix,
    children,
    className,
}: AffixProps): ReactElement => {
    const child = Children.only(children);
    const sufClass = suffix === undefined
        ? null
        : wideSuffix
            ? styles.withSufWide
            : styles.withSuf;
    const paddedChild = isValidElement<{ className?: string }>(child)
        ? cloneElement(child, {
                className: [
                    child.props.className,
                    prefix !== undefined ? (widePrefix ? styles.withPreWide : styles.withPre) : null,
                    sufClass,
                ].filter(Boolean).join(' '),
            })
        : children;

    return (
        <div className={[styles.affix, className].filter(Boolean).join(' ')}>
            {prefix !== undefined ? <span className={styles.pre}>{prefix}</span> : null}
            {paddedChild}
            {suffix !== undefined
                ? (
                        <span className={[styles.suf, suffixIcon ? styles.sufIcon : null].filter(Boolean).join(' ')}>
                            {suffix}
                        </span>
                    )
                : null}
        </div>
    );
};
