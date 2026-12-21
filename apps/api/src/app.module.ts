import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './modules/auth/auth.module';
import { AviaTransfersModule } from './modules/avia-transfers/avia-transfers.module';
import { HealthModule } from './modules/health/health.module';
import { ReceiversModule } from './modules/receivers/receivers.module';
import { TransferPaymentDetailsModule } from './modules/transfer-payment-details/transfer-payment-details.module';
import { TransfersModule } from './modules/transfers/transfers.module';
import { TransportersModule } from './modules/transporters/transporters.module';
import { MinioModule } from './providers/minio/minio.module';
import { PrismaModule } from './providers/prisma/prisma.module';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        ThrottlerModule.forRoot([
            {
                ttl: 60_000,
                limit: 5,
            },
        ]),
        PrismaModule,
        MinioModule,
        AuthModule,
        HealthModule,
        AviaTransfersModule,
        ReceiversModule,
        TransportersModule,
        TransfersModule,
        TransferPaymentDetailsModule,
    ],
})
export class AppModule {}
