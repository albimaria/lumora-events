# Lumora API reference

Base URL: `http://localhost:4000/api/v1`. The browser reaches it through the frontend at `/api/v1`, so cookies are first-party.
Interactive docs: **Swagger at `/api/docs`** (development only). Click *Authorize* to use the session cookie.

## Conventions

- **Auth:** the `lumora_session` HTTP-only cookie, set by `POST /auth/login`. All `/admin/**` routes require it.
- **CSRF:** every non-GET request must send the header `X-Requested-With: lumora`. Without it the API responds `403 Missing CSRF header`.
- **Errors** always have one shape:
  ```json
  { "statusCode": 400, "error": "BAD_REQUEST", "message": ["Please enter your name"], "path": "/api/v1/contact", "timestamp": "…" }
  ```
- **Status codes:**

  | Status | Meaning |
  |---|---|
  | 400 | Validation failed: one message per field; unknown fields are rejected |
  | 401 | Not signed in |
  | 403 | Missing CSRF header, or role not allowed |
  | 404 | Not found, or not published |
  | 409 | Duplicate (for example a slug already in use) |
  | 413 | File too large |
  | 429 | Rate limited |
- **Pagination:** `?page=1&limit=12&q=search` (limit ≤ 50) returns `{ data: [...], meta: { total, page, limit, totalPages } }`.

## Public endpoints

| Method | Path | Notes |
|---|---|---|
| GET | `/settings` | Site name, contact details, social links |
| GET | `/seo` · `/seo/:pageKey` | Page SEO (`home`, `about`, `services`, `events`, `gallery`, `blog`, `contact`) |
| GET | `/seo/sitemap` | Published blog slugs and gallery timestamp for `sitemap.xml` |
| GET | `/gallery?type=IMAGE\|VIDEO&category=slug` | **Published** items only |
| GET | `/gallery/categories` · `/gallery/:id` | |
| GET | `/blogs?category=slug&q=` | Live posts: published, or scheduled with `publishedAt` ≤ now |
| GET | `/blogs/categories` | |
| GET | `/blogs/:slug` | `{ blog, related }`, or `{ redirectTo }` for an old slug (the frontend answers with a 308) |
| GET | `/events?category=&featured=true` · `/events/categories` · `/events/:slug` | Published only |
| GET | `/services` | Published only, in sort order |
| GET | `/updates` | `{ version }`: changes after any admin save that affects public pages, and when a scheduled post goes live. Open public pages poll it and re-render in place. Not rate limited |
| POST | `/contact` | `{ name, email, phone?, subject, message }`. Limited to 5 per 10 min per IP; includes a honeypot field |

## Auth

| Method | Path | Body / notes |
|---|---|---|
| POST | `/auth/login` | `{ email, password }` sets the cookie. Limited to 5 per minute; wrong credentials return a generic 401 |
| POST | `/auth/logout` | Clears the cookie |
| GET | `/auth/me` | Current admin (never includes the password hash) |
| POST | `/auth/change-password` | `{ currentPassword, newPassword }`: at least 10 characters with upper, lower, a number and a symbol |

## Admin endpoints (cookie + CSRF header)

### Uploads
| Method | Path | Notes |
|---|---|---|
| POST | `/admin/uploads/image` | multipart `file` (+ optional `name` for an SEO-friendly filename). JPG/JPEG/PNG/WebP, **≤ 3 MB** |
| POST | `/admin/uploads/video` | multipart `file`. MP4/WebM, **≤ 16 MB** |

Each file is checked for size (413 with a message such as *“Images must be 3 MB or less. This file is 4.00 MB.”*), extension and magic-byte signature (400). The response is a `MediaAsset`: `{ id, url, width, height, mimeType, sizeBytes }`.

### Gallery
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/gallery?type=&status=&category=&q=` | All items, including drafts |
| POST | `/admin/gallery` | multipart: `file`, optional `thumbnail` (for videos), `type`, `title`, `altText` (required for images), `caption`, `description`, `categoryId`, `seoTitle`, `seoDescription`, `status` |
| PATCH | `/admin/gallery/:id` | multipart; any field above, including a new `thumbnail`. `status` publishes or unpublishes |
| DELETE | `/admin/gallery/:id` | Also deletes the stored files |
| POST | `/admin/gallery/categories` | `{ name }` |

### Blog
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/blogs?status=&category=&q=` · `/admin/blogs/:id` | |
| GET | `/admin/blogs/slug-check?slug=&excludeId=` | `{ available, reason }`: checks current slugs and old redirect slugs |
| POST | `/admin/blogs` | `title, slug, authorName, excerpt, content (HTML, sanitised), featuredImageId, featuredImageAlt, categoryId, tags[], metaTitle, metaDescription, focusKeyword, canonicalUrl, ogTitle, ogDescription, ogImageId, status (DRAFT\|PUBLISHED\|SCHEDULED), publishedAt` |
| PATCH | `/admin/blogs/:id` | Partial update. Changing a live post's slug creates a redirect. `SCHEDULED` requires a future `publishedAt` |
| DELETE | `/admin/blogs/:id` | |
| GET / POST | `/admin/blogs/categories` | |

### Events · Services
| Method | Path |
|---|---|
| GET, POST | `/admin/events`, `/admin/services` |
| GET, PATCH, DELETE | `/admin/events/:id`, `/admin/services/:id` |

Event fields: `title, slug, category, summary, description, venue, eventDate, guestCount, featured, status, imageId | imageUrl, imageAlt, sortOrder`.
Service fields: `title, slug, tagline, description, features[] (≤ 12), icon, status, imageId | imageUrl, imageAlt, sortOrder`.

### Contact messages
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/contact?isRead=true\|false&q=` | `meta.unread` gives the badge count. IP hashes are never returned |
| PATCH | `/admin/contact/:id` | `{ isRead }` |
| DELETE | `/admin/contact/:id` | |

### SEO · Settings · Overview
| Method | Path | Notes |
|---|---|---|
| PATCH | `/admin/seo/:pageKey` | `{ metaTitle (10–70), metaDescription (50–170), ogImageUrl?, noIndex? }` |
| PATCH | `/admin/settings` | **SUPER_ADMIN only.** `{ siteName, tagline, contactEmail, contactPhone, address, officeHours, social: { instagram, facebook, linkedin, youtube } }` |
| GET | `/admin/overview` | Counts, plus the 12 most recent activity-log entries |
