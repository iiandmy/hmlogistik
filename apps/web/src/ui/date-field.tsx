import type { Dayjs } from 'dayjs';
import type { FC } from 'react';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './button';
import styles from './date-field.module.css';
import { IconCal, IconChev } from './icons';
import { Input } from './input';
import inputStyles from './input.module.css';

dayjs.extend(customParseFormat);

interface Props {
    value: Dayjs | null;
    onChange: (value: Dayjs | null) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}

interface PopPosition {
    top: number;
    left: number;
}

const DOW = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const POP_WIDTH = 268;
const POP_GAP = 4;

const formatDisplay = (value: Dayjs | null): string => (
    value ? value.format('DD.MM.YYYY') : ''
);

const parseDisplay = (text: string): Dayjs | null => {
    const parsed = dayjs(text, 'DD.MM.YYYY', true);
    return parsed.isValid() ? parsed : null;
};

export const DateField: FC<Props> = ({
    value,
    onChange,
    placeholder = 'дд.мм.гггг',
    disabled = false,
    className,
}) => {
    const [open, setOpen] = useState(false);
    const [text, setText] = useState(formatDisplay(value));
    const [view, setView] = useState(() => value ?? dayjs());
    const [pos, setPos] = useState<PopPosition>({ top: 0, left: 0 });
    const rootRef = useRef<HTMLDivElement>(null);
    const popRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setText(formatDisplay(value));
        if (value) {
            setView(value);
        }
    }, [value]);

    useLayoutEffect(() => {
        if (!open || !rootRef.current) {
            return;
        }

        const place = (): void => {
            const rect = rootRef.current!.getBoundingClientRect();
            const popHeight = popRef.current?.offsetHeight ?? 280;
            const spaceBelow = window.innerHeight - rect.bottom - POP_GAP;
            const openUp = spaceBelow < popHeight && rect.top > spaceBelow;
            const top = openUp
                ? Math.max(8, rect.top - popHeight - POP_GAP)
                : rect.bottom + POP_GAP;
            const left = Math.min(
                Math.max(8, rect.left),
                window.innerWidth - POP_WIDTH - 8,
            );
            setPos({ top, left });
        };

        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return (): void => {
            window.removeEventListener('resize', place);
            window.removeEventListener('scroll', place, true);
        };
    }, [open, view]);

    useEffect(() => {
        if (!open) {
            return;
        }
        const onDoc = (event: MouseEvent): void => {
            const target = event.target as Node;
            if (rootRef.current?.contains(target) || popRef.current?.contains(target)) {
                return;
            }
            setOpen(false);
        };
        const onKey = (event: KeyboardEvent): void => {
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

    const cells = useMemo(() => {
        const monthStart = view.startOf('month');
        const weekday = (monthStart.day() + 6) % 7;
        const gridStart = monthStart.subtract(weekday, 'day');
        return Array.from({ length: 42 }, (_, index) => gridStart.add(index, 'day'));
    }, [view]);

    const popover = open && !disabled && typeof document !== 'undefined'
        ? createPortal(
                <div
                    ref={popRef}
                    className={styles.pop}
                    style={{ top: pos.top, left: pos.left }}
                >
                    <div className={styles.cal}>
                        <div className={styles.head}>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Предыдущий месяц"
                                onClick={() => setView(prev => prev.subtract(1, 'month'))}
                            >
                                <IconChev style={{ transform: 'rotate(90deg)' }} />
                            </Button>
                            <span>{view.format('MMMM YYYY')}</span>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Следующий месяц"
                                onClick={() => setView(prev => prev.add(1, 'month'))}
                            >
                                <IconChev style={{ transform: 'rotate(-90deg)' }} />
                            </Button>
                        </div>
                        <div className={styles.grid}>
                            {DOW.map(day => (
                                <div key={day} className={styles.dow}>{day}</div>
                            ))}
                            {cells.map((day) => {
                                const out = day.month() !== view.month();
                                const on = Boolean(value?.isSame(day, 'day'));
                                const today = day.isSame(dayjs(), 'day');
                                return (
                                    <button
                                        key={day.format('YYYY-MM-DD')}
                                        type="button"
                                        className={[
                                            styles.day,
                                            out ? styles.out : null,
                                            today ? styles.today : null,
                                            on ? styles.on : null,
                                        ].filter(Boolean).join(' ')}
                                        onClick={() => {
                                            onChange(day);
                                            setOpen(false);
                                        }}
                                    >
                                        {day.date()}
                                    </button>
                                );
                            })}
                        </div>
                        <div className={styles.foot}>
                            <Button
                                variant="link"
                                size="sm"
                                onClick={() => {
                                    onChange(dayjs());
                                    setOpen(false);
                                }}
                            >
                                Сегодня
                            </Button>
                            <Button
                                variant="link"
                                size="sm"
                                onClick={() => {
                                    onChange(null);
                                    setOpen(false);
                                }}
                            >
                                Очистить
                            </Button>
                        </div>
                    </div>
                </div>,
                document.body,
            )
        : null;

    return (
        <div className={[styles.dp, className].filter(Boolean).join(' ')} ref={rootRef}>
            <Input
                className={[inputStyles.input, styles.input].join(' ')}
                value={text}
                disabled={disabled}
                placeholder={placeholder}
                onChange={(event) => {
                    setText(event.target.value);
                }}
                onBlur={() => {
                    const parsed = parseDisplay(text);
                    if (parsed) {
                        onChange(parsed);
                        setText(formatDisplay(parsed));
                    }
                    else if (!text.trim()) {
                        onChange(null);
                        setText('');
                    }
                    else {
                        setText(formatDisplay(value));
                    }
                }}
            />
            <button
                type="button"
                className={styles.ico}
                disabled={disabled}
                aria-label="Календарь"
                onClick={() => setOpen(prev => !prev)}
            >
                <IconCal />
            </button>
            {popover}
        </div>
    );
};
