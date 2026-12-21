import type { INestApplication } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { Buffer } from 'node:buffer';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { MinioService } from './../src/providers/minio/minio.service';
import { PrismaService } from './../src/providers/prisma/prisma.service';

const SESSION_COOKIE = 'sid=test-session-token';

const aviaTransferRow = {
    id: 1n,
    departedAt: null,
    invoiceNumber: '555-12345678',
    cargoSpaces: 2,
    volume: 1.5,
    weight: 10,
    usdRate: null,
    cnyRate: null,
    transporter: '',
    receiver: '',
    transporterId: 3n,
    transporterRecord: {
        id: 3n,
        name: 'Air Co',
        type: 'Avia',
    },
    receiverLinks: [
        {
            receiver: {
                id: 4n,
                name: 'Receiver',
            },
        },
    ],
};

describe('Avia transfer files (e2e)', () => {
    let app: INestApplication;

    const mockPrismaService = {
        $connect: jest.fn<() => Promise<void>>(),
        $disconnect: jest.fn<() => Promise<void>>(),
        $on: jest.fn(),
        $use: jest.fn(),
        $transaction: jest.fn(async (fn: (client: unknown) => Promise<unknown>) => fn(mockPrismaService)),
        transfer: {
            findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
            findUnique: jest.fn<() => Promise<null>>().mockResolvedValue(null),
            count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
        },
        aviaTransfer: {
            findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
            findUnique: jest.fn<() => Promise<unknown>>().mockResolvedValue(aviaTransferRow),
            create: jest.fn<() => Promise<{ id: bigint }>>().mockResolvedValue({ id: 1n }),
            update: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            delete: jest.fn<() => Promise<object>>().mockResolvedValue({}),
            count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
        },
        aviaTransferReceiver: {
            deleteMany: jest.fn<() => Promise<{ count: number }>>().mockResolvedValue({ count: 0 }),
            createMany: jest.fn<() => Promise<{ count: number }>>().mockResolvedValue({ count: 1 }),
        },
        transferFile: {
            findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
            count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
        },
        aviaTransferFile: {
            findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([
                {
                    id: 11n,
                    aviaTransferId: 1n,
                    storagePath: 'avia-transfers/1/file.pdf',
                    originalName: 'invoice.pdf',
                    mimeType: 'application/pdf',
                    sizeBytes: 1200n,
                    createdAt: new Date('2026-12-21T00:00:00.000Z'),
                },
            ]),
            createMany: jest.fn<() => Promise<{ count: number }>>().mockResolvedValue({ count: 1 }),
            deleteMany: jest.fn<() => Promise<{ count: number }>>().mockResolvedValue({ count: 1 }),
            count: jest.fn<() => Promise<number>>().mockResolvedValue(1),
        },
        transporter: {
            findUnique: jest.fn<() => Promise<{ type: string }>>().mockResolvedValue({ type: 'Avia' }),
        },
        receiver: {
            count: jest.fn<() => Promise<number>>().mockResolvedValue(1),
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
        upload: jest.fn<(buffer: Buffer, path: string, mimeType: string) => Promise<void>>().mockResolvedValue(undefined),
        getSignedUrl: jest.fn<(path: string, ttl: number) => Promise<string>>().mockResolvedValue('http://mock-signed-url'),
        delete: jest.fn<(path: string) => Promise<void>>().mockResolvedValue(undefined),
        deleteMultiple: jest.fn<(paths: string[]) => Promise<void>>().mockResolvedValue(undefined),
    };

    beforeEach(async () => {
        jest.clearAllMocks();
        mockPrismaService.aviaTransfer.findUnique.mockResolvedValue(aviaTransferRow);
        mockPrismaService.aviaTransfer.create.mockResolvedValue({ id: 1n });
        mockPrismaService.aviaTransferFile.findMany.mockResolvedValue([
            {
                id: 11n,
                aviaTransferId: 1n,
                storagePath: 'avia-transfers/1/file.pdf',
                originalName: 'invoice.pdf',
                mimeType: 'application/pdf',
                sizeBytes: 1200n,
                createdAt: new Date('2026-12-21T00:00:00.000Z'),
            },
        ]);
        mockPrismaService.aviaTransferFile.count.mockResolvedValue(1);
        mockPrismaService.transporter.findUnique.mockResolvedValue({ type: 'Avia' });
        mockPrismaService.receiver.count.mockResolvedValue(1);
        mockPrismaService.session.findUnique.mockResolvedValue({
            id: 1n,
            tokenHash: 'unused',
            userId: 1n,
            expiresAt: new Date(Date.now() + 60_000),
            user: { id: 1n, nickname: 'ilya' },
        });
        mockMinioService.getSignedUrl.mockResolvedValue('http://mock-signed-url');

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

    afterEach(async () => {
        await app.close();
    });

    it('GET /api/avia-transfers/:id returns attached files', async () => {
        const response = await request(app.getHttpServer())
            .get('/api/avia-transfers/1')
            .set('Cookie', SESSION_COOKIE)
            .expect(200);

        expect(response.body.files).toEqual([
            {
                id: 11,
                originalName: 'invoice.pdf',
                mimeType: 'application/pdf',
                sizeBytes: 1200,
                createdAt: '2026-12-21T00:00:00.000Z',
                downloadUrl: 'http://mock-signed-url',
            },
        ]);
    });

    it('POST /api/avia-transfers stores uploaded files', async () => {
        await request(app.getHttpServer())
            .post('/api/avia-transfers')
            .set('Cookie', SESSION_COOKIE)
            .field('payload', JSON.stringify({
                invoiceNumber: '555-12345678',
                cargoData: { cargoSpaces: 2, volume: 1.5, weight: 10 },
                transporterId: 3,
                receiverIds: [4],
            }))
            .attach('files', Buffer.from('%PDF-1.4'), {
                filename: 'invoice.pdf',
                contentType: 'application/pdf',
            })
            .expect(201);

        expect(mockMinioService.upload).toHaveBeenCalled();
        expect(mockPrismaService.aviaTransferFile.createMany).toHaveBeenCalled();
    });

    it('PATCH /api/avia-transfers/:id removes selected files', async () => {
        await request(app.getHttpServer())
            .patch('/api/avia-transfers/1')
            .set('Cookie', SESSION_COOKIE)
            .field('payload', JSON.stringify({ invoiceNumber: '555-12345678' }))
            .field('removedFileIds', JSON.stringify([11]))
            .expect(200);

        expect(mockPrismaService.aviaTransferFile.findMany).toHaveBeenCalled();
        expect(mockMinioService.deleteMultiple).toHaveBeenCalledWith(['avia-transfers/1/file.pdf']);
        expect(mockPrismaService.aviaTransferFile.deleteMany).toHaveBeenCalled();
    });
});
