import type { ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthUser } from './auth.types';
import { createParamDecorator, UnauthorizedException } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
    (_data: unknown, context: ExecutionContext): AuthUser => {
        const request = context.switchToHttp().getRequest<Request>();
        const user = request.user;

        if (!user) {
            throw new UnauthorizedException();
        }

        return user;
    },
);
