import { registerAs } from '@nestjs/config';

function readMinioCredential(value: string | undefined, fallback: string): string {
    if (process.env.NODE_ENV === 'production') {
        if (value === undefined || value.length === 0 || value === 'minioadmin') {
            throw new Error('MinIO credentials must be set in production');
        }

        return value;
    }

    return value ?? fallback;
}

export default registerAs('minio', () => ({
    endpoint: process.env.MINIO_ENDPOINT ?? 'localhost',
    port: process.env.MINIO_PORT ? Number(process.env.MINIO_PORT) : 9000,
    accessKey: readMinioCredential(process.env.MINIO_ACCESS_KEY, 'minioadmin'),
    secretKey: readMinioCredential(process.env.MINIO_SECRET_KEY, 'minioadmin'),
    bucket: process.env.MINIO_BUCKET ?? 'transfer-files',
    publicUrl: process.env.MINIO_PUBLIC_URL,
    useSSL: process.env.MINIO_USE_SSL === 'true',
}));
