# Hosting Lumora Events for free

The same setup as WAYORA: the website on Vercel, the API on Render, the database on TiDB Cloud, and UptimeRobot to keep the API awake. Uploaded images and videos go to Cloudinary, because Render's free server wipes its disk on every redeploy.

| Part | Service | Cost |
|---|---|---|
| Website and admin panel (Next.js) | Vercel | Free, always on |
| API (NestJS) | Render (free web service) | Free |
| Database (MySQL-compatible) | TiDB Cloud Starter | Free (about 5 GB) |
| Image and video storage | Cloudinary | Free plan |
| Keep the API awake | UptimeRobot (5-minute check) | Free |

Never paste passwords, keys or connection strings into chat, and never commit them. Enter them only in the service dashboards.

## 1. Database: TiDB Cloud Starter

1. Sign in at tidbcloud.com and create a **Starter** (free) instance in **Singapore (ap-southeast-1)**, close to Render's Singapore region.
2. Open the instance, go to **SQL Editor** and run: `CREATE DATABASE event_management;`
3. Click **Connect**, choose "General" and **generate a password**. Note the **host**, the **port** (4000) and the **user** (it looks like `xxxx.root`).
4. Build the connection string for Render's `DATABASE_URL`:
   `mysql://USER:PASSWORD@HOST:4000/event_management`
   If the password contains characters such as `@ : / ? #`, generate a new one.

## 2. Image storage: Cloudinary

1. Sign up at cloudinary.com (the free plan is enough).
2. On the dashboard, note the **Cloud name**, **API Key** and **API Secret**.

## 3. API: Render

1. In the Render dashboard, choose **New → Blueprint** and pick the `lumora-events` repository. Render reads `render.yaml`.
2. Fill in the values it asks for:
   - `DATABASE_URL`: the TiDB connection string from step 1.
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: from step 2.
   - `SEED_ADMIN_EMAIL`: the admin login email for the hosted site.
   - `SEED_ADMIN_PASSWORD`: a **new** strong password, at least 10 characters with upper case, lower case, a number and a symbol. The local demo password is refused in production.
   - `PUBLIC_API_URL`: this API's address, for example `https://lumora-api.onrender.com`. You can correct it after the first deploy.
   - `FRONTEND_URL`: the website address, for example `https://lumora-events.vercel.app`. You can correct it after step 4.
3. Click **Apply**. The first deploy installs, builds, creates the database tables, uploads the starter photos to Cloudinary, creates the admin account and starts the API. Expect it to take a few minutes.
4. Open `https://<your-api>.onrender.com/api/v1/updates`. It should show `{"version":"…"}`.

Starter content is added on the **first** successful start only. Later restarts never re-add anything you delete in the admin panel.

## 4. Website: Vercel

1. In Vercel, choose **Add New → Project** and import the `lumora-events` repository.
2. Set **Root Directory** to `apps/frontend`. Vercel detects Next.js.
3. Add these **Environment Variables**:
   - `BACKEND_URL`: the Render API address from step 3, with no trailing slash.
   - `NEXT_PUBLIC_SITE_URL`: the website address, for example `https://lumora-events.vercel.app`. Canonical URLs and the sitemap use it.
   - `ALLOW_LOCAL_MEDIA`: `false`.
4. Click **Deploy**. Then check that `FRONTEND_URL` in Render, and `NEXT_PUBLIC_SITE_URL` here, match the real website address. If you change `NEXT_PUBLIC_SITE_URL` or `BACKEND_URL`, redeploy the website, because they are used at build time.

## 5. Keep the API awake: UptimeRobot

In UptimeRobot, choose **Add New Monitor**, type HTTP(s), URL `https://<your-api>.onrender.com/api/v1/updates`, interval **5 minutes**.

Without this, Render's free API sleeps after 15 minutes of no traffic, and the next visit waits up to about a minute while it wakes.

## 6. Check everything

- Open the website and click through all 7 pages.
- Sign in at `/admin/login` with the email and password you set in step 3.
- Upload an image in the Gallery Manager and publish it. It appears on `/gallery` within a few seconds (live refresh).
- Optional: upload a short video to check that larger uploads pass through the website's proxy.

## Updating

Push to `main`. Render and Vercel redeploy automatically. Database migrations run on the API's next start, and they only ever add changes.

## Limits to know

- **One API instance.** The live-refresh version is kept in the API's memory, which is correct for a single instance. If you ever run several, move it to Redis or the database.
- **Rate limit through the proxy.** The website's server-side requests also reach the API through Vercel, so heavy traffic could reach the general limit of 120 requests per minute. That is plenty for a portfolio demo.
