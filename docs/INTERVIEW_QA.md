# Interview Q&A: likely questions and honest answers

### Architecture

**Why a monorepo with separate Next.js and NestJS apps?**
The brief required both. Keeping them as separate apps in one pnpm workspace lets them deploy and scale independently, while setup, scripts and tests stay in one place. The frontend talks to the API only over REST, so you could replace either side without touching the other.

**How does the browser reach the API?**
Through Next.js rewrites: `/api/v1/*` and `/uploads/*` on port 3000 are proxied to NestJS on port 4000. The browser therefore only ever talks to one origin, which makes the session cookie first-party and keeps CORS strict. Server components call the API directly with `BACKEND_URL`.

**How do published changes appear immediately on the public site?**
CMS-driven pages are rendered on every request (`force-dynamic`, `fetch` with `no-store`). Publishing in the admin panel updates the database, and the next page load shows the change. The trade-off is a little server work per request. At larger scale I would switch to ISR with on-demand `revalidateTag` calls fired by the API after each write.

**Why Prisma 7 with a driver adapter?**
Prisma 7 uses driver adapters (here the MariaDB driver, which speaks MySQL). That gives type-safe, parameterised queries, which is our SQL-injection defence, plus versioned migrations. Migrations are additive only and applied with `migrate deploy`, which never resets data.

### Security

**Why cookies instead of localStorage for the JWT?**
An HTTP-only cookie cannot be read by JavaScript, so an XSS bug could not steal the token. The cookie is `SameSite=Lax`, `Secure` in production, and expires after 8 hours.

**Then how do you stop CSRF?**
In layers:
1. `SameSite=Lax` stops cross-site POSTs from carrying the cookie.
2. Every non-GET request must send the custom header `X-Requested-With: lumora`. Plain HTML forms cannot set custom headers.
3. CORS only allows our own frontend origin, so another site cannot send that header with credentials either.

**How are uploads validated?**
On both sides:
- **Frontend:** for instant feedback (size and type checked before any upload).
- **Backend:** for enforcement:
  - Multer caps the request size.
  - `validateUpload` checks the size limit (3 MB for images, 16 MB for videos), the extension, and the file's **magic bytes**, so a renamed `.php` file is rejected even when it claims to be `image/png`.
  - Files get random-suffixed names and are served with `X-Content-Type-Options: nosniff`.

**How do you prevent XSS from blog content?**
The rich-text HTML is sanitised server-side with an allowlist before it is stored: no scripts, no event handlers, no `javascript:` URLs, and iframes only from YouTube/Vimeo. Everything else is rendered as React text. The JSON-LD serialiser escapes `<`.

**What about brute-force logins?**
Login is limited to 5 attempts per minute per IP. Failed logins run a bcrypt comparison even for unknown emails, so response timing doesn't reveal which emails exist. The error message is generic.

**How does role-based access work?**
A global guard chain runs in this order: rate limit → CSRF → JWT → roles. Every route is protected unless marked `@Public()`, so a new endpoint is secure by default. `@Roles('SUPER_ADMIN')` restricts site settings. The JWT guard reloads the admin from the database on each request, so a removed account loses access immediately.

### SEO

**What SEO did you implement?**
- Per-page metadata managed from the admin panel: title, description, canonical URL, Open Graph, Twitter cards and noindex.
- Per-post SEO fields, with an editor checklist and Google/social previews.
- A dynamic `sitemap.xml` (published content only, noindexed pages excluded) and `robots.txt`.
- JSON-LD: Organization, BreadcrumbList, BlogPosting, Service/ItemList and ImageGallery.
- Alt text is required for every image.
- Slug redirects: changing a live post's slug creates a 308 from the old URL, so existing links and search rankings carry over.

**Why no LocalBusiness schema?**
Because the address and phone number are demo data. Publishing false business details in structured data would mislead search engines. It is easy to add once real details exist.

### Frontend

**How do the 3D scenes avoid hurting performance?**
The home page has two WebGL scenes: the hero's photo helix, and a scroll-driven fly-through of the latest published gallery photos. The rest of the 3D feel (coverflow, parallax collages, pinned sideways process) is plain CSS transforms and Motion.

- Both scenes are loaded with a dynamic import and `ssr: false`, so they never block the first render.
- The fly-through's canvas is only mounted when its section approaches, so the two scenes never load together.
- Each scene pauses rendering when off-screen (IntersectionObserver), and the device pixel ratio is capped.
- Each photo has its own Suspense boundary, so photos appear one by one instead of waiting for all textures.
- Gallery textures use same-origin `/uploads/...` paths (proxied by Next), so WebGL never hits CORS.
- For `prefers-reduced-motion` users and devices without WebGL, the hero shows a static photo and the fly-through becomes a still photo grid; carousels stop autoplaying.

**How do the two themes work?**
The colours are CSS variables defined through Tailwind 4's `@theme`, and the `light` class on `<html>` swaps their values. Components use semantic tokens (surfaces, text, gold), so they needed almost no changes. A tiny `beforeInteractive` script reads the saved choice, or the OS preference, before first paint, so there is no flash of the wrong theme.

**Accessibility?**
- Semantic landmarks, one H1 per page, and a skip link.
- Labelled form fields with `aria-invalid` and error text.
- Keyboard-operable lightbox and dialogs, which close on Escape and return focus.
- Visible focus rings, reduced-motion support, and alt text enforced at the data level.

### Testing

**What did you test, and how?**
- **Backend unit tests:** upload validation, sanitising, slugs.
- **Backend e2e:** against the real database, using Supertest on the full Nest app: auth, unauthorised access, CSRF, gallery CRUD and publish sync, the 3 MB / 16 MB limits, disguised files, the blog lifecycle (draft, duplicate slug, publish, redirect, scheduling) and the contact form.
- **Frontend component tests:** login, the uploader (instant size errors, required alt text, upload payload), blog card and gallery rendering.
- **Playwright:** the full browser flow from login to the public pages, including the SEO tags.

The tests found real bugs: a text-extraction bug that merged words across paragraphs, and a misleading validation message order.

**Your tests use the dev database. Isn't that risky?**
They never reset or truncate anything. Each run tags its records with a unique marker and deletes exactly those records afterwards. I checked after each run that nothing was left behind. In CI I would point them at a throwaway database container.

### Trade-offs and next steps

**What would you improve with more time?**
- A scheduled clean-up job for orphaned uploads.
- On-demand revalidation instead of fully dynamic pages.
- An audit-log viewer and admin user management.
- An image cropper.
- Draft autosave.
- CI (GitHub Actions running lint, typecheck, tests and builds).
- Deployment: Vercel for the frontend, a container for the API, and managed MySQL with Cloudinary.

**What was the hardest part?**
Making the publish flow trustworthy end to end. The same validation runs in the browser and on the API, scheduled and live states are handled correctly, old slugs redirect, and unpublished content never leaks through any public endpoint, including the sitemap.
