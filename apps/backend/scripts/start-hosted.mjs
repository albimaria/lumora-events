#!/usr/bin/env node
// Start command for hosting platforms without a separate release step (e.g. Render free):
// 1. apply pending migrations (`prisma migrate deploy`: only adds changes, never resets)
// 2. seed starter content, but only until one seed run has completed (`--if-empty`)
// 3. start the API.
// TLS databases: DATABASE_SSL=true (+ DATABASE_CA_CERT for providers with their own CA).
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const apiDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const bin = (name) => join(apiDir, 'node_modules', '.bin', process.platform === 'win32' ? `${name}.cmd` : name);
const run = (label, cmd, args, env = process.env) => {
  console.log(`[start] ${label}`);
  const r = spawnSync(cmd, args, { cwd: apiDir, stdio: 'inherit', shell: process.platform === 'win32', env });
  if (r.status !== 0) {
    console.error(`[start] ${label} failed; not starting the API.`);
    process.exit(r.status ?? 1);
  }
};

const raw = process.env.DATABASE_URL;
if (!raw) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

// Prisma's migration engine takes TLS settings as URL parameters.
const url = new URL(raw);
for (const key of ['ssl-mode', 'sslmode', 'ssl']) url.searchParams.delete(key);
if ((process.env.DATABASE_SSL ?? '').toLowerCase() === 'true') {
  const ca = (process.env.DATABASE_CA_CERT ?? '').replace(/\n/g, '\n').trim();
  if (ca) {
    const caPath = join(tmpdir(), 'lumora-db-ca.pem');
    writeFileSync(caPath, `${ca}\n`, { mode: 0o600 });
    url.searchParams.set('sslcert', caPath);
  }
  url.searchParams.set('sslaccept', 'strict');
}

run(`applying migrations to ${url.hostname}:${url.port || 3306}${url.pathname}`, bin('prisma'), ['migrate', 'deploy'], { ...process.env, DATABASE_URL: url.toString() });
run('seeding starter content (first start only)', bin('tsx'), ['prisma/seed.ts', '--if-empty']);

console.log('[start] starting Lumora API');
await import(pathToFileURL(join(apiDir, 'dist', 'main.js')).href);
