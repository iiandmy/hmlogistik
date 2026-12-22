import type { Prisma } from '@hmlogistik/database';
import type { CreateReceiverDto } from './dto/create-receiver.dto';
import type { QueryReceiversDto } from './dto/query-receivers.dto';
import type { UpdateReceiverDto } from './dto/update-receiver.dto';
import type { ReceiverResponse, ReceiversListResponse } from './interfaces/receiver-response.interface';
import {
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../providers/prisma/prisma.service';

@Injectable()
export class ReceiversService {
    constructor(private readonly prisma: PrismaService) {}

    private mapRowToResponse(row: {
        id: bigint;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        transfersCount?: number;
        debt?: number;
    }): ReceiverResponse {
        return {
            id: Number(row.id),
            name: row.name,
            transfersCount: row.transfersCount ?? 0,
            debt: row.debt ?? 0,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
        };
    }

    private async getDebtByReceiverId(): Promise<Map<number, number>> {
        const transfers = await this.prisma.transfer.findMany({
            include: {
                receiverLinks: true,
                paymentDetails: {
                    include: {
                        shares: true,
                        payments: true,
                    },
                },
            },
        });

        const debtMap = new Map<number, number>();

        for (const transfer of transfers) {
            const receiverIds = transfer.receiverLinks.map(link => Number(link.receiverId));
            const paidByReceiver = new Map<number, number>();

            for (const payment of transfer.paymentDetails?.payments ?? []) {
                if (payment.deletedAt !== null) {
                    continue;
                }

                const receiverId = Number(payment.receiverId);
                paidByReceiver.set(
                    receiverId,
                    (paidByReceiver.get(receiverId) ?? 0) + Number(payment.amount),
                );
            }

            for (const receiverId of receiverIds) {
                const share = transfer.paymentDetails?.shares.find(
                    item => Number(item.receiverId) === receiverId,
                );
                const amount = receiverIds.length === 1
                    ? Number(transfer.price)
                    : (share?.amount === null || share?.amount === undefined
                            ? null
                            : Number(share.amount));

                if (amount === null) {
                    continue;
                }

                const remaining = Number((amount - (paidByReceiver.get(receiverId) ?? 0)).toFixed(2));
                if (remaining > 0) {
                    debtMap.set(receiverId, Number(((debtMap.get(receiverId) ?? 0) + remaining).toFixed(2)));
                }
            }
        }

        return debtMap;
    }

    async findAll(query: QueryReceiversDto): Promise<ReceiversListResponse> {
        const searchQuery = query.q?.trim() ?? '';
        const where: Prisma.ReceiverWhereInput = searchQuery.length > 0
            ? {
                    name: { contains: searchQuery, mode: 'insensitive' },
                }
            : {};

        const [rows, debtMap] = await Promise.all([
            this.prisma.receiver.findMany({
                where,
                orderBy: { name: 'asc' },
                include: {
                    _count: {
                        select: { transfers: true },
                    },
                },
            }),
            this.getDebtByReceiverId(),
        ]);

        return {
            items: rows.map(row => this.mapRowToResponse({
                ...row,
                transfersCount: row._count.transfers,
                debt: debtMap.get(Number(row.id)) ?? 0,
            })),
        };
    }

    async findById(id: number): Promise<ReceiverResponse> {
        const row = await this.prisma.receiver.findUnique({
            where: { id },
            include: {
                _count: {
                    select: { transfers: true },
                },
            },
        });

        if (!row) {
            throw new NotFoundException('Receiver not found');
        }

        const debtMap = await this.getDebtByReceiverId();

        return this.mapRowToResponse({
            ...row,
            transfersCount: row._count.transfers,
            debt: debtMap.get(Number(row.id)) ?? 0,
        });
    }

    async create(dto: CreateReceiverDto): Promise<ReceiverResponse> {
        const name = dto.name.trim();

        const created = await this.prisma.receiver.create({
            data: {
                name,
            },
        });

        return this.mapRowToResponse({
            ...created,
            transfersCount: 0,
            debt: 0,
        });
    }

    async update(id: number, dto: UpdateReceiverDto): Promise<ReceiverResponse> {
        const existing = await this.prisma.receiver.findUnique({
            where: { id },
            include: {
                _count: {
                    select: { transfers: true },
                },
            },
        });

        if (!existing) {
            throw new NotFoundException('Receiver not found');
        }

        const updateData: Prisma.ReceiverUpdateInput = {};

        if (dto.name !== undefined) {
            updateData.name = dto.name.trim();
        }

        const updated = await this.prisma.receiver.update({
            where: { id },
            data: updateData,
            include: {
                _count: {
                    select: { transfers: true },
                },
            },
        });

        const debtMap = await this.getDebtByReceiverId();

        return this.mapRowToResponse({
            ...updated,
            transfersCount: updated._count.transfers,
            debt: debtMap.get(Number(updated.id)) ?? 0,
        });
    }
}
