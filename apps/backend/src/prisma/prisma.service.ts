import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client.js';
import { dbOptions } from './db-options.js';

/**
 * Single Prisma client for the whole app. Prisma 7 talks to MySQL through a
 * driver adapter; all queries are parameterised, which is our SQL-injection defence.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    super({
      adapter: new PrismaMariaDb({
        ...dbOptions({
          DATABASE_URL: config.getOrThrow<string>('DATABASE_URL'),
          DATABASE_SSL: config.get<string>('DATABASE_SSL'),
          DATABASE_CA_CERT: config.get<string>('DATABASE_CA_CERT'),
        }),
        connectionLimit: 10,
        // The driver's 1 s default connect timeout fails under CPU load (e.g. a dev build
        // running on the same machine). Allow time to connect and keep a few warm connections.
        connectTimeout: 10_000,
        acquireTimeout: 15_000,
        minimumIdle: 2,
        allowPublicKeyRetrieval: true,
      }),
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
