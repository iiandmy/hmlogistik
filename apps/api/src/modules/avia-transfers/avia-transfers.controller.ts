import type { Buffer } from 'node:buffer';
import type { UploadedFile } from '../files/interfaces/transfer-file-response.interface';
import type {
    AviaTransferResponse,
    PaginatedAviaTransfersResponse,
} from './interfaces/avia-transfer-response.interface';
import {
    Body,
    Controller,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    Query,
    UploadedFiles,
    UseInterceptors,
    ValidationPipe,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { ParseMultipartBodyPipe } from '../../common/pipes/parse-multipart-body.pipe';
import { AviaTransfersService } from './avia-transfers.service';
import { CreateAviaTransferDto } from './dto/create-avia-transfer.dto';
import { QueryAviaTransfersDto } from './dto/query-avia-transfers.dto';
import { UpdateAviaTransferDto } from './dto/update-avia-transfer.dto';

interface MulterFile {
    buffer: Buffer;
    originalname: string;
    mimetype: string;
    size: number;
}

function multerFilesToUploadedFiles(files: MulterFile[]): UploadedFile[] {
    return files.map(file => ({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
    }));
}

const aviaTransferFilesInterceptor = AnyFilesInterceptor({
    defParamCharset: 'utf8',
    limits: {
        fileSize: 20 * 1024 * 1024,
        files: 10,
    },
});

@Controller('avia-transfers')
export class AviaTransfersController {
    constructor(private readonly aviaTransfersService: AviaTransfersService) {}

    @Get()
    async findAll(
        @Query(
            new ValidationPipe({
                transform: true,
                whitelist: true,
                forbidNonWhitelisted: true,
            }),
        )
        query: QueryAviaTransfersDto,
    ): Promise<PaginatedAviaTransfersResponse> {
        return this.aviaTransfersService.findAll(query);
    }

    @Get(':id')
    async findById(@Param('id', ParseIntPipe) id: number): Promise<AviaTransferResponse> {
        return this.aviaTransfersService.findById(id);
    }

    @Post()
    @UseInterceptors(aviaTransferFilesInterceptor)
    async createMultipart(
        @UploadedFiles() multerFiles: MulterFile[],
        @Body(new ParseMultipartBodyPipe(CreateAviaTransferDto))
        { dto }: { dto: CreateAviaTransferDto; removedFileIds: number[] },
    ): Promise<null> {
        const files = multerFilesToUploadedFiles(multerFiles);
        await this.aviaTransfersService.create(dto, files);
        return null;
    }

    @Patch(':id')
    @UseInterceptors(aviaTransferFilesInterceptor)
    async updateMultipart(
        @Param('id', ParseIntPipe) id: number,
        @UploadedFiles() multerFiles: MulterFile[],
        @Body(new ParseMultipartBodyPipe(UpdateAviaTransferDto))
        {
            dto,
            removedFileIds,
        }: { dto: UpdateAviaTransferDto; removedFileIds: number[] },
    ): Promise<null> {
        const files = multerFilesToUploadedFiles(multerFiles);
        await this.aviaTransfersService.update(id, dto, files, removedFileIds);
        return null;
    }
}
