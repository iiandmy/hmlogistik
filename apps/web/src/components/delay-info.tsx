import type { FC } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconInfo } from '~ui';
import styles from './delay-info.module.css';

export interface DelayInfoReceiver {
    id: number;
    name: string;
}

export interface DelayInfoException {
    receiverId: number;
    receiverName: string;
    paymentDelayDays: number;
}

export interface DelayInfoTransporter {
    name: string;
    paymentDelayDays: number;
    paymentDelayExceptions: DelayInfoException[];
}

interface Props {
    transporter: DelayInfoTransporter | null | undefined;
    receivers: DelayInfoReceiver[];
}

interface ReceiverDelayRow {
    receiverId: number;
    receiverName: string;
    days: number;
    isException: boolean;
}

interface TipPosition {
    top: number;
    left: number;
    placement: 'above' | 'below';
}

const TIP_GAP = 8;
const TIP_MAX_WIDTH = 280;

const resolveReceiverDelays = (
    transporter: DelayInfoTransporter,
    receivers: DelayInfoReceiver[],
): ReceiverDelayRow[] => receivers.map((receiver) => {
    const exception = transporter.paymentDelayExceptions.find(rule => rule.receiverId === receiver.id);

    return {
        receiverId: receiver.id,
        receiverName: receiver.name,
        days: exception?.paymentDelayDays ?? transporter.paymentDelayDays,
        isException: Boolean(exception),
    };
});

export const DelayInfo: FC<Props> = ({ transporter, receivers }) => {
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState<TipPosition>({ top: 0, left: 0, placement: 'above' });
    const triggerRef = useRef<HTMLButtonElement>(null);
    const tipRef = useRef<HTMLSpanElement>(null);

    useLayoutEffect(() => {
        if (!open || !triggerRef.current) {
            return;
        }

        const place = (): void => {
            const rect = triggerRef.current!.getBoundingClientRect();
            const tipHeight = tipRef.current?.offsetHeight ?? 120;
            const tipWidth = tipRef.current?.offsetWidth ?? TIP_MAX_WIDTH;
            const spaceAbove = rect.top - TIP_GAP;
            const spaceBelow = window.innerHeight - rect.bottom - TIP_GAP;
            const placement: TipPosition['placement']
                = spaceAbove >= tipHeight || spaceAbove >= spaceBelow
                    ? 'above'
                    : 'below';

            const top = placement === 'above'
                ? Math.max(8, rect.top - tipHeight - TIP_GAP)
                : rect.bottom + TIP_GAP;

            const left = Math.min(
                Math.max(8, rect.left + rect.width / 2 - tipWidth / 2),
                window.innerWidth - tipWidth - 8,
            );

            setPos({ top, left, placement });
        };

        place();
        const raf = requestAnimationFrame(place);
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return (): void => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', place);
            window.removeEventListener('scroll', place, true);
        };
    }, [open]);

    if (!transporter) {
        return null;
    }

    const inShipment = resolveReceiverDelays(transporter, receivers);
    const otherExceptions = transporter.paymentDelayExceptions.filter(
        rule => !receivers.some(receiver => receiver.id === rule.receiverId),
    );
    const hasExceptionInShipment = inShipment.some(row => row.isException);

    const tip = open && typeof document !== 'undefined'
        ? createPortal(
                <span
                    ref={tipRef}
                    className={[
                        styles.tip,
                        styles.tipOpen,
                        pos.placement === 'below' ? styles.tipBelow : null,
                    ].filter(Boolean).join(' ')}
                    role="tooltip"
                    style={{ top: pos.top, left: pos.left }}
                >
                    <b className={styles.tipTitle}>
                        Отсрочка оплаты ·
                        {' '}
                        {transporter.name}
                    </b>
                    {inShipment.map(row => (
                        <span key={row.receiverId} className={styles.tipRow}>
                            <span>{row.receiverName}</span>
                            <span className={row.isException ? styles.tipException : undefined}>
                                {row.days}
                                {' '}
                                дн
                                {row.isException ? ' · исключение' : ''}
                            </span>
                        </span>
                    ))}
                    <span className={styles.tipMeta}>
                        По умолчанию у перевозчика —
                        {' '}
                        {transporter.paymentDelayDays}
                        {' '}
                        дн
                        {otherExceptions.length > 0
                            ? `. Другие исключения: ${otherExceptions
                                .map(rule => `${rule.receiverName} — ${rule.paymentDelayDays} дн`)
                                .join(', ')}`
                            : ''}
                    </span>
                </span>,
                document.body,
            )
        : null;

    return (
        <span className={styles.wrap}>
            <button
                ref={triggerRef}
                type="button"
                className={[styles.info, hasExceptionInShipment ? styles.infoException : null].filter(Boolean).join(' ')}
                aria-label="Отсрочка оплаты"
                onMouseEnter={() => setOpen(true)}
                onMouseLeave={() => setOpen(false)}
                onFocus={() => setOpen(true)}
                onBlur={() => setOpen(false)}
            >
                <IconInfo width={14} height={14} />
            </button>
            {tip}
        </span>
    );
};
