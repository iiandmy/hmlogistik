import {
    buildShareStatus,
    buildTransferStatus,
    resolveDelay,
} from './payment-status';

describe('payment-status', () => {
    const transporter = {
        paymentDelayDays: 30,
        delayRules: [
            { receiverId: 2, paymentDelayDays: 90 },
        ],
    };

    describe('resolveDelay', () => {
        it('returns default delay when no exception', () => {
            expect(resolveDelay(transporter, 1)).toEqual({
                days: 30,
                isException: false,
            });
        });

        it('returns exception delay for matching receiver', () => {
            expect(resolveDelay(transporter, 2)).toEqual({
                days: 90,
                isException: true,
            });
        });
    });

    describe('buildShareStatus', () => {
        it('returns noShares when amount is missing', () => {
            expect(buildShareStatus({
                amount: null,
                paidAmount: 0,
                actDate: '2026-01-01T00:00:00.000Z',
                delayDays: 30,
            })).toEqual({
                dueDate: null,
                status: 'noShares',
                overdueDays: null,
            });
        });

        it('returns noAct when act date is missing', () => {
            expect(buildShareStatus({
                amount: 1000,
                paidAmount: 100,
                actDate: null,
                delayDays: 30,
            })).toEqual({
                dueDate: null,
                status: 'noAct',
                overdueDays: null,
            });
        });

        it('returns paid for fully paid share', () => {
            expect(buildShareStatus({
                amount: 1000,
                paidAmount: 1000,
                actDate: '2026-01-01T00:00:00.000Z',
                delayDays: 30,
                today: new Date('2026-03-01T00:00:00.000Z'),
            })).toMatchObject({
                status: 'paid',
                overdueDays: null,
            });
        });

        it('returns awaiting on the due date itself', () => {
            expect(buildShareStatus({
                amount: 1000,
                paidAmount: 0,
                actDate: '2026-01-01T00:00:00.000Z',
                delayDays: 30,
                today: new Date('2026-01-31T12:00:00.000Z'),
            })).toMatchObject({
                status: 'awaiting',
                overdueDays: null,
                dueDate: '2026-01-31T00:00:00.000Z',
            });
        });

        it('returns overdue with days after due date', () => {
            expect(buildShareStatus({
                amount: 1000,
                paidAmount: 200,
                actDate: '2026-01-01T00:00:00.000Z',
                delayDays: 30,
                today: new Date('2026-02-05T00:00:00.000Z'),
            })).toEqual({
                dueDate: '2026-01-31T00:00:00.000Z',
                status: 'overdue',
                overdueDays: 5,
            });
        });

        it('uses exception delay for due date', () => {
            const delay = resolveDelay(transporter, 2);
            expect(buildShareStatus({
                amount: 500,
                paidAmount: 0,
                actDate: '2026-01-01T00:00:00.000Z',
                delayDays: delay.days,
                today: new Date('2026-02-01T00:00:00.000Z'),
            })).toMatchObject({
                status: 'awaiting',
                dueDate: '2026-04-01T00:00:00.000Z',
            });
        });
    });

    describe('buildTransferStatus', () => {
        it('returns paid when remaining is zero', () => {
            expect(buildTransferStatus(
                [{ status: 'overdue', overdueDays: 3, amount: 100 }],
                100,
                100,
            )).toEqual({
                status: 'paid',
                overdueDays: null,
                remaining: 0,
            });
        });

        it('prefers overdue over missing shares', () => {
            expect(buildTransferStatus(
                [
                    { status: 'overdue', overdueDays: 4, amount: 500 },
                    { status: 'noShares', overdueDays: null, amount: null },
                ],
                1000,
                100,
            )).toEqual({
                status: 'overdue',
                overdueDays: 4,
                remaining: 900,
            });
        });

        it('returns noShares when any share is unassigned and nothing is overdue', () => {
            expect(buildTransferStatus(
                [
                    { status: 'awaiting', overdueDays: null, amount: 500 },
                    { status: 'noShares', overdueDays: null, amount: null },
                ],
                1000,
                0,
            )).toEqual({
                status: 'noShares',
                overdueDays: null,
                remaining: 1000,
            });
        });

        it('returns noAct before awaiting', () => {
            expect(buildTransferStatus(
                [
                    { status: 'noAct', overdueDays: null, amount: 500 },
                    { status: 'awaiting', overdueDays: null, amount: 500 },
                ],
                1000,
                0,
            )).toEqual({
                status: 'noAct',
                overdueDays: null,
                remaining: 1000,
            });
        });

        it('returns awaiting when shares wait for payment', () => {
            expect(buildTransferStatus(
                [
                    { status: 'awaiting', overdueDays: null, amount: 400 },
                    { status: 'paid', overdueDays: null, amount: 600 },
                ],
                1000,
                600,
            )).toEqual({
                status: 'awaiting',
                overdueDays: null,
                remaining: 400,
            });
        });

        it('takes max overdue days across receivers', () => {
            expect(buildTransferStatus(
                [
                    { status: 'overdue', overdueDays: 2, amount: 500 },
                    { status: 'overdue', overdueDays: 9, amount: 500 },
                ],
                1000,
                100,
            )).toEqual({
                status: 'overdue',
                overdueDays: 9,
                remaining: 900,
            });
        });
    });
});
