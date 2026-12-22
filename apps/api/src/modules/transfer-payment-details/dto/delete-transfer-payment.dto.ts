import { IsOptional, IsString, MaxLength } from 'class-validator';

export class DeleteTransferPaymentDto {
    @IsOptional()
    @IsString()
    @MaxLength(500)
    comment?: string;
}
