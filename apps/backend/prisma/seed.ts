/**
 * Seed for development and first hosted start. Safe to run repeatedly: it only creates what is missing and
 * never deletes or overwrites content an admin has edited.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { copyFile, mkdir, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { imageSize } from 'image-size';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { v2 as cloudinary } from 'cloudinary';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { dbOptions } from '../src/prisma/db-options.js';
import { blogSeeds } from './seed-data/blogs.js';
import { events, galleryCategories, gallerySeeds, seoPages, services, siteSettings } from './seed-data/content.js';

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb({ ...dbOptions(), allowPublicKeyRetrieval: true }),
});

// Hosted: starter photos go to Cloudinary (a free host's disk is wiped on redeploy).
const useCloudinary = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
if (useCloudinary) {
  cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
}

// Private marker (never returned by the settings API, which only exposes known keys).
const SEED_MARKER = '_seedCompletedAt';

const IMAGES = join(import.meta.dirname, '../../frontend/public/images/events');
const UPLOADS = join(process.cwd(), 'uploads');
const API = process.env.PUBLIC_API_URL ?? 'http://localhost:4000';
const slug = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');

type UploadResult = { public_id: string; secure_url: string; bytes: number; width?: number; height?: number };
type CloudinaryUtils = {
  build_upload_params(options: object): Record<string, unknown>;
  sign_request(params: Record<string, unknown>, options: object): Record<string, unknown>;
  api_url(action: string, options: object): string;
};

/**
 * Signed upload, built and signed exactly as `cloudinary.uploader.upload` does, but sent here so
 * that an error response can be read. (SDK 2.11 discards the body of a 403 and never exposes
 * headers.) One request, no retries. Logs never include the API key, secret, signature or the
 * signed parameters.
 */
async function signedUpload(file: string, options: { folder: string; public_id: string; resource_type: 'image'; overwrite: false }): Promise<UploadResult> {
  const utils = cloudinary.utils as unknown as CloudinaryUtils;
  const params = utils.sign_request(utils.build_upload_params(options), {});
  const form = new FormData();
  for (const [key, value] of Object.entries(params)) form.append(key, String(value));
  form.append('file', new Blob([readFileSync(join(IMAGES, file))], { type: 'image/webp' }), file);

  const res = await fetch(utils.api_url('upload', { resource_type: options.resource_type }), { method: 'POST', body: form });
  const text = await res.text();
  if (res.ok) return JSON.parse(text) as UploadResult;

  // Never echo credentials, even if the response happened to contain them.
  const secrets = [process.env.CLOUDINARY_API_KEY, process.env.CLOUDINARY_API_SECRET, String(params.signature ?? '')].filter((v): v is string => Boolean(v && v.length >= 4));
  const redact = (v: string) => secrets.reduce((out, x) => out.split(x).join('[redacted]'), v).slice(0, 500);
  let message = '';
  try {
    message = (JSON.parse(text) as { error?: { message?: string } }).error?.message ?? '';
  } catch {
    message = `non-JSON response: ${text}`;
  }
  const headers = [...res.headers.entries()].filter(([name]) => name === 'x-cld-error' || name.includes('request-id')).map(([name, value]) => `${name}=${redact(value)}`);
  throw new Error(
    `Cloudinary upload failed for starter image "${file}" (cloud "${process.env.CLOUDINARY_CLOUD_NAME}"): HTTP ${res.status} ${res.statusText}` +
      `; message: ${redact(message) || '(none)'}; headers: ${headers.join(', ') || '(none)'}`,
  );
}

async function mediaFromFile(file: string) {
  const publicId = `seed-${file}`;
  const existing = await prisma.mediaAsset.findFirst({ where: { publicId: { in: [publicId, `lumora/${publicId.replace(/\.webp$/, '')}`] } } });
  if (existing) return existing;
  const dim = imageSize(readFileSync(join(IMAGES, file)));
  if (useCloudinary) {
    const up = await signedUpload(file, { folder: 'lumora', public_id: publicId.replace(/\.webp$/, ''), resource_type: 'image', overwrite: false });
    return prisma.mediaAsset.create({
      data: {
        provider: 'CLOUDINARY', publicId: up.public_id, url: up.secure_url, mimeType: 'image/webp',
        sizeBytes: up.bytes, width: up.width ?? dim.width, height: up.height ?? dim.height, originalName: file,
      },
    });
  }
  await mkdir(UPLOADS, { recursive: true });
  await copyFile(join(IMAGES, file), join(UPLOADS, publicId));
  return prisma.mediaAsset.create({
    data: {
      provider: 'LOCAL',
      publicId,
      url: `${API}/uploads/${publicId}`,
      mimeType: 'image/webp',
      sizeBytes: (await stat(join(IMAGES, file))).size,
      width: dim.width,
      height: dim.height,
      originalName: file,
    },
  });
}

async function main() {
  // `--if-empty` (used on hosted start-up): seed only until one run has completed, so content
  // an admin later deletes never reappears after a restart. A run that fails part-way leaves
  // no marker and is simply resumed next time (every step skips what already exists).
  if (process.argv.includes('--if-empty') && (await prisma.siteSetting.findUnique({ where: { key: SEED_MARKER } }))) {
    console.log('Seed already completed earlier; skipping.');
    return;
  }

  // ---- Admin ----
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@lumora.local').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password.length < 10) throw new Error('Set SEED_ADMIN_PASSWORD (10+ characters) in .env');
  if (process.env.NODE_ENV === 'production' && password === 'Lumora@Admin2026') {
    throw new Error('Refusing to seed the demo password in production');
  }
  const admin = await prisma.admin.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: 'Studio Admin',
      role: 'SUPER_ADMIN',
      passwordHash: await bcrypt.hash(password, 12),
      mustChangePassword: process.env.NODE_ENV === 'production',
    },
  });
  console.log(`✔ admin ${admin.email}`);

  // ---- Settings & SEO ----
  for (const [key, value] of Object.entries(siteSettings)) {
    await prisma.siteSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }
  for (const [pageKey, s] of Object.entries(seoPages)) {
    await prisma.seoSetting.upsert({ where: { pageKey }, update: {}, create: { pageKey, ...s } });
  }
  console.log('✔ settings + SEO defaults');

  // ---- Services & events ----
  for (const [i, s] of services.entries()) {
    await prisma.service.upsert({
      where: { slug: slug(s.title) },
      update: {},
      create: {
        title: s.title, slug: slug(s.title), tagline: s.tagline, description: s.description, features: s.features,
        icon: s.icon, imageUrl: `/images/events/${s.image}`, imageAlt: s.imageAlt, sortOrder: i, status: 'PUBLISHED',
      },
    });
  }
  for (const [i, e] of events.entries()) {
    await prisma.event.upsert({
      where: { slug: slug(e.title) },
      update: {},
      create: {
        title: e.title, slug: slug(e.title), category: e.category, summary: e.summary, description: e.description,
        venue: e.venue, guestCount: e.guestCount, featured: e.featured, status: 'PUBLISHED',
        imageUrl: `/images/events/${e.image}`, imageAlt: e.imageAlt, sortOrder: i,
      },
    });
  }
  console.log(`✔ ${services.length} services, ${events.length} events`);

  // ---- Gallery ----
  const cats: Record<string, string> = {};
  for (const [i, name] of galleryCategories.entries()) {
    const c = await prisma.galleryCategory.upsert({
      where: { slug: slug(name) }, update: {}, create: { name, slug: slug(name), sortOrder: i },
    });
    cats[name] = c.id;
  }
  let g = 0;
  for (const [i, item] of gallerySeeds.entries()) {
    if (await prisma.galleryItem.findFirst({ where: { title: item.title } })) continue;
    const media = await mediaFromFile(item.file);
    await prisma.galleryItem.create({
      data: {
        type: 'IMAGE', title: item.title, altText: item.alt, caption: item.caption, categoryId: cats[item.category],
        mediaId: media.id, status: 'PUBLISHED', publishedAt: new Date(), sortOrder: i,
        seoTitle: `${item.title} | Lumora Events Gallery`.slice(0, 70), seoDescription: item.caption,
      },
    });
    g++;
  }
  console.log(`✔ gallery: ${g} new items`);

  // ---- Blog ----
  let b = 0;
  for (const post of blogSeeds) {
    if (await prisma.blog.findUnique({ where: { slug: post.slug } })) continue;
    const category = await prisma.blogCategory.upsert({
      where: { slug: slug(post.category) }, update: {}, create: { name: post.category, slug: slug(post.category) },
    });
    const media = await mediaFromFile(post.image);
    const words = post.content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    await prisma.blog.create({
      data: {
        title: post.title, slug: post.slug, authorName: post.authorName, excerpt: post.excerpt, content: post.content.trim(),
        metaTitle: post.metaTitle, metaDescription: post.metaDescription, focusKeyword: post.focusKeyword,
        ogTitle: post.title, ogDescription: post.excerpt,
        status: 'PUBLISHED', publishedAt: new Date(Date.now() - post.daysAgo * 86_400_000),
        readingMinutes: Math.max(1, Math.round(words / 220)),
        featuredImageId: media.id, featuredImageAlt: post.imageAlt, categoryId: category.id, createdById: admin.id,
        tags: {
          create: post.tags.map((name) => ({
            tag: { connectOrCreate: { where: { slug: slug(name) }, create: { name, slug: slug(name) } } },
          })),
        },
      },
    });
    b++;
  }
  console.log(`✔ blog: ${b} new posts`);

  const done = { value: new Date().toISOString() };
  await prisma.siteSetting.upsert({ where: { key: SEED_MARKER }, update: done, create: { key: SEED_MARKER, ...done } });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
