import type { AuthMeResponse, AuthUser } from './auth.types';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../providers/prisma/prisma.service';
import { INVALID_CREDENTIALS_MESSAGE, SESSION_TTL_MS } from './auth.constants';
import { verifyPassword } from './password';
import { createSessionToken, hashSessionToken } from './session-token';

@Injectable()
export class AuthService {
    constructor(private readonly prisma: PrismaService) {}

    async login(nickname: string, password: string): Promise<{ user: AuthMeResponse; token: string }> {
        const user = await this.prisma.user.findUnique({
            where: { nickname },
        });

        if (user === null) {
            throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
        }

        const passwordMatches = await verifyPassword(user.passwordHash, password);
        if (!passwordMatches) {
            throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
        }

        const token = createSessionToken();
        await this.prisma.session.create({
            data: {
                tokenHash: hashSessionToken(token),
                userId: user.id,
                expiresAt: new Date(Date.now() + SESSION_TTL_MS),
            },
        });

        return {
            user: { nickname: user.nickname },
            token,
        };
    }

    async logout(token: string | undefined): Promise<void> {
        if (token === undefined || token.length === 0) {
            return;
        }

        await this.prisma.session.deleteMany({
            where: { tokenHash: hashSessionToken(token) },
        });
    }

    async findUserBySessionToken(token: string): Promise<AuthUser | null> {
        const session = await this.prisma.session.findUnique({
            where: { tokenHash: hashSessionToken(token) },
            include: { user: true },
        });

        if (session === null) {
            return null;
        }

        if (session.expiresAt.getTime() <= Date.now()) {
            await this.prisma.session.deleteMany({
                where: { id: session.id },
            });
            return null;
        }

        return {
            id: session.user.id,
            nickname: session.user.nickname,
        };
    }
}
