import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class QueryTransferPaymentDetailsDto {
    @IsOptional()
    @IsIn(['unpaid', 'overdue', 'paid', 'all'])
    status?: 'unpaid' | 'overdue' | 'paid' | 'all';

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    receiverId?: number;

    @IsOptional()
    @IsString()
    q?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit?: number;
}
