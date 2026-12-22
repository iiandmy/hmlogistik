export type PaymentStatus = 'paid' | 'overdue' | 'awaiting' | 'noAct' | 'noShares';

export interface DelayRuleInput {
    receiverId: number;
    paymentDelayDays: number;
}

export interface TransporterDelayInput {
    paymentDelayDays: number | null;
    delayRules: DelayRuleInput[];
}

export interface ResolvedDelay {
    days: number;
    isException: boolean;
}

export interface ShareStatusInput {
    amount: number | null;
    paidAmount: number;
    actDate: Date | string | null;
    delayDays: number;
    today?: Date;
}

export interface ShareStatusResult {
    dueDate: string | null;
    status: PaymentStatus;
    overdueDays: number | null;
}

export interface TransferShareStatusInput {
    status: PaymentStatus;
    overdueDays: number | null;
    amount: number | null;
}

export interface TransferStatusResult {
    status: PaymentStatus;
    overdueDays: number | null;
    remaining: number;
}

const toUtcDay = (value: Date): number => Date.UTC(
    value.getUTCFullYear(),
    value.getUTCMonth(),
    value.getUTCDate(),
);

const parseDate = (value: Date | string): Date => (
    value instanceof Date ? value : new Date(value)
);

const addUtcDays = (date: Date, days: number): Date => {
    const result = new Date(Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate(),
    ));
    result.setUTCDate(result.getUTCDate() + days);
    return result;
};

const toIsoDate = (date: Date): string => date.toISOString();

export const resolveDelay = (
    transporter: TransporterDelayInput,
    receiverId: number,
): ResolvedDelay => {
    const exception = transporter.delayRules.find(rule => rule.receiverId === receiverId);

    if (exception) {
        return {
            days: exception.paymentDelayDays,
            isException: true,
        };
    }

    return {
        days: transporter.paymentDelayDays ?? 0,
        isException: false,
    };
};

export const buildShareStatus = ({
    amount,
    paidAmount,
    actDate,
    delayDays,
    today = new Date(),
}: ShareStatusInput): ShareStatusResult => {
    if (amount === null) {
        return {
            dueDate: null,
            status: 'noShares',
            overdueDays: null,
        };
    }

    const remaining = Number((amount - paidAmount).toFixed(2));
    if (remaining <= 0) {
        return {
            dueDate: actDate ? toIsoDate(addUtcDays(parseDate(actDate), delayDays)) : null,
            status: 'paid',
            overdueDays: null,
        };
    }

    if (!actDate) {
        return {
            dueDate: null,
            status: 'noAct',
            overdueDays: null,
        };
    }

    const due = addUtcDays(parseDate(actDate), delayDays);
    const dueDay = toUtcDay(due);
    const todayDay = toUtcDay(today);

    if (todayDay > dueDay) {
        return {
            dueDate: toIsoDate(due),
            status: 'overdue',
            overdueDays: Math.round((todayDay - dueDay) / 86_400_000),
        };
    }

    return {
        dueDate: toIsoDate(due),
        status: 'awaiting',
        overdueDays: null,
    };
};

export const buildTransferStatus = (
    shares: TransferShareStatusInput[],
    price: number,
    paid: number,
): TransferStatusResult => {
    const remaining = Number((price - paid).toFixed(2));

    if (remaining <= 0) {
        return {
            status: 'paid',
            overdueDays: null,
            remaining,
        };
    }

    const overdueShares = shares.filter(share => share.status === 'overdue');
    if (overdueShares.length > 0) {
        return {
            status: 'overdue',
            overdueDays: Math.max(...overdueShares.map(share => share.overdueDays ?? 0)),
            remaining,
        };
    }

    if (shares.some(share => share.status === 'noShares' || share.amount === null)) {
        return {
            status: 'noShares',
            overdueDays: null,
            remaining,
        };
    }

    if (shares.some(share => share.status === 'noAct')) {
        return {
            status: 'noAct',
            overdueDays: null,
            remaining,
        };
    }

    return {
        status: 'awaiting',
        overdueDays: null,
        remaining,
    };
};
