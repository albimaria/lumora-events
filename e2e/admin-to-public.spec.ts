import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { resolve } from 'node:path';

/**
 * Admin login → upload & publish a gallery image → see it in the public gallery →
 * create & publish a blog post → see it in the listing and on its detail page with SEO tags.
 * Everything created is tagged with RUN and deleted at the end (no database resets).
 */
const RUN = `pw-${Date.now()}`;
const IMAGE = resolve(__dirname, '../apps/frontend/public/images/events/floral-arch-aisle.webp');
const ADMIN = { email: process.env.SEED_ADMIN_EMAIL ?? 'admin@lumora.local', password: process.env.SEED_ADMIN_PASSWORD ?? 'Lumora@Admin2026' };
const created: string[] = [];

async function login(page: Page) {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(ADMIN.email);
  await page.getByLabel('Password', { exact: true }).fill(ADMIN.password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 60_000 }); // first dev compile of /admin can be slow
}

test.describe.serial('admin to public website', () => {
  let page: Page;
  let api: APIRequestContext;

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    await login(page);
    api = page.context().request; // shares the session cookie
  });

  test.afterAll(async () => {
    for (const url of created.reverse()) await api.delete(`/api/v1${url}`, { headers: { 'X-Requested-With': 'lumora' } }).catch(() => undefined);
    await page.close();
  });

  test('protects the dashboard from anonymous visitors', async ({ browser }) => {
    const anon = await browser.newPage();
    await anon.goto('/admin/gallery');
    await expect(anon).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fgallery/);
    await anon.close();
  });

  test('uploads and publishes a gallery image that appears publicly', async () => {
    await page.goto('/admin/gallery?upload=1');
    await page.getByLabel('Choose image or video files').setInputFiles(IMAGE);
    await page.getByLabel(/Image title/).fill(`${RUN} floral arch`);
    await page.getByLabel(/Alt text/).fill(`${RUN} floral arch framing a beach wedding aisle`);
    await page.getByLabel('Publication status').selectOption('PUBLISHED');

    const response = page.waitForResponse((r) => r.url().endsWith('/api/v1/admin/gallery') && r.request().method() === 'POST');
    await page.getByRole('button', { name: /upload 1 file/i }).click();
    const item = await (await response).json();
    expect(item.status).toBe('PUBLISHED');
    created.push(`/admin/gallery/${item.id}`);
    await expect(page.getByText('Uploaded and published.')).toBeVisible();

    await page.goto('/gallery');
    await expect(page.getByRole('img', { name: `${RUN} floral arch framing a beach wedding aisle` })).toBeVisible();
  });

  test('creates and publishes a blog post visible on the blog', async () => {
    const title = `Planning a beach wedding ${RUN}`;
    await page.goto('/admin/blog/new');
    await page.getByLabel('Blog title').fill(title);
    await page.getByLabel('Author name').fill('Playwright');
    await page.getByLabel('Short description').fill('An automated test post about planning a calm, beautiful beach wedding.');
    await page.locator('.tiptap').click();
    await page.keyboard.type('Beach weddings need wind-proof decor, shade for guests and a covered backup plan for the evening.');
    await page.getByLabel('Meta title').fill(`Beach wedding planning guide ${RUN}`);
    await page.getByLabel('Meta description').fill('How to plan a beach wedding: decor that survives the wind, guest comfort and a backup plan.');

    const upload = page.waitForResponse((r) => r.url().endsWith('/api/v1/admin/uploads/image') && r.status() === 201);
    await page.locator('#b-featuredImageId').setInputFiles(IMAGE);
    await upload;
    await expect(page.getByRole('button', { name: 'Replace' }).first()).toBeAttached();
    await page.getByLabel('Featured image alt text').fill('Floral arch on a beach at sunset');

    const response = page.waitForResponse((r) => r.url().endsWith('/api/v1/admin/blogs') && r.request().method() === 'POST');
    await page.getByRole('button', { name: /publish now/i }).click();
    const blog = await (await response).json();
    created.push(`/admin/blogs/${blog.id}`);
    expect(blog.status).toBe('PUBLISHED');
    await expect(page).toHaveURL(new RegExp(`/admin/blog/${blog.id}$`));

    // Public listing card: title, author, Read More.
    await page.goto('/blog');
    const card = page.locator('article', { hasText: title });
    await expect(card).toBeVisible();
    await expect(card.getByText('By Playwright')).toBeVisible();
    await card.getByRole('link', { name: /read more/i }).click();

    // Detail page with SEO metadata.
    await expect(page).toHaveURL(new RegExp(`/blog/${blog.slug}$`));
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(`Beach wedding planning guide ${RUN}`));
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /plan a beach wedding/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`/blog/${blog.slug}$`));
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
    const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(jsonLd.join(' ')).toContain('"BlogPosting"');
  });
});
