// One-off: shrink the downloaded stock photos into web-ready WebP files.
import { readdir, mkdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(join(process.argv[2], 'package.json'));
const sharp = require('sharp');
const src = join(process.argv[2], 'public/images/stock');
const out = join(process.argv[2], 'public/images/events');
await mkdir(out, { recursive: true });
for (const f of await readdir(src)) {
  if (!f.endsWith('.jpg')) continue;
  const name = f.replace('.jpg', '.webp');
  const info = await sharp(join(src, f)).rotate().resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(out, name));
  console.log(name, info.width + 'x' + info.height, Math.round(info.size / 1024) + 'KB');
  await unlink(join(src, f));
}
