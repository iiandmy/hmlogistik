import type { INestApplication } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { MinioService } from './../src/providers/minio/minio.service';
import { PrismaService } from './../src/providers/prisma/prisma.service';

const SESSION_COOKIE = 'sid=test-session-token';

describe('App (e2e)', () => {
    let app: INestApplication;

    const mockPrismaService = {
        $connect: jest.fn<() => Promise<void>>(),
        $disconnect: jest.fn<() => Promise<void>>(),
        $on: jest.fn(),
        $use: jest.fn(),
        $transaction: jest.fn(),
        transfer: {
            findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
            findUnique: jest.fn<() => Promise<null>>().mockResolvedValue(null),
            findFirst: jest.fn<() => Promise<null>>().mockResolvedValue(null),
            create: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            update: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            delete: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
        },
        aviaTransfer: {
            findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
            findUnique: jest.fn<() => Promise<null>>().mockResolvedValue(null),
            findFirst: jest.fn<() => Promise<null>>().mockResolvedValue(null),
            create: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            update: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            delete: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
        },
        transferFile: {
            findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
            findUnique: jest.fn<() => Promise<null>>().mockResolvedValue(null),
            findFirst: jest.fn<() => Promise<null>>().mockResolvedValue(null),
            create: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            update: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            delete: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
        },
        transferPayment: {
            update: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            createMany: jest.fn<() => Promise<{ count: number }>>().mockResolvedValue({ count: 0 }),
        },
        transferPaymentDetails: {
            create: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            upsert: jest.fn<() => Promise<object>>().mockResolvedValue({}),
        },
        transferPaymentReceiverShare: {
            deleteMany: jest.fn<() => Promise<{ count: number }>>().mockResolvedValue({ count: 0 }),
            createMany: jest.fn<() => Promise<{ count: number }>>().mockResolvedValue({ count: 0 }),
        },
        session: {
            findUnique: jest.fn<() => Promise<unknown>>().mockResolvedValue({
                id: 1n,
                tokenHash: 'unused',
                userId: 1n,
                expiresAt: new Date(Date.now() + 60_000),
                user: { id: 1n, nickname: 'ilya' },
            }),
            deleteMany: jest.fn<() => Promise<{ count: number }>>().mockResolvedValue({ count: 0 }),
        },
    };

    const mockMinioService = {
        ensureBucket: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
        upload: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
        getSignedUrl: jest
            .fn<() => Promise<string>>()
            .mockResolvedValue('http://mock-signed-url'),
        delete: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
        deleteMultiple: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };

    beforeEach(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(PrismaService)
            .useValue(mockPrismaService)
            .overrideProvider(MinioService)
            .useValue(mockMinioService)
            .compile();

        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api');
        app.use(cookieParser());
        await app.init();
    });

    it('GET /api/transfers returns 200', () => {
        return request(app.getHttpServer())
            .get('/api/transfers')
            .set('Cookie', SESSION_COOKIE)
            .expect(200);
    });

    it('GET /api/transfers accepts supported query params', () => {
        return request(app.getHttpServer())
            .get('/api/transfers')
            .set('Cookie', SESSION_COOKIE)
            .query({
                page: '1',
                limit: '10',
                sortBy: 'createdAt',
                order: 'desc',
                q: 'test',
            })
            .expect(200);
    });

    it('GET /api/avia-transfers returns 200', () => {
        return request(app.getHttpServer())
            .get('/api/avia-transfers')
            .set('Cookie', SESSION_COOKIE)
            .expect(200);
    });

    it('GET /api/avia-transfers accepts supported query params', () => {
        return request(app.getHttpServer())
            .get('/api/avia-transfers')
            .set('Cookie', SESSION_COOKIE)
            .query({
                page: '1',
                limit: '10',
                sortBy: 'departedAt',
                order: 'desc',
                q: 'test',
            })
            .expect(200);
    });

    const buildTransferFixture = (overrides: Record<string, unknown> = {}): Record<string, unknown> => {
        const receiver = { id: 10n, name: 'ГМРЗ' };
        const actDate = new Date('2026-01-01T00:00:00.000Z');

        return {
            id: 5n,
            price: 1000,
            cargo: 'Тест',
            actDate,
            createdAt: actDate,
            shippedAt: null,
            declarationDate: null,
            container: null,
            transporter: null,
            receiver: null,
            transporterRecord: {
                id: 1n,
                name: 'РЖД',
                type: 'Rail',
                paymentDelayDays: 30,
                delayRules: [],
            },
            receiverLinks: [{ receiver }],
            paymentDetails: {
                id: 1n,
                shares: [],
                payments: [],
            },
            ...overrides,
        };
    };

    it('GET /api/transfer-payment-details/:id returns paymentSummary and share status fields', async () => {
        mockPrismaService.transfer.findUnique.mockResolvedValueOnce(buildTransferFixture());

        const response = await request(app.getHttpServer())
            .get('/api/transfer-payment-details/5')
            .set('Cookie', SESSION_COOKIE)
            .expect(200);

        expect(response.body.paymentSummary).toEqual(
            expect.objectContaining({
                status: expect.any(String),
                remaining: expect.any(Number),
            }),
        );
        expect(response.body.shares[0]).toEqual(
            expect.objectContaining({
                delayDays: 30,
                isDelayException: false,
                status: expect.any(String),
                dueDate: expect.any(String),
            }),
        );
        expect(response.body.deletedPayments).toEqual([]);
        expect(response.body.paymentAlert).toEqual(
            expect.objectContaining({
                shouldShow: expect.any(Boolean),
                overdueReceivers: expect.any(Array),
            }),
        );
    });

    it('GET /api/transfers includes paymentSummary on items', async () => {
        mockPrismaService.transfer.findMany.mockResolvedValueOnce([buildTransferFixture()]);
        mockPrismaService.transfer.count.mockResolvedValueOnce(1);

        const response = await request(app.getHttpServer())
            .get('/api/transfers')
            .set('Cookie', SESSION_COOKIE)
            .expect(200);

        expect(response.body.items[0].paymentSummary).toEqual(
            expect.objectContaining({
                status: expect.any(String),
                remaining: 1000,
            }),
        );
        expect(response.body.items[0].paymentSummary.status).toEqual(expect.any(String));
    });

    it('DELETE payment soft-deletes and unlocks shares when last live payment is removed', async () => {
        const receiver = { id: 10n, name: 'ГМРЗ' };
        const livePayment = {
            id: 77n,
            receiverId: 10n,
            amount: 200,
            paidAt: new Date('2026-02-01T00:00:00.000Z'),
            createdAt: new Date('2026-02-01T00:00:00.000Z'),
            deletedAt: null,
            deletedComment: null,
            createdBy: { id: 1n, nickname: 'ilya' },
            deletedBy: null,
            receiver,
        };

        mockPrismaService.transfer.findUnique
            .mockResolvedValueOnce(buildTransferFixture({
                paymentDetails: {
                    id: 1n,
                    shares: [{ receiverId: 10n, amount: 1000, receiver }],
                    payments: [livePayment],
                },
            }))
            .mockResolvedValueOnce(buildTransferFixture({
                paymentDetails: {
                    id: 1n,
                    shares: [{ receiverId: 10n, amount: 1000, receiver }],
                    payments: [{
                        ...livePayment,
                        deletedAt: new Date('2026-02-02T00:00:00.000Z'),
                        deletedBy: { id: 1n, nickname: 'ilya' },
                        deletedComment: 'ошибка',
                    }],
                },
            }));

        const response = await request(app.getHttpServer())
            .delete('/api/transfer-payment-details/5/payments/77')
            .set('Cookie', SESSION_COOKIE)
            .send({ comment: 'ошибка' })
            .expect(200);

        expect(mockPrismaService.transferPayment.update).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { id: 77 },
                data: expect.objectContaining({
                    deletedComment: 'ошибка',
                    deletedById: 1n,
                }),
            }),
        );
        expect(response.body.payments).toEqual([]);
        expect(response.body.deletedPayments).toHaveLength(1);
        expect(response.body.sharesLocked).toBe(false);
    });

    it('POST restore rejects overpayment', async () => {
        const receiver = { id: 10n, name: 'ГМРЗ' };
        const deletedPayment = {
            id: 77n,
            receiverId: 10n,
            amount: 800,
            paidAt: new Date('2026-02-01T00:00:00.000Z'),
            createdAt: new Date('2026-02-01T00:00:00.000Z'),
            deletedAt: new Date('2026-02-02T00:00:00.000Z'),
            deletedComment: 'ошибка',
            createdBy: { id: 1n, nickname: 'ilya' },
            deletedBy: { id: 1n, nickname: 'ilya' },
            receiver,
        };
        const otherLivePayment = {
            id: 88n,
            receiverId: 10n,
            amount: 400,
            paidAt: new Date('2026-02-03T00:00:00.000Z'),
            createdAt: new Date('2026-02-03T00:00:00.000Z'),
            deletedAt: null,
            deletedComment: null,
            createdBy: { id: 1n, nickname: 'ilya' },
            deletedBy: null,
            receiver,
        };

        mockPrismaService.transfer.findUnique.mockResolvedValueOnce(buildTransferFixture({
            paymentDetails: {
                id: 1n,
                shares: [{ receiverId: 10n, amount: 1000, receiver }],
                payments: [deletedPayment, otherLivePayment],
            },
        }));

        const response = await request(app.getHttpServer())
            .post('/api/transfer-payment-details/5/payments/77/restore')
            .set('Cookie', SESSION_COOKIE)
            .expect(400);

        expect(response.body.message).toEqual(
            expect.stringContaining('превысит долю'),
        );
    });

    it('POST restore brings payment back when within share', async () => {
        const receiver = { id: 10n, name: 'ГМРЗ' };
        const deletedPayment = {
            id: 77n,
            receiverId: 10n,
            amount: 200,
            paidAt: new Date('2026-02-01T00:00:00.000Z'),
            createdAt: new Date('2026-02-01T00:00:00.000Z'),
            deletedAt: new Date('2026-02-02T00:00:00.000Z'),
            deletedComment: 'ошибка',
            createdBy: { id: 1n, nickname: 'ilya' },
            deletedBy: { id: 1n, nickname: 'ilya' },
            receiver,
        };

        mockPrismaService.transfer.findUnique
            .mockResolvedValueOnce(buildTransferFixture({
                paymentDetails: {
                    id: 1n,
                    shares: [{ receiverId: 10n, amount: 1000, receiver }],
                    payments: [deletedPayment],
                },
            }))
            .mockResolvedValueOnce(buildTransferFixture({
                paymentDetails: {
                    id: 1n,
                    shares: [{ receiverId: 10n, amount: 1000, receiver }],
                    payments: [{
                        ...deletedPayment,
                        deletedAt: null,
                        deletedBy: null,
                        deletedComment: null,
                    }],
                },
            }));

        const response = await request(app.getHttpServer())
            .post('/api/transfer-payment-details/5/payments/77/restore')
            .set('Cookie', SESSION_COOKIE)
            .expect(200);

        expect(mockPrismaService.transferPayment.update).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { id: 77 },
                data: {
                    deletedAt: null,
                    deletedById: null,
                    deletedComment: null,
                },
            }),
        );
        expect(response.body.payments).toHaveLength(1);
        expect(response.body.deletedPayments).toEqual([]);
        expect(response.body.sharesLocked).toBe(true);
    });

    afterEach(async () => {
        await app.close();
    });
});
