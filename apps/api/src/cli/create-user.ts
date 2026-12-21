import { PrismaClient } from '@hmlogistik/database';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from '../modules/auth/password';

interface CreateUserArgs {
    nickname: string;
    password: string;
}

function readArg(args: string[], name: string): string | undefined {
    const index = args.indexOf(name);
    if (index === -1) {
        return undefined;
    }

    return args[index + 1];
}

function parseArgs(argv: string[]): CreateUserArgs {
    const nickname = readArg(argv, '--nickname')?.trim();
    const password = readArg(argv, '--password');

    if (nickname === undefined || nickname.length === 0) {
        throw new Error('Нужен --nickname');
    }

    if (password === undefined || password.length < 8) {
        throw new Error('Нужен --password длиной от 8 символов');
    }

    return { nickname, password };
}

async function main(): Promise<void> {
    const { nickname, password } = parseArgs(process.argv.slice(2));
    const connectionString = process.env.DATABASE_URL;

    if (connectionString === undefined || connectionString.length === 0) {
        throw new Error('DATABASE_URL не задан');
    }

    const prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString }),
    });

    try {
        await prisma.$connect();

        const existing = await prisma.user.findUnique({
            where: { nickname },
        });

        if (existing !== null) {
            throw new Error(`Ник ${nickname} уже занят`);
        }

        await prisma.user.create({
            data: {
                nickname,
                passwordHash: await hashPassword(password),
            },
        });

        process.stdout.write(`Пользователь ${nickname} создан\n`);
    }
    finally {
        await prisma.$disconnect();
    }
}

void main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Не удалось создать пользователя';
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
});
