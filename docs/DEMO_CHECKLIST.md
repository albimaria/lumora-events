# Google Meet demo checklist: 9 Dec, 8 PM

## 30 minutes before

- [ ] Start Docker Desktop, then run `pnpm db:up` and wait until the MySQL container is healthy (`docker ps` shows `healthy`).
- [ ] Run `pnpm db:migrate`. It should say *“No pending migrations”*.
- [ ] Run `pnpm dev`, then open http://localhost:3000 and http://localhost:3000/admin once each so every route is compiled before the call. The first compile of a page takes a few seconds in dev mode.
  - Optional, for a faster and smoother demo: `pnpm build`, then run `pnpm --filter backend start:prod` and `pnpm --filter frontend start`.
- [ ] Sign in as `admin@lumora.local` and check that the Overview loads.
- [ ] Have these files ready on the desktop:
  - a JPG/WebP **under 3 MB**,
  - an image **over 3 MB**,
  - a short MP4 **under 16 MB**,
  - an MP4 **over 16 MB**.
- [ ] Close other heavy apps; the 3D hero uses the GPU. Set the browser zoom to 100%.
- [ ] Share **one browser tab**, not the whole screen. Hide the bookmarks bar.
- [ ] Have a second tab open on the public site, ideally in a private window so you are not logged in there.

## Run of show (about 15 minutes)

1. **Public site, dark theme (2 min).**
   - Show the 3D hero: move the mouse, then scroll.
   - Walk through all 7 pages from the header.
   - Toggle to the **light theme**, reload to show it is remembered, then toggle back.
   - Shrink the window or use DevTools mobile view to show the responsive layout.
2. **Admin login (30 s).**
   - Try a wrong password to show the generic error.
   - Sign in. Point out that `/admin` redirected to login while signed out.
3. **Gallery Manager (3 min).**
   - Drop the **over-3 MB image**: it is rejected instantly, before any upload.
   - Drop the **over-16 MB video**: rejected too.
   - Drop the valid image: fill in the title and **alt text** (try uploading without alt text first to show it is required), choose a category, set **Published** and upload. Point out the progress bar.
   - Switch to the public tab, open `/gallery` and refresh: the image is there.
   - Back in admin, **unpublish** it, refresh the public tab: it is gone.
4. **Blog Manager (4 min).**
   - Create a new post. Type a title and watch the **slug** generate. Type an existing slug to show the **duplicate warning**.
   - Fill in the author, short description, content (insert an image inline), featured image and alt text.
   - Open the SEO panel: meta title and description, focus keyword, the **SEO score and checklist**, the Google preview and the social card.
   - Click **Preview**, then **Publish now**.
   - In the public tab, show the **blog card** (image, title, author, date, description, Read more), then the detail page.
   - Right-click → View source to show the canonical link, Open Graph tags and BlogPosting JSON-LD.
   - Optional: change the slug and open the old URL to show the **redirect**. Optional: **schedule** a post.
5. **SEO Settings (1 min).** Edit the Home meta description and refresh the public page source to show the new tag. Mention that `/sitemap.xml` and `/robots.txt` are generated.
6. **Events, Services, Messages, Settings (2 min).**
   - Toggle an event on and off and show it on `/events`.
   - Send a message from `/contact` and show it arriving in **Contact Messages** with the unread badge.
   - In Settings, change the phone number and show the footer update.
7. **Engineering (2 min).**
   - Show Swagger at http://localhost:4000/api/docs.
   - Run the tests live: `pnpm --filter backend test` (fast). Mention the e2e suite and Playwright.
   - Mention the security points: HTTP-only cookie, CSRF header, rate limits, magic-byte checks, HTML sanitising.

## If something goes wrong

| Symptom | Fix |
|---|---|
| Pages show empty sections | The API or database is down. Check that `docker ps` shows MySQL running, then restart with `pnpm dev`. |
| “Too many attempts” at login | The login rate limit (5 per minute) was hit. Wait 60 seconds. |
| The 3D hero is blank | WebGL is unavailable. The page falls back to the static photo automatically, so just carry on. |
| A port is already in use | Close the other process, or change `PORT` in `apps/backend/.env` and `BACKEND_URL` to match. |

## After the demo

- Delete any test items you created, from the admin panel.
- Never run a database reset. The content you showed is the content they will see.
