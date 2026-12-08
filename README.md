# Lumora Events: event management website and CMS

A full-stack event-planning website with a 3D hero, two colour themes and an admin CMS. Admins manage the gallery, blog, events, services, contact messages, SEO and site settings, and changes appear on the public site immediately.

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide, Motion, React Three Fiber + drei, TipTap |
| Backend | NestJS 12 (REST), class-validator, JWT in HTTP-only cookies, bcrypt, role-based access, Swagger |
| Database | MySQL 8.4 (Docker) with Prisma 7 (MariaDB driver adapter) |
| Media | Cloudinary when configured; otherwise local disk (`apps/backend/uploads`) |
| Tests | Vitest (backend unit + e2e, frontend components), Testing Library, Playwright |

> **Content note.** Blog posts, events, testimonials, team members, the phone number, email and address are **demo content** for showcasing the build. They are labelled as illustrative on the site and can all be replaced from the admin panel. Stock photos are free-licence Freepik images plus a few AI-generated ones, credited in the footer.

---

## 1. Quick start (local)

**Prerequisites:** Node.js 20+, pnpm 9, Docker Desktop.

```bash
# 1. Install dependencies
pnpm install

# 2. Environment files (copy, then edit the values)
cp apps/backend/.env.example  apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env.local
#    In apps/backend/.env set at least JWT_SECRET (long random string)
#    and SEED_ADMIN_PASSWORD (used only to create the first admin).

# 3. Start MySQL (port 3307) and wait until it is healthy
pnpm db:up

# 4. Apply migrations (additive only; never resets data) and seed demo content
pnpm db:migrate
pnpm db:seed

# 5. Run both apps
pnpm dev            # frontend http://localhost:3000 · API http://localhost:4000/api/v1
```

- Website: http://localhost:3000
- Admin: http://localhost:3000/admin
- API docs (Swagger, development only): http://localhost:4000/api/docs

### Demo admin login (local development only)

| Email | Password |
|---|---|
| `admin@lumora.local` | `Lumora@Admin2026` |

These are the values in this machine's `apps/backend/.env`. The seed **refuses to create the demo password when `NODE_ENV=production`**. Change it after the first login under **Admin → Settings → Change password**.

The seed is **idempotent**: it only creates rows that are missing. Running it again never overwrites or deletes anything you edited.

---

## 2. Features

### Public website: the 7 pages
Home · About · Services · Events · Gallery · Blog (+ `/blog/[slug]`) · Contact

- **Cinematic, 3D-feeling design:**
  - *Hero:* a WebGL spiral of event photos threaded on a gold ribbon. It turns slowly, leans towards the pointer and climbs as you scroll.
  - *Scroll fly-through:* a pinned section where the camera travels through the latest published gallery photos.
  - *Elsewhere:* a 3D coverflow carousel for services, editorial collages with parallax, a pinned sideways-scrolling process, a testimonial carousel, a journal slider and a tilted photo strip.
  - *Performance and fallbacks:* the 3D scenes pause off-screen. Reduced-motion users and devices without WebGL get still versions.
- **Live refresh:** pages open on the public site update within seconds when the admin saves something, without a reload (instantly in the same browser).
- **Two themes:**
  - *Light:* Ivory, Cream and Champagne Gold.
  - *Dark:* Obsidian Black and Gold.
  - Toggle in the header, mobile menu, admin sidebar and login page. The choice is remembered; without one, the site follows the OS setting. An inline script applies the theme before first paint, so it never flashes.
- **Gallery:** category and type filters, load more, and a keyboard-accessible lightbox with video playback.
- **Blog:** each card shows the image, title, author, date, short description and *Read more*. Detail pages have a reading-progress bar, related posts and share links.
- **Contact form:** client and server validation, a honeypot field and rate limiting.

### Admin dashboard (`/admin`)
| Section | What it does |
|---|---|
| Overview | Live counts and a recent-activity log |
| Gallery Manager | Multi-file drag-and-drop upload with per-file progress. Images: JPG/JPEG/PNG/WebP up to **3 MB**. Videos: MP4/WebM up to **16 MB**, with an optional thumbnail. Per-item fields: title, alt text (required for images), caption, description, category and SEO title/description. Publish/unpublish, edit and delete. |
| Blog Manager | All post fields; rich-text editor with inline image/video upload; slug auto-generation with a live duplicate check; draft / publish now / schedule / unpublish; preview; SEO checklist and score; Google and social previews; tags; categories |
| Events Manager | CRUD, cover image, featured flag, sort order, publish toggle |
| Services Manager | CRUD, “what’s included” list, icon picker, image, publish toggle |
| Contact Messages | Inbox with unread badge, filters, search, read/unread, reply by email, delete |
| SEO Settings | Meta title, meta description, share image and noindex for each of the 7 pages, with live Google and social previews and a checklist. Noindexed pages are dropped from `sitemap.xml`. |
| Settings | Business details and social links (super admin only), account info, password change with strength rules |

**Public sync:** public pages render on every request (`force-dynamic`, `no-store`), so any publish, unpublish or edit is visible on the next page load.

### SEO
- `sitemap.xml` lists the pages plus published posts; drafts and noindexed pages are excluded. `robots.txt` disallows `/admin` and `/api`.
- Per-page metadata comes from the database: title, description, canonical URL, Open Graph and Twitter cards.
- Blog posts carry their own meta title and description, focus keyword, canonical URL and Open Graph title/description/image.
- JSON-LD structured data:
  - Organization, on every page.
  - BreadcrumbList.
  - BlogPosting, on posts.
  - ItemList / Service, on Services.
  - ImageGallery, on Gallery.
  - There is deliberately **no LocalBusiness schema**, because the business details are demo data.
- **Slug changes keep links alive:** when a published post's slug changes, the old URL permanently redirects (308) to the new one.
- Image alt text is enforced, and filtered or paginated blog listings are marked noindex.

---

## 3. Security

| Concern | Implementation |
|---|---|
| Authentication | JWT in the `lumora_session` cookie: **HTTP-only**, **SameSite=Lax**, `Secure` in production, expires after 8 hours. The token never reaches JavaScript. |
| Passwords | bcrypt (cost 12). Failed logins take the same time whether or not the email exists. Password changes require upper/lower case, a number, a symbol and at least 10 characters. |
| Authorisation | Global guards run in this order: rate limit → CSRF → JWT → roles. Routes are protected unless marked `@Public()`. Changing site settings requires `SUPER_ADMIN`. The JWT guard reloads the admin from the database on every request, so deleted users are locked out immediately. |
| CSRF | SameSite cookies, plus every non-GET request must send `X-Requested-With: lumora`. Cross-site HTML forms cannot set that header, and CORS blocks other origins from sending it. |
| CORS | Only `FRONTEND_URL` is allowed, with credentials. The browser calls the API through Next.js rewrites (same origin). |
| Rate limiting | 120 requests/min per IP overall, 5 per minute on login, 5 per 10 minutes on the contact form. |
| Input validation | Validation pipe with whitelist + `forbidNonWhitelisted` (unknown fields are rejected) and one clear message per field. Inputs are mirrored on the frontend for instant feedback. |
| XSS | Blog HTML is sanitised server-side against an allowlist; iframes are allowed from YouTube/Vimeo only. Everything else is rendered as React text. JSON-LD escapes `<`. |
| Uploads | Each file is checked for size, extension and **magic-byte signature** (a renamed `.php` is rejected). Files are stored under random-suffixed names and served with `nosniff`. |
| Headers | Helmet on the API; Next sets `X-Frame-Options`, `nosniff`, `Referrer-Policy` and `Permissions-Policy`. Admin pages send `noindex`. |
| Secrets | `.env*` files are git-ignored; only the `.env.example` files are committed. No secrets reach the frontend bundle. |
| Privacy | Contact-form IP addresses are stored only as a SHA-256 hash. |

---

## 4. Testing and quality

```bash
pnpm --filter backend test        # backend unit tests (upload validation, sanitising, slugs)
pnpm --filter backend test:e2e    # backend API e2e against the real MySQL (see note)
pnpm --filter frontend test       # frontend component tests (Vitest + Testing Library)
pnpm test:e2e                     # Playwright browser flow (needs the stack running)
pnpm lint                         # oxlint (backend) + eslint (frontend)
pnpm typecheck                    # tsc in both apps
pnpm build                        # production builds of both apps
```

Results of the last run on 8 Dec 2026:

| Suite | Result |
|---|---|
| Backend unit (Vitest) | 21 / 21 passed |
| Backend e2e (Vitest + Supertest, real MySQL) | 22 / 22 passed |
| Frontend (Vitest + Testing Library) | 21 / 21 passed |
| Playwright (admin → public flow) | 3 / 3 passed |
| ESLint (frontend) | 0 errors, 0 warnings |
| oxlint (backend) | 0 errors, 4 warnings (spreading validated DTOs into Prisma `data`; intentional) |
| TypeScript (both apps) | no errors |
| Production builds (both apps) | succeeded |

**What the tests cover:**
- Login and its validation; unauthorised access; the CSRF check.
- Gallery upload, publish and unpublish, and that changes reach the public site.
- Image limit (3 MB) and video limit (16 MB), on both the frontend and the backend.
- Disguised files; required alt text.
- Blog: create, draft visibility, duplicate slug (409), publish, slug redirect, scheduling rules, HTML sanitising.
- Contact form: valid message, honeypot, field errors, unknown fields rejected.
- Public blog card and gallery rendering, including the lightbox.
- The full browser flow: log in → upload → publish → public gallery → create post → publish → listing → detail page → SEO tags.

> **Test data safety.** The e2e and Playwright tests run against the development database but never reset, drop or truncate anything. Every record they create carries a unique `e2e-…`/`pw-…` marker and is deleted at the end of the run.

---

## 5. Project structure

```
.
├── apps/
│   ├── backend/                 NestJS API (ESM)
│   │   ├── prisma/              schema.prisma, migrations/, seed.ts, seed-data/
│   │   ├── src/
│   │   │   ├── main.ts          bootstrap + Swagger
│   │   │   ├── setup-app.ts     prefix, helmet, CORS, cookies, validation, static uploads
│   │   │   ├── app.module.ts    modules + global guards + exception filter
│   │   │   ├── common/          guards (jwt, roles, csrf), decorators, filters, utils (slug, sanitize, activity)
│   │   │   ├── upload/          limits, magic-byte validation, storage (Cloudinary | local)
│   │   │   ├── auth/ gallery/ blog/ events/ services/ contact/ seo/ settings/ admin/
│   │   │   └── generated/prisma Prisma client (generated)
│   │   └── test/app.e2e-spec.ts
│   └── frontend/                Next.js app
│       ├── src/app/(site)/      the 7 public pages + blog/[slug]
│       ├── src/app/admin/       login, (panel)/… dashboard sections, preview/[id]
│       ├── src/app/sitemap.ts, robots.ts
│       ├── src/components/      site/, admin/, ui/, three/ (3D hero), theme/
│       ├── src/lib/             API clients, types, metadata, upload rules, theme
│       ├── src/proxy.ts         guards /admin (Next 16 "proxy", formerly middleware)
│       └── src/__tests__/       component tests
├── e2e/                         Playwright specs
├── docs/                        API reference, demo checklist, interview Q&A
├── scripts/optimize-images.mjs  converts source photos to 2000px WebP
└── docker-compose.yml           MySQL 8.4 on port 3307
```

---

## 6. Environment variables

**`apps/backend/.env`**

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | MySQL connection string (`mysql://user:pass@localhost:3307/event_management`) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Session signing key (long and random) and lifetime |
| `FRONTEND_URL` | Allowed CORS origin |
| `PUBLIC_API_URL` | Base URL used to build links to uploaded files |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | Optional. When all three are set, uploads go to Cloudinary; otherwise to local disk. |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | First admin, created by `pnpm db:seed` |
| `DATABASE_SSL`, `DATABASE_CA_CERT` | Hosted databases: `DATABASE_SSL=true` for an encrypted, verified connection. The CA certificate is only needed for providers with their own certificate authority. |
| `TRUST_PROXY` | Number of proxies in front of the API: 1 locally, 2 when hosted behind Vercel and Render |

**`apps/frontend/.env.local`**

| Variable | Purpose |
|---|---|
| `BACKEND_URL` | Where Next.js proxies `/api/v1/*` and `/uploads/*` |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for metadata, the sitemap and Open Graph |
| `ALLOW_LOCAL_MEDIA` | Allows `next/image` to optimise images from a local API in development. Set to `false` in production. |

---

## 7. Database rules

- Schema changes are **additive migrations only**. Use `prisma migrate dev --create-only` to write a migration, review it, then `pnpm db:migrate` (`migrate deploy`), which applies pending migrations and **never resets**.
- Never run `prisma migrate reset`, `db push --force-reset` or any DROP/TRUNCATE against a database with real content.
- Uploaded files are referenced by `MediaAsset` rows. When an item is deleted or its image replaced, the old file is removed if nothing else uses it.

## 8. Known limitations

- An image uploaded inside the blog editor or an image picker, and then abandoned without saving, stays in storage as an unreferenced file. A scheduled clean-up job would solve this.
- Scheduled posts appear automatically at their publish time (they are filtered by `publishedAt ≤ now`). There is no notification when that happens.
- The contact page map is a styled placeholder until a real business address exists.

## 9. Hosting

Free hosting on Vercel (website), Render (API), TiDB Cloud (MySQL-compatible database) and Cloudinary (uploads): see [docs/HOSTING.md](docs/HOSTING.md). The repository includes `render.yaml` and `apps/frontend/vercel.json`.

More detail: [docs/HOSTING.md](docs/HOSTING.md) · [docs/API.md](docs/API.md) · [docs/DEMO_CHECKLIST.md](docs/DEMO_CHECKLIST.md) · [docs/INTERVIEW_QA.md](docs/INTERVIEW_QA.md)
