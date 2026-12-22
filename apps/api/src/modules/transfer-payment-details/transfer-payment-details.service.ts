import type { Prisma } from '@hmlogistik/database';
import type { AuthUser } from '../auth/auth.types';
import type { QueryTransferPaymentDetailsDto } from './dto/query-transfer-payment-details.dto';
import type { UpdateTransferPaymentDetailsDto } from './dto/update-transfer-payment-details.dto';
import type {
    TransferPaymentAlertResponse,
    TransferPaymentDebtorResponse,
    TransferPaymentDeletedEntryResponse,
    TransferPaymentDetailsResponse,
    TransferPaymentEntryResponse,
    TransferPaymentOverviewItemResponse,
    TransferPaymentOverviewListResponse,
    TransferPaymentShareResponse,
    TransferPaymentUserResponse,
} from './interfaces/transfer-payment-details-response.interface';
import type { PaymentStatus } from './payment-status';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../providers/prisma/prisma.service';
import {
    buildShareStatus,
    buildTransferStatus,
    resolveDelay,
} from './payment-status';

const paymentUserSelect = {
    id: true,
    nickname: true,
} as const;

export const paymentDetailsInclude = {
    shares: {
        include: {
            receiver: true,
        },
        orderBy: {
            receiver: {
                name: 'asc' as const,
            },
        },
    },
    payments: {
        include: {
            receiver: true,
            createdBy: {
                select: paymentUserSelect,
            },
            deletedBy: {
                select: paymentUserSelect,
            },
        },
        orderBy: [
            {
                paidAt: 'desc' as const,
            },
            {
                id: 'desc' as const,
            },
        ],
    },
} satisfies Prisma.TransferPaymentDetailsInclude;

type TransferWithPaymentDetails = Prisma.TransferGetPayload<{
    include: {
        transporterRecord: {
            include: {
                delayRules: {
                    include: {
                        receiver: true;
                    };
                    orderBy: {
                        receiver: {
                            name: 'asc';
                        };
                    };
                };
            };
        };
        receiverLinks: {
            include: {
                receiver: true;
            };
            orderBy: {
                receiver: {
                    name: 'asc';
                };
            };
        };
        paymentDetails: {
            include: typeof paymentDetailsInclude;
        };
    };
}>;

export type { TransferWithPaymentDetails };

export interface TransferEditability {
    isReceiversEditable: boolean;
    isPriceEditable: boolean;
}

@Injectable()
export class TransferPaymentDetailsService {
    constructor(private readonly prisma: PrismaService) {}

    private toAmount(value: Prisma.Decimal | number | null | undefined): number | null {
        if (value === null || value === undefined) {
            return null;
        }

        return Number(value);
    }

    private normalizeAmountMap(
        transfer: TransferWithPaymentDetails,
        sharesSource: Map<number, number | null>,
    ): Map<number, number | null> {
        const amountMap = new Map<number, number | null>();
        const receiverIds = transfer.receiverLinks.map(link => Number(link.receiver.id));

        if (receiverIds.length === 1) {
            amountMap.set(receiverIds[0], Number(transfer.price));
            return amountMap;
        }

        for (const receiverId of receiverIds) {
            amountMap.set(receiverId, sharesSource.get(receiverId) ?? null);
        }

        return amountMap;
    }

    private getPersistedSharesMap(transfer: TransferWithPaymentDetails): Map<number, number | null> {
        return new Map(
            (transfer.paymentDetails?.shares ?? []).map(share => [
                Number(share.receiverId),
                this.toAmount(share.amount),
            ]),
        );
    }

    private getLivePayments(
        transfer: TransferWithPaymentDetails,
    ): NonNullable<TransferWithPaymentDetails['paymentDetails']>['payments'] {
        return (transfer.paymentDetails?.payments ?? []).filter(payment => payment.deletedAt === null);
    }

    private getPaidAmountMap(transfer: TransferWithPaymentDetails): Map<number, number> {
        const paidAmountMap = new Map<number, number>();

        for (const payment of this.getLivePayments(transfer)) {
            const receiverId = Number(payment.receiverId);
            paidAmountMap.set(
                receiverId,
                (paidAmountMap.get(receiverId) ?? 0) + Number(payment.amount),
            );
        }

        return paidAmountMap;
    }

    private hasAssignedShares(transfer: TransferWithPaymentDetails): boolean {
        return (transfer.paymentDetails?.shares ?? []).some(share => share.amount !== null);
    }

    private hasSavedPayments(transfer: TransferWithPaymentDetails): boolean {
        return this.getLivePayments(transfer).length > 0;
    }

    private mapPaymentUser(
        user: { id: bigint; nickname: string } | null | undefined,
    ): TransferPaymentUserResponse | null {
        if (!user) {
            return null;
        }

        return {
            id: Number(user.id),
            nickname: user.nickname,
        };
    }

    private mapPaymentEntry(
        payment: NonNullable<TransferWithPaymentDetails['paymentDetails']>['payments'][number],
    ): TransferPaymentEntryResponse {
        return {
            id: Number(payment.id),
            receiverId: Number(payment.receiverId),
            receiverName: payment.receiver.name,
            amount: Number(payment.amount),
            paidAt: payment.paidAt.toISOString(),
            createdAt: payment.createdAt.toISOString(),
            createdBy: this.mapPaymentUser(payment.createdBy),
        };
    }

    private mapDeletedPaymentEntry(
        payment: NonNullable<TransferWithPaymentDetails['paymentDetails']>['payments'][number],
    ): TransferPaymentDeletedEntryResponse {
        return {
            ...this.mapPaymentEntry(payment),
            deletedAt: payment.deletedAt!.toISOString(),
            deletedBy: this.mapPaymentUser(payment.deletedBy),
            deletedComment: payment.deletedComment,
        };
    }

    getEditability(transfer: TransferWithPaymentDetails): TransferEditability {
        const isLocked = this.hasAssignedShares(transfer) || this.hasSavedPayments(transfer);
        return {
            isReceiversEditable: !isLocked,
            isPriceEditable: !isLocked,
        };
    }

    buildPaymentAlert(
        shares: TransferPaymentShareResponse[],
    ): TransferPaymentAlertResponse {
        const overdueReceivers = shares
            .filter(share => share.status === 'overdue')
            .map(share => ({
                receiverId: share.receiverId,
                receiverName: share.receiverName,
            }));

        return {
            shouldShow: overdueReceivers.length > 0,
            overdueReceivers,
        };
    }

    mapTransferToPaymentDetailsResponse(
        transfer: TransferWithPaymentDetails,
    ): TransferPaymentDetailsResponse {
        const sharesMap = this.normalizeAmountMap(transfer, this.getPersistedSharesMap(transfer));
        const paidAmountMap = this.getPaidAmountMap(transfer);
        const transporterDelay = {
            paymentDelayDays: transfer.transporterRecord.paymentDelayDays,
            delayRules: transfer.transporterRecord.delayRules.map(rule => ({
                receiverId: Number(rule.receiver.id),
                paymentDelayDays: rule.paymentDelayDays,
            })),
        };

        const shares = transfer.receiverLinks.map((link): TransferPaymentShareResponse => {
            const receiverId = Number(link.receiver.id);
            const amount = sharesMap.get(receiverId) ?? null;
            const paidAmount = paidAmountMap.get(receiverId) ?? 0;
            const remainingAmount = amount === null ? null : Number((amount - paidAmount).toFixed(2));
            const delay = resolveDelay(transporterDelay, receiverId);
            const statusInfo = buildShareStatus({
                amount,
                paidAmount,
                actDate: transfer.actDate,
                delayDays: delay.days,
            });

            return {
                receiverId,
                receiverName: link.receiver.name,
                amount,
                paidAmount: Number(paidAmount.toFixed(2)),
                remainingAmount,
                isFullyPaid: remainingAmount !== null && remainingAmount <= 0,
                delayDays: delay.days,
                isDelayException: delay.isException,
                dueDate: statusInfo.dueDate,
                status: statusInfo.status,
                overdueDays: statusInfo.overdueDays,
            };
        });

        const livePayments = this.getLivePayments(transfer);
        const deletedPayments = (transfer.paymentDetails?.payments ?? [])
            .filter(payment => payment.deletedAt !== null);
        const totalDebt = Number(transfer.price);
        const totalPaid = Number(
            livePayments
                .reduce((sum, payment) => sum + Number(payment.amount), 0)
                .toFixed(2),
        );
        const paymentSummary = buildTransferStatus(shares, totalDebt, totalPaid);

        return {
            transferId: Number(transfer.id),
            transporter: {
                id: Number(transfer.transporterRecord.id),
                name: transfer.transporterRecord.name,
            },
            totalDebt,
            totalPaid,
            totalRemaining: paymentSummary.remaining,
            sharesLocked: this.hasSavedPayments(transfer),
            sharesAssigned: this.hasAssignedShares(transfer) || transfer.receiverLinks.length === 1,
            shares,
            payments: livePayments.map(payment => this.mapPaymentEntry(payment)),
            deletedPayments: deletedPayments.map(payment => this.mapDeletedPaymentEntry(payment)),
            paymentSummary,
            paymentAlert: this.buildPaymentAlert(shares),
        };
    }

    private async getTransferWithPaymentDetails(
        transferId: number,
        prisma: Prisma.TransactionClient | PrismaService = this.prisma,
    ): Promise<TransferWithPaymentDetails> {
        const transfer = await prisma.transfer.findUnique({
            where: { id: transferId },
            include: {
                transporterRecord: {
                    include: {
                        delayRules: {
                            include: { receiver: true },
                            orderBy: { receiver: { name: 'asc' } },
                        },
                    },
                },
                receiverLinks: {
                    include: { receiver: true },
                    orderBy: { receiver: { name: 'asc' } },
                },
                paymentDetails: {
                    include: paymentDetailsInclude,
                },
            },
        });

        if (!transfer) {
            throw new NotFoundException('Transfer not found');
        }

        if (!transfer.paymentDetails) {
            await prisma.transferPaymentDetails.create({
                data: { transferId },
            });

            return this.getTransferWithPaymentDetails(transferId, prisma);
        }

        return transfer;
    }

    private validateShares(
        transfer: TransferWithPaymentDetails,
        shares: UpdateTransferPaymentDetailsDto['shares'],
    ): Map<number, number | null> {
        const receiverIds = transfer.receiverLinks.map(link => Number(link.receiver.id));
        const receiverIdSet = new Set(receiverIds);

        if (receiverIds.length === 1) {
            if ((shares?.length ?? 0) > 0) {
                throw new BadRequestException('Shares cannot be edited for transfer with one receiver');
            }

            return new Map([[receiverIds[0], Number(transfer.price)]]);
        }

        if (!shares) {
            return this.normalizeAmountMap(transfer, this.getPersistedSharesMap(transfer));
        }

        if (this.hasSavedPayments(transfer)) {
            throw new BadRequestException('Shares cannot be changed after payments were added');
        }

        if (shares.length !== receiverIds.length) {
            throw new BadRequestException('Shares must be provided for all transfer receivers');
        }

        for (const share of shares) {
            if (!receiverIdSet.has(share.receiverId)) {
                throw new BadRequestException('Share receiver must belong to transfer');
            }
        }

        const hasAmount = shares.some(share => share.amount !== null && share.amount !== undefined);
        const hasEmpty = shares.some(share => share.amount === null || share.amount === undefined);

        if (hasAmount && hasEmpty) {
            throw new BadRequestException('Shares must be either fully filled or fully empty');
        }

        if (!hasAmount) {
            return new Map(receiverIds.map(receiverId => [receiverId, null]));
        }

        const totalShares = Number(
            shares
                .reduce((sum, share) => sum + Number(share.amount ?? 0), 0)
                .toFixed(2),
        );

        if (totalShares !== Number(transfer.price)) {
            throw new BadRequestException('Shares sum must equal transfer price');
        }

        return new Map(shares.map(share => [share.receiverId, Number(share.amount)]));
    }

    private validatePayments(
        transfer: TransferWithPaymentDetails,
        sharesMap: Map<number, number | null>,
        newPayments: UpdateTransferPaymentDetailsDto['newPayments'],
    ): void {
        if (!newPayments || newPayments.length === 0) {
            return;
        }

        const receiverIds = new Set(transfer.receiverLinks.map(link => Number(link.receiver.id)));
        const currentPaidMap = this.getPaidAmountMap(transfer);
        const nextPaidMap = new Map(currentPaidMap);

        if (transfer.receiverLinks.length > 1) {
            const areSharesAssigned = [...sharesMap.values()].every(amount => amount !== null);
            if (!areSharesAssigned) {
                throw new BadRequestException('Shares must be fully assigned before adding payments');
            }
        }

        for (const payment of newPayments) {
            if (!receiverIds.has(payment.receiverId)) {
                throw new BadRequestException('Payment receiver must belong to transfer');
            }

            const shareAmount = sharesMap.get(payment.receiverId) ?? null;
            if (shareAmount === null) {
                throw new BadRequestException('Cannot add payment for receiver without assigned share');
            }

            const nextPaidAmount = Number(
                ((nextPaidMap.get(payment.receiverId) ?? 0) + payment.amount).toFixed(2),
            );

            if (nextPaidAmount > shareAmount) {
                throw new BadRequestException('Payments cannot exceed receiver share');
            }

            nextPaidMap.set(payment.receiverId, nextPaidAmount);
        }

        const totalPaid = Number(
            [...nextPaidMap.values()].reduce((sum, amount) => sum + amount, 0).toFixed(2),
        );

        if (totalPaid > Number(transfer.price)) {
            throw new BadRequestException('Payments cannot exceed transfer price');
        }
    }

    private mapTransferToOverviewLines(
        transfer: TransferWithPaymentDetails,
    ): TransferPaymentOverviewItemResponse[] {
        const details = this.mapTransferToPaymentDetailsResponse(transfer);
        const base = {
            transferId: Number(transfer.id),
            cargo: transfer.cargo,
            transporterName: transfer.transporterRecord.name,
        };

        if (!details.sharesAssigned && details.shares.length > 1) {
            return [{
                ...base,
                receiverIds: details.shares.map(share => share.receiverId),
                receiverNames: details.shares.map(share => share.receiverName),
                share: null,
                paid: details.totalPaid,
                remaining: details.totalRemaining,
                dueDate: null,
                delayDays: null,
                isDelayException: false,
                status: 'noShares' as PaymentStatus,
                overdueDays: null,
            }];
        }

        return details.shares.map(share => ({
            ...base,
            receiverIds: [share.receiverId],
            receiverNames: [share.receiverName],
            share: share.amount,
            paid: share.paidAmount,
            remaining: share.remainingAmount,
            dueDate: share.dueDate,
            delayDays: share.delayDays,
            isDelayException: share.isDelayException,
            status: share.status,
            overdueDays: share.overdueDays,
        }));
    }

    private sortOverviewLines(
        items: TransferPaymentOverviewItemResponse[],
    ): TransferPaymentOverviewItemResponse[] {
        return [...items].sort((left, right) => {
            const leftOverdue = left.status === 'overdue' ? (left.overdueDays ?? 0) : -1;
            const rightOverdue = right.status === 'overdue' ? (right.overdueDays ?? 0) : -1;
            if (leftOverdue !== rightOverdue) {
                return rightOverdue - leftOverdue;
            }

            const leftDue = left.dueDate ? new Date(left.dueDate).getTime() : Number.POSITIVE_INFINITY;
            const rightDue = right.dueDate ? new Date(right.dueDate).getTime() : Number.POSITIVE_INFINITY;
            if (leftDue !== rightDue) {
                return leftDue - rightDue;
            }

            return left.transferId - right.transferId;
        });
    }

    async findAll(query: QueryTransferPaymentDetailsDto): Promise<TransferPaymentOverviewListResponse> {
        const page = query.page ?? 1;
        const limit = Math.min(query.limit ?? 20, 100);
        const statusFilter = query.status ?? 'all';
        const searchQuery = query.q?.trim().toLowerCase() ?? '';

        const rows = await this.prisma.transfer.findMany({
            include: {
                transporterRecord: {
                    include: {
                        delayRules: {
                            include: { receiver: true },
                            orderBy: { receiver: { name: 'asc' } },
                        },
                    },
                },
                receiverLinks: {
                    include: { receiver: true },
                    orderBy: { receiver: { name: 'asc' } },
                },
                paymentDetails: {
                    include: paymentDetailsInclude,
                },
            },
            orderBy: { id: 'desc' },
        });

        const allLines = rows.flatMap(transfer => this.mapTransferToOverviewLines(transfer));
        const overdueTransfersCount = new Set(
            allLines
                .filter(line => line.status === 'overdue')
                .map(line => line.transferId),
        ).size;

        const unassignedDebt = Number(
            allLines
                .filter(line => line.status === 'noShares')
                .reduce((sum, line) => sum + (line.remaining ?? 0), 0)
                .toFixed(2),
        );

        const debtorMap = new Map<number, TransferPaymentDebtorResponse>();
        for (const line of allLines) {
            if (line.status === 'noShares' || (line.remaining ?? 0) <= 0) {
                continue;
            }

            for (let index = 0; index < line.receiverIds.length; index += 1) {
                const receiverId = line.receiverIds[index]!;
                const receiverName = line.receiverNames[index]!;
                const current = debtorMap.get(receiverId) ?? {
                    receiverId,
                    receiverName,
                    debt: 0,
                    overdue: 0,
                    linesCount: 0,
                };
                const remaining = line.remaining ?? 0;
                current.debt = Number((current.debt + remaining).toFixed(2));
                current.linesCount += 1;
                if (line.status === 'overdue') {
                    current.overdue = Number((current.overdue + remaining).toFixed(2));
                }
                debtorMap.set(receiverId, current);
            }
        }

        const debtors = [...debtorMap.values()].sort((left, right) => (
            right.overdue - left.overdue || right.debt - left.debt
        ));

        let filtered = allLines;

        if (statusFilter === 'unpaid') {
            filtered = filtered.filter(line => line.status !== 'paid');
        }
        else if (statusFilter === 'overdue') {
            filtered = filtered.filter(line => line.status === 'overdue');
        }
        else if (statusFilter === 'paid') {
            filtered = filtered.filter(line => line.status === 'paid');
        }

        if (query.receiverId) {
            filtered = filtered.filter(line => line.receiverIds.includes(query.receiverId!));
        }

        if (searchQuery.length > 0) {
            filtered = filtered.filter(line => (
                String(line.transferId).includes(searchQuery)
                || line.cargo.toLowerCase().includes(searchQuery)
                || line.transporterName.toLowerCase().includes(searchQuery)
                || line.receiverNames.some(name => name.toLowerCase().includes(searchQuery))
            ));
        }

        const sorted = this.sortOverviewLines(filtered);
        const total = sorted.length;
        const skip = (page - 1) * limit;
        const items = sorted.slice(skip, skip + limit);
        const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

        return {
            debtors,
            unassignedDebt,
            overdueTransfersCount,
            items,
            pagination: {
                page,
                limit,
                total,
                totalPages,
            },
        };
    }

    async ensurePaymentDetailsExists(
        transferId: number,
        prisma: Prisma.TransactionClient | PrismaService = this.prisma,
    ): Promise<void> {
        await prisma.transferPaymentDetails.upsert({
            where: { transferId },
            update: {},
            create: { transferId },
        });
    }

    async getEditabilityByTransferId(transferId: number): Promise<TransferEditability> {
        const transfer = await this.getTransferWithPaymentDetails(transferId);
        return this.getEditability(transfer);
    }

    async getByTransferId(transferId: number): Promise<TransferPaymentDetailsResponse> {
        const transfer = await this.getTransferWithPaymentDetails(transferId);
        return this.mapTransferToPaymentDetailsResponse(transfer);
    }

    async updateByTransferId(
        transferId: number,
        dto: UpdateTransferPaymentDetailsDto,
        user: AuthUser,
    ): Promise<TransferPaymentDetailsResponse> {
        return this.prisma.$transaction(async (prisma) => {
            const transfer = await this.getTransferWithPaymentDetails(transferId, prisma);
            const sharesMap = this.validateShares(transfer, dto.shares);
            this.validatePayments(transfer, sharesMap, dto.newPayments);

            const paymentDetailsId = transfer.paymentDetails!.id;

            if (dto.shares !== undefined && transfer.receiverLinks.length > 1) {
                await prisma.transferPaymentReceiverShare.deleteMany({
                    where: { paymentDetailsId },
                });

                const assignedShares = [...sharesMap.entries()]
                    .filter(([, amount]) => amount !== null)
                    .map(([receiverId, amount]) => ({
                        paymentDetailsId,
                        receiverId,
                        amount: amount!,
                    }));

                if (assignedShares.length > 0) {
                    await prisma.transferPaymentReceiverShare.createMany({
                        data: assignedShares,
                    });
                }
            }

            if ((dto.newPayments?.length ?? 0) > 0) {
                await prisma.transferPayment.createMany({
                    data: dto.newPayments!.map(payment => ({
                        paymentDetailsId,
                        receiverId: payment.receiverId,
                        amount: payment.amount,
                        paidAt: new Date(payment.paidAt),
                        createdById: user.id,
                    })),
                });
            }

            const refreshed = await this.getTransferWithPaymentDetails(transferId, prisma);
            return this.mapTransferToPaymentDetailsResponse(refreshed);
        });
    }

    async softDeletePayment(
        transferId: number,
        paymentId: number,
        user: AuthUser,
        comment?: string,
    ): Promise<TransferPaymentDetailsResponse> {
        const transfer = await this.getTransferWithPaymentDetails(transferId);
        const payment = (transfer.paymentDetails?.payments ?? []).find(
            entry => Number(entry.id) === paymentId,
        );

        if (!payment) {
            throw new NotFoundException('Payment not found');
        }

        if (payment.deletedAt === null) {
            await this.prisma.transferPayment.update({
                where: { id: paymentId },
                data: {
                    deletedAt: new Date(),
                    deletedById: user.id,
                    deletedComment: comment?.trim() ? comment.trim() : null,
                },
            });
        }

        const refreshed = await this.getTransferWithPaymentDetails(transferId);
        return this.mapTransferToPaymentDetailsResponse(refreshed);
    }

    async restorePayment(
        transferId: number,
        paymentId: number,
    ): Promise<TransferPaymentDetailsResponse> {
        const transfer = await this.getTransferWithPaymentDetails(transferId);
        const payment = (transfer.paymentDetails?.payments ?? []).find(
            entry => Number(entry.id) === paymentId,
        );

        if (!payment) {
            throw new NotFoundException('Payment not found');
        }

        if (payment.deletedAt === null) {
            return this.mapTransferToPaymentDetailsResponse(transfer);
        }

        const sharesMap = this.normalizeAmountMap(transfer, this.getPersistedSharesMap(transfer));
        const shareAmount = sharesMap.get(Number(payment.receiverId)) ?? null;

        if (shareAmount === null) {
            throw new BadRequestException('Cannot restore payment for receiver without assigned share');
        }

        const paidAmountMap = this.getPaidAmountMap(transfer);
        const nextPaidAmount = Number(
            ((paidAmountMap.get(Number(payment.receiverId)) ?? 0) + Number(payment.amount)).toFixed(2),
        );

        if (nextPaidAmount > shareAmount) {
            throw new BadRequestException(
                'Восстановление выплаты превысит долю получателя — сначала уменьшите другие выплаты',
            );
        }

        await this.prisma.transferPayment.update({
            where: { id: paymentId },
            data: {
                deletedAt: null,
                deletedById: null,
                deletedComment: null,
            },
        });

        const refreshed = await this.getTransferWithPaymentDetails(transferId);
        return this.mapTransferToPaymentDetailsResponse(refreshed);
    }
}
