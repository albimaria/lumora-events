import type { PrismaMariaDb } from '@prisma/adapter-mariadb';

type PoolConfig = Exclude<ConstructorParameters<typeof PrismaMariaDb>[0], string>;

/**
 * MariaDB-driver options from DATABASE_URL, shared by the API and the seed script.
 *
 * Hosted databases (e.g. TiDB Cloud) are reached over the internet, so set
 * DATABASE_SSL=true for an encrypted connection with certificate checks.
 * DATABASE_CA_CERT is only needed for providers that use their own certificate
 * authority (PEM text; "\n" escapes are accepted).
 */
export function dbOptions(env: Record<string, string | undefined> = process.env): PoolConfig {
  const raw = env.DATABASE_URL;
  if (!raw) throw new Error('DATABASE_URL is not set');
  const url = new URL(raw);
  const tls = (env.DATABASE_SSL ?? '').toLowerCase() === 'true';
  const ca = (env.DATABASE_CA_CERT ?? '').replace(/\n/g, '\n').trim();
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ''),
    ...(tls ? { ssl: { rejectUnauthorized: true, ...(ca ? { ca } : {}) } } : {}),
  };
}
