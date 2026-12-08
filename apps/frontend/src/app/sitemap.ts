import type { MetadataRoute } from 'next';
import { apiSafe } from '@/lib/api-server';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** Dynamic sitemap: the seven pages (minus noindex ones) plus every *published* blog post. Drafts never appear. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [data, seo] = await Promise.all([
    apiSafe<{ blogs: { slug: string; updatedAt: string }[]; galleryUpdatedAt: string | null }>('/seo/sitemap', { blogs: [], galleryUpdatedAt: null }),
    apiSafe<{ pageKey: string; noIndex: boolean }[]>('/seo', []),
  ]);
  // Pages an admin marked "noindex" in SEO Settings are left out of the sitemap.
  const hidden = new Set(seo.filter((s) => s.noIndex).map((s) => (s.pageKey === 'home' ? '/' : `/${s.pageKey}`)));
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: absoluteUrl('/about'), changeFrequency: 'monthly', priority: 0.7 },
    { url: absoluteUrl('/services'), changeFrequency: 'monthly', priority: 0.9 },
    { url: absoluteUrl('/events'), changeFrequency: 'weekly', priority: 0.8 },
    { url: absoluteUrl('/gallery'), lastModified: data.galleryUpdatedAt ?? now, changeFrequency: 'weekly', priority: 0.8 },
    { url: absoluteUrl('/blog'), lastModified: data.blogs[0]?.updatedAt ?? now, changeFrequency: 'weekly', priority: 0.8 },
    { url: absoluteUrl('/contact'), changeFrequency: 'yearly', priority: 0.6 },
  ];
  return [
    ...pages.filter((p) => !hidden.has(new URL(p.url).pathname)),
    ...data.blogs.map((b) => ({ url: absoluteUrl(`/blog/${b.slug}`), lastModified: b.updatedAt, changeFrequency: 'monthly' as const, priority: 0.7 })),
  ];
}
