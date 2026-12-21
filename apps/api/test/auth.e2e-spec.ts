import type { INestApplication } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { afterEach, beforeAll, beforeEach, describe, it, jest } from '@jest/globals';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { hashPassword } from './../src/modules/auth/password';
import { hashSessionToken } from './../src/modules/auth/session-token';
import { MinioService } from './../src/providers/minio/minio.service';
import { PrismaService } from './../src/providers/prisma/prisma.service';

describe('Auth (e2e)', () => {
    let app: INestApplication;
    let passwordHash: string;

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
        user: {
            findUnique: jest.fn<() => Promise<unknown>>().mockResolvedValue(null),
        },
        session: {
            findUnique: jest.fn<() => Promise<unknown>>().mockResolvedValue(null),
            create: jest.fn<(args: unknown) => Promise<object>>().mockResolvedValue({}),
            deleteMany: jest.fn<() => Promise<{ count: number }>>().mockResolvedValue({ count: 0 }),
        },
        receiver: {
            findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
        },
        transporter: {
            findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
        },
        transferPaymentDetails: {
            findMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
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

    beforeAll(async () => {
        passwordHash = await hashPassword('correct-password');
    });

    beforeEach(async () => {
        mockPrismaService.user.findUnique.mockResolvedValue(null);
        mockPrismaService.session.findUnique.mockResolvedValue(null);
        mockPrismaService.session.create.mockResolvedValue({});
        mockPrismaService.session.deleteMany.mockResolvedValue({ count: 0 });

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
        app.useGlobalPipes(
            new ValidationPipe({
                transform: true,
                whitelist: true,
                forbidNonWhitelisted: true,
            }),
        );
        await app.init();
    });

    it('GET /api/health without a session returns 200', () => {
        return request(app.getHttpServer()).get('/api/health').expect(200).expect({ ok: true });
    });

    it('GET /api/transfers without a session returns 401', () => {
        return request(app.getHttpServer()).get('/api/transfers').expect(401);
    });

    it('GET /api/avia-transfers without a session returns 401', () => {
        return request(app.getHttpServer()).get('/api/avia-transfers').expect(401);
    });

    it('GET /api/receivers without a session returns 401', () => {
        return request(app.getHttpServer()).get('/api/receivers').expect(401);
    });

    it('GET /api/transporters without a session returns 401', () => {
        return request(app.getHttpServer()).get('/api/transporters').expect(401);
    });

    it('GET /api/transfer-payment-details without a session returns 401', () => {
        return request(app.getHttpServer()).get('/api/transfer-payment-details').expect(401);
    });

    it('POST /api/transfers without a session returns 401', () => {
        return request(app.getHttpServer()).post('/api/transfers').expect(401);
    });

    it('GET /api/auth/me without a session returns 401', () => {
        return request(app.getHttpServer()).get('/api/auth/me').expect(401);
    });

    it('POST /api/auth/login rejects unknown credentials with the same message', async () => {
        const response = await request(app.getHttpServer())
            .post('/api/auth/login')
            .send({ nickname: 'missing', password: 'wrong-password' })
            .expect(401);

        expect(response.body.message).toBe('Неверный ник или пароль');
    });

    it('POST /api/auth/login sets a session cookie and unlocks the API', async () => {
        mockPrismaService.user.findUnique.mockResolvedValue({
            id: 1n,
            nickname: 'ilya',
            passwordHash,
        });
        mockPrismaService.session.create.mockImplementation(async (args) => {
            const data = (args as { data: { tokenHash: string; userId: bigint; expiresAt: Date } }).data;
            mockPrismaService.session.findUnique.mockResolvedValue({
                id: 10n,
                tokenHash: data.tokenHash,
                userId: data.userId,
                expiresAt: data.expiresAt,
                user: { id: 1n, nickname: 'ilya' },
            });
            return data;
        });

        const loginResponse = await request(app.getHttpServer())
            .post('/api/auth/login')
            .send({ nickname: 'ilya', password: 'correct-password' })
            .expect(200);

        expect(loginResponse.body).toEqual({ nickname: 'ilya' });
        const cookie = loginResponse.headers['set-cookie'];
        expect(cookie).toBeDefined();

        await request(app.getHttpServer())
            .get('/api/auth/me')
            .set('Cookie', cookie)
            .expect(200)
            .expect({ nickname: 'ilya' });

        await request(app.getHttpServer())
            .get('/api/transfers')
            .set('Cookie', cookie)
            .expect(200);
    });

    it('GET /api/auth/me rejects an unknown session cookie', async () => {
        await request(app.getHttpServer())
            .get('/api/auth/me')
            .set('Cookie', 'sid=not-a-real-token')
            .expect(401);

        expect(mockPrismaService.session.findUnique).toHaveBeenCalledWith({
            where: { tokenHash: hashSessionToken('not-a-real-token') },
            include: { user: true },
        });
    });

    afterEach(async () => {
        await app.close();
    });
});
