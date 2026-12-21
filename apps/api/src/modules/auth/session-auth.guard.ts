import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY, SESSION_COOKIE_NAME } from './auth.constants';
import { AuthService } from './auth.service';

@Injectable()
export class SessionAuthGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly authService: AuthService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (isPublic) {
            return true;
        }

        const request = context.switchToHttp().getRequest<Request>();
        const token = request.cookies?.[SESSION_COOKIE_NAME];

        if (typeof token !== 'string' || token.length === 0) {
            throw new UnauthorizedException();
        }

        const user = await this.authService.findUserBySessionToken(token);
        if (user === null) {
            throw new UnauthorizedException();
        }

        request.user = user;
        return true;
    }
}
