/**
 * End-to-end API tests against the real MySQL database from .env.
 *
 * Safety: these tests never reset, drop or truncate anything. Every record they
 * create carries a unique `e2e-<timestamp>` marker and is deleted through the API
 * in afterAll, so the demo content is left untouched.
 */
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/setup-app.js';

const CSRF = { 'X-Requested-With': 'lumora' };
const RUN = `e2e-${Date.now()}`;
const ADMIN = { email: process.env.SEED_ADMIN_EMAIL ?? 'admin@lumora.local', password: process.env.SEED_ADMIN_PASSWORD ?? 'Lumora@Admin2026' };

// A genuine WebP from the site's own assets, plus synthetic files with real signatures.
const WEBP = readFileSync(resolve(import.meta.dirname, '../../frontend/public/images/events/seaside-ceremony.webp'));
const jpegOfSize = (bytes: number) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]), Buffer.alloc(bytes - 12)]);
const mp4OfSize = (bytes: number) => Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from('ftypisom'), Buffer.alloc(bytes - 12)]);
const MB = 1024 * 1024;

describe('Lumora API (e2e)', () => {
  let app: INestApplication;
  let cookie: string[];
  const cleanup: string[] = []; // admin URLs to DELETE afterwards

  const http = () => request(app.getHttpServer());
  const admin = (method: 'get' | 'post' | 'patch' | 'delete', url: string) => http()[method](`/api/v1${url}`).set('Cookie', cookie).set(CSRF);

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    setupApp(app, 'http://localhost:3000');
    await app.init();

    const res = await http().post('/api/v1/auth/login').set(CSRF).send(ADMIN).expect(200);
    cookie = res.get('Set-Cookie') ?? [];
  }, 60_000);

  afterAll(async () => {
    for (const url of cleanup.reverse()) await admin('delete', url).catch(() => undefined);
    await app?.close();
  });

  describe('auth & access control', () => {
    it('sets an HTTP-only, SameSite session cookie on login', () => {
      const c = cookie.find((x) => x.startsWith('lumora_session='));
      expect(c).toBeDefined();
      expect(c).toMatch(/HttpOnly/i);
      expect(c).toMatch(/SameSite=Lax/i);
    });

    it('rejects a wrong password with a generic message', async () => {
      const res = await http().post('/api/v1/auth/login').set(CSRF).send({ email: ADMIN.email, password: 'Wrong-password-1!' }).expect(401);
      expect(JSON.stringify(res.body)).not.toMatch(/password hash|stack/i);
    });

    it('blocks admin routes without a session', async () => {
      await http().get('/api/v1/admin/overview').expect(401);
      await http().post('/api/v1/admin/blogs').set(CSRF).send({}).expect(401);
    });

    it('blocks writes without the CSRF header', async () => {
      await http().post('/api/v1/auth/login').send(ADMIN).expect(403);
      await http().post('/api/v1/admin/events').set('Cookie', cookie).send({}).expect(403);
    });

    it('returns the current admin without the password hash', async () => {
      const res = await admin('get', '/auth/me').expect(200);
      expect(res.body.email).toBe(ADMIN.email);
      expect(res.body).not.toHaveProperty('passwordHash');
    });
  });

  describe('gallery', () => {
    let itemId: string;

    it('uploads a valid image as published and shows it publicly', async () => {
      const res = await admin('post', '/admin/gallery')
        .field('type', 'IMAGE').field('title', `${RUN} seaside`).field('altText', 'Couple exchanging vows on a beach at dusk').field('status', 'PUBLISHED')
        .attach('file', WEBP, { filename: 'seaside.webp', contentType: 'image/webp' })
        .expect(201);
      itemId = res.body.id;
      cleanup.push(`/admin/gallery/${itemId}`);
      expect(res.body.url).toMatch(/\.webp$/);
      expect(res.body.width).toBeGreaterThan(0);

      const pub = await http().get('/api/v1/gallery?limit=50').expect(200);
      expect(pub.body.data.some((i: { id: string }) => i.id === itemId)).toBe(true);
    });

    it('hides an item from the public gallery once unpublished', async () => {
      await admin('patch', `/admin/gallery/${itemId}`).field('status', 'DRAFT').expect(200);
      const pub = await http().get('/api/v1/gallery?limit=50').expect(200);
      expect(pub.body.data.some((i: { id: string }) => i.id === itemId)).toBe(false);
      await http().get(`/api/v1/gallery/${itemId}`).expect(404);
    });

    it('requires alt text for images', async () => {
      const res = await admin('post', '/admin/gallery').field('type', 'IMAGE').field('title', `${RUN} no alt`)
        .attach('file', WEBP, { filename: 'x.webp', contentType: 'image/webp' }).expect(400);
      expect(res.body.message).toMatch(/Alt text is required/);
    });

    it('rejects an image larger than 3 MB with 413', async () => {
      const res = await admin('post', '/admin/gallery').field('type', 'IMAGE').field('title', `${RUN} big`).field('altText', 'A very large test image')
        .attach('file', jpegOfSize(3 * MB + 1024), { filename: 'big.jpg', contentType: 'image/jpeg' }).expect(413);
      expect(res.body.message).toMatch(/Images must be 3 MB or less/);
    });

    it('rejects a video larger than 16 MB with 413', async () => {
      const res = await admin('post', '/admin/uploads/video')
        .attach('file', mp4OfSize(16 * MB + 1024), { filename: 'big.mp4', contentType: 'video/mp4' }).expect(413);
      expect(res.body.message).toMatch(/Videos must be 16 MB or less/);
    });

    it('accepts a video under 16 MB', async () => {
      const res = await admin('post', '/admin/gallery').field('type', 'VIDEO').field('title', `${RUN} clip`)
        .attach('file', mp4OfSize(1 * MB), { filename: 'clip.mp4', contentType: 'video/mp4' }).expect(201);
      cleanup.push(`/admin/gallery/${res.body.id}`);
      expect(res.body.type).toBe('VIDEO');
    });

    it('rejects a disguised non-image file', async () => {
      await admin('post', '/admin/uploads/image')
        .attach('file', Buffer.from('<?php echo "pwned"; ?>'.padEnd(64)), { filename: 'evil.png', contentType: 'image/png' }).expect(400);
    });
  });

  describe('blog', () => {
    const slug = `${RUN}-post`;
    let blogId: string;
    const base = {
      title: `E2E post ${RUN}`, slug, authorName: 'QA Bot',
      excerpt: 'A short description used on the blog card for the automated test run.',
      content: '<h2>Intro</h2><p>Safe text<script>alert(1)</script></p>',
      featuredImageAlt: 'Test image', metaTitle: 'E2E meta title for the test post', status: 'DRAFT',
    };

    it('creates a draft that is not public and sanitises content', async () => {
      const res = await admin('post', '/admin/blogs').send(base).expect(201);
      blogId = res.body.id;
      cleanup.push(`/admin/blogs/${blogId}`);
      expect(res.body.content).not.toContain('<script');
      await http().get(`/api/v1/blogs/${slug}`).expect(404);
    });

    it('rejects a duplicate slug with 409', async () => {
      await admin('post', '/admin/blogs').send({ ...base, title: 'Another title here' }).expect(409);
    });

    it('validates required fields', async () => {
      const res = await admin('post', '/admin/blogs').send({ title: 'x' }).expect(400);
      expect(Array.isArray(res.body.message)).toBe(true);
    });

    it('publishes and appears in the public list and detail', async () => {
      await admin('patch', `/admin/blogs/${blogId}`).send({ status: 'PUBLISHED' }).expect(200);
      const detail = await http().get(`/api/v1/blogs/${slug}`).expect(200);
      expect(detail.body.blog.title).toBe(base.title);
      const list = await http().get(`/api/v1/blogs?q=${RUN}`).expect(200);
      expect(list.body.data.map((b: { slug: string }) => b.slug)).toContain(slug);
    });

    it('redirects the old slug after a rename', async () => {
      await admin('patch', `/admin/blogs/${blogId}`).send({ slug: `${slug}-v2` }).expect(200);
      const old = await http().get(`/api/v1/blogs/${slug}`).expect(200);
      expect(old.body).toEqual({ redirectTo: `${slug}-v2` });
    });

    it('refuses to schedule in the past', async () => {
      await admin('patch', `/admin/blogs/${blogId}`).send({ status: 'SCHEDULED', publishedAt: '2020-01-01T00:00:00Z' }).expect(400);
    });
  });

  describe('live updates', () => {
    const version = async () => (await http().get('/api/v1/updates').expect(200)).body.version as string;

    it('changes the public content version after an admin save, not after public traffic', async () => {
      const before = await version();
      await http().get('/api/v1/gallery').expect(200);
      expect(await version()).toBe(before);

      // Re-save the Home SEO entry with its current values: no data changes, but it is an admin write.
      const seo = (await http().get('/api/v1/seo/home').expect(200)).body;
      await new Promise((r) => setTimeout(r, 5));
      await admin('patch', '/admin/seo/home').send({ metaTitle: seo.metaTitle, metaDescription: seo.metaDescription, ogImageUrl: seo.ogImageUrl ?? undefined, noIndex: seo.noIndex }).expect(200);
      expect(await version()).not.toBe(before);
    });
  });

  describe('contact form', () => {
    it('stores a valid message and lists it for admins', async () => {
      await http().post('/api/v1/contact').set(CSRF)
        .send({ name: 'E2E Tester', email: 'e2e@example.com', subject: RUN, message: 'Hello from the automated test suite.' }).expect(201);
      const res = await admin('get', `/admin/contact?q=${RUN}`).expect(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0]).not.toHaveProperty('ipHash');
      cleanup.push(`/admin/contact/${res.body.data[0].id}`);
    });

    it('silently drops honeypot submissions', async () => {
      await http().post('/api/v1/contact').set(CSRF)
        .send({ name: 'Bot', email: 'bot@example.com', subject: `${RUN}-bot`, message: 'Buy now buy now buy now', website: 'http://spam.example' }).expect(201);
      const res = await admin('get', `/admin/contact?q=${RUN}-bot`).expect(200);
      expect(res.body.data).toHaveLength(0);
    });

    it('returns one friendly error per invalid field', async () => {
      const res = await http().post('/api/v1/contact').set(CSRF).send({ name: '', email: 'bad', subject: '', message: 'short' }).expect(400);
      expect(res.body.message).toEqual(expect.arrayContaining(['Please enter your name', 'Enter a valid email address']));
      expect(res.body.message).toHaveLength(4);
    });

    it('rejects unknown properties', async () => {
      await http().post('/api/v1/contact').set(CSRF)
        .send({ name: 'Ann', email: 'a@example.com', subject: 'Hi there', message: 'A perfectly fine message', isRead: true }).expect(400);
    });
  });
});
