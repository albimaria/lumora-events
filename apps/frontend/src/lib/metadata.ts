import type { Metadata } from 'next';
import { getSeo } from './api-server';
import { absoluteUrl } from './site';

/**
 * Metadata for the seven public pages. Title and description come from the
 * admin's SEO Settings, falling back to sensible defaults.
 */
export async function pageMetadata(pageKey: string, path: string, fallback: { title: string; description: string; image?: string }): Promise<Metadata> {
  const seo = await getSeo(pageKey);
  const title = seo?.metaTitle ?? fallback.title;
  const description = seo?.metaDescription ?? fallback.description;
  const image = seo?.ogImageUrl ?? fallback.image ?? '/images/events/chandelier-dinner-hall.webp';
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: absoluteUrl(path) },
    robots: seo?.noIndex ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url: absoluteUrl(path), images: [{ url: image }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
