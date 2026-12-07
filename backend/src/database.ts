import 'reflect-metadata';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from './generated/prisma/client';

@Injectable()
export class Database extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is required');
    super({ adapter: new PrismaPg({ connectionString }) });
  }

  async onModuleInit() {
    const [result] = await this.$queryRaw<{ database: string }[]>`SELECT current_database() AS database`;
    Logger.log(`Connected to PostgreSQL database: ${result.database}`, 'Database');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async serial<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await this.$transaction(work, { isolationLevel: "Serializable" });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && attempt < 4) {
          // Raw SELECT ... FOR UPDATE reports the PostgreSQL SQLSTATE through P2010.
          const adapter = error.meta?.driverAdapterError as { cause?: { originalCode?: string } } | undefined;
          const sqlState = adapter?.cause?.originalCode ?? error.meta?.code;
          const retryableLock = error.code === "P2010" && (sqlState === "40001" || sqlState === "40P01");
          if (error.code === "P2034" || retryableLock) continue;
        }
        throw error;
      }
    }
  }
}

