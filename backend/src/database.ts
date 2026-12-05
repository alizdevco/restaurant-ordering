import 'reflect-metadata';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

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
}

