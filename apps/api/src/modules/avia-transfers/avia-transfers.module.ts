import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module';
import { AviaTransfersController } from './avia-transfers.controller';
import { AviaTransfersService } from './avia-transfers.service';

@Module({
    imports: [FilesModule],
    controllers: [AviaTransfersController],
    providers: [AviaTransfersService],
})
export class AviaTransfersModule {}
