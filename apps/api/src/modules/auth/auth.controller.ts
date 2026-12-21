import type { Request, Response } from 'express';
import type { AuthMeResponse } from './auth.types';
import {
    Body,
    Controller,
    Get,
    HttpCode,
    Post,
    Req,
    Res,
    UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { SESSION_COOKIE_NAME } from './auth.constants';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from './public.decorator';
import { clearSessionCookie, setSessionCookie } from './session-cookie';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Public()
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    @Post('login')
    @HttpCode(200)
    async login(
        @Body() dto: LoginDto,
        @Res({ passthrough: true }) response: Response,
    ): Promise<AuthMeResponse> {
        const result = await this.authService.login(dto.nickname, dto.password);
        setSessionCookie(response, result.token);
        return result.user;
    }

    @Public()
    @Post('logout')
    @HttpCode(200)
    async logout(
        @Req() request: Request,
        @Res({ passthrough: true }) response: Response,
    ): Promise<{ ok: true }> {
        const token = request.cookies?.[SESSION_COOKIE_NAME];
        await this.authService.logout(typeof token === 'string' ? token : undefined);
        clearSessionCookie(response);
        return { ok: true };
    }

    @Get('me')
    me(@Req() request: Request): AuthMeResponse {
        return { nickname: request.user!.nickname };
    }
}
