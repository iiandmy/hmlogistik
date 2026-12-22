import type { AuthUser } from '../auth/auth.types';
import type {
    TransferPaymentDetailsResponse,
    TransferPaymentOverviewListResponse,
} from './interfaces/transfer-payment-details-response.interface';
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query, ValidationPipe } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { DeleteTransferPaymentDto } from './dto/delete-transfer-payment.dto';
import { QueryTransferPaymentDetailsDto } from './dto/query-transfer-payment-details.dto';
import { UpdateTransferPaymentDetailsDto } from './dto/update-transfer-payment-details.dto';
import { TransferPaymentDetailsService } from './transfer-payment-details.service';

@Controller('transfer-payment-details')
export class TransferPaymentDetailsController {
    constructor(
        private readonly transferPaymentDetailsService: TransferPaymentDetailsService,
    ) {}

    @Get()
    async findAll(
        @Query(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
        query: QueryTransferPaymentDetailsDto,
    ): Promise<TransferPaymentOverviewListResponse> {
        return this.transferPaymentDetailsService.findAll(query);
    }

    @Get(':transferId')
    async findByTransferId(
        @Param('transferId', ParseIntPipe) transferId: number,
    ): Promise<TransferPaymentDetailsResponse> {
        return this.transferPaymentDetailsService.getByTransferId(transferId);
    }

    @Patch(':transferId')
    async updateByTransferId(
        @Param('transferId', ParseIntPipe) transferId: number,
        @Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
        dto: UpdateTransferPaymentDetailsDto,
        @CurrentUser() user: AuthUser,
    ): Promise<TransferPaymentDetailsResponse> {
        return this.transferPaymentDetailsService.updateByTransferId(transferId, dto, user);
    }

    @Delete(':transferId/payments/:paymentId')
    async softDeletePayment(
        @Param('transferId', ParseIntPipe) transferId: number,
        @Param('paymentId', ParseIntPipe) paymentId: number,
        @Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
        dto: DeleteTransferPaymentDto,
        @CurrentUser() user: AuthUser,
    ): Promise<TransferPaymentDetailsResponse> {
        return this.transferPaymentDetailsService.softDeletePayment(
            transferId,
            paymentId,
            user,
            dto.comment,
        );
    }

    @Post(':transferId/payments/:paymentId/restore')
    @HttpCode(HttpStatus.OK)
    async restorePayment(
        @Param('transferId', ParseIntPipe) transferId: number,
        @Param('paymentId', ParseIntPipe) paymentId: number,
    ): Promise<TransferPaymentDetailsResponse> {
        return this.transferPaymentDetailsService.restorePayment(transferId, paymentId);
    }
}
