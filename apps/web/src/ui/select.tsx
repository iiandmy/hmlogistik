import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { IconCheck, IconChev, IconX } from './icons';
import styles from './select.module.css';

export interface SelectOption<T extends string | number = string | number> {
    value: T;
    label: ReactNode;
    sub?: ReactNode;
}

interface BaseProps<T extends string | number> {
    options: Array<SelectOption<T>>;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
    title?: string;
}

interface SingleProps<T extends string | number> extends BaseProps<T> {
    mode?: 'single';
    value: T | null | undefined;
    onChange: (value: T | null) => void;
}

interface MultiProps<T extends string | number> extends BaseProps<T> {
    mode: 'multiple';
    value: T[];
    onChange: (value: T[]) => void;
}

type Props<T extends string | number> = SingleProps<T> | MultiProps<T>;

export const Select = <T extends string | number>(props: Props<T>): ReactNode => {
    const {
        options,
        placeholder = 'Выберите',
        disabled = false,
        className,
        title,
        mode = 'single',
    } = props;
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const listId = useId();

    useEffect(() => {
        if (!open) {
            return;
        }

        const onDoc = (event: globalThis.MouseEvent): void => {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        const onKey = (event: globalThis.KeyboardEvent): void => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', onDoc);
        document.addEventListener('keydown', onKey);
        return (): void => {
            document.removeEventListener('mousedown', onDoc);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const isMulti = mode === 'multiple';
    const selectedValues = isMulti
        ? (props as MultiProps<T>).value
        : (props as SingleProps<T>).value != null
                ? [(props as SingleProps<T>).value as T]
                : [];

    const selectedOptions = options.filter(option => selectedValues.includes(option.value));

    const toggle = (value: T): void => {
        if (disabled) {
            return;
        }

        if (isMulti) {
            const current = (props as MultiProps<T>).value;
            const next = current.includes(value)
                ? current.filter(item => item !== value)
                : [...current, value];
            (props as MultiProps<T>).onChange(next);
            return;
        }

        (props as SingleProps<T>).onChange(value);
        setOpen(false);
    };

    const removeTag = (value: T, event: ReactMouseEvent): void => {
        event.stopPropagation();
        if (!isMulti || disabled) {
            return;
        }
        (props as MultiProps<T>).onChange((props as MultiProps<T>).value.filter(item => item !== value));
    };

    return (
        <div className={[styles.wrap, className].filter(Boolean).join(' ')} ref={rootRef}>
            <div
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-disabled={disabled}
                tabIndex={disabled ? -1 : 0}
                title={title}
                className={[
                    styles.sel,
                    isMulti ? styles.multi : null,
                    open ? styles.open : null,
                    disabled ? styles.disabled : null,
                ].filter(Boolean).join(' ')}
                onClick={() => {
                    if (!disabled) {
                        setOpen(prev => !prev);
                    }
                }}
                onKeyDown={(event) => {
                    if (disabled) {
                        return;
                    }
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setOpen(prev => !prev);
                    }
                }}
            >
                {isMulti && selectedOptions.length > 0
                    ? selectedOptions.map(option => (
                            <span key={String(option.value)} className={styles.tag}>
                                {option.label}
                                {!disabled && (
                                    <button
                                        type="button"
                                        className={styles.tagX}
                                        aria-label="Убрать"
                                        onClick={event => removeTag(option.value, event)}
                                    >
                                        <IconX width={10} height={10} />
                                    </button>
                                )}
                            </span>
                        ))
                    : selectedOptions[0]
                        ? <span className={styles.val}>{selectedOptions[0].label}</span>
                        : <span className={styles.ph}>{placeholder}</span>}
                <span className={styles.chev} aria-hidden>
                    <IconChev />
                </span>
            </div>
            {open && !disabled && (
                <div className={styles.pop} id={listId} role="listbox">
                    {options.map((option) => {
                        const on = selectedValues.includes(option.value);
                        return (
                            <button
                                key={String(option.value)}
                                type="button"
                                role="option"
                                aria-selected={on}
                                className={[styles.opt, on ? styles.on : null].filter(Boolean).join(' ')}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    toggle(option.value);
                                }}
                            >
                                {isMulti && <span className={styles.ck}>{on ? <IconCheck /> : null}</span>}
                                <span>{option.label}</span>
                                {option.sub !== undefined && <span className={styles.sub}>{option.sub}</span>}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
