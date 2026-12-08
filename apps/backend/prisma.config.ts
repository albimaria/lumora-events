import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  // Only commands that talk to the database need DATABASE_URL; `prisma generate` works without it.
  datasource: {
    url: process.env.DATABASE_URL ?? '',
  },
});
