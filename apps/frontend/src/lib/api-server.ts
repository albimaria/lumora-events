import 'server-only';
import type { Paged, SeoSetting, SiteSettings } from './types';

const BACKEND = process.env.BACKEND_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/**
 * Server-side fetch to NestJS. CMS content is fetched fresh on each request
 * (`no-store`), so an item the admin publishes is visible on the next page load.
 */
export async function api<T>(path: string, init?: RequestInit & { revalidate?: number }): Promise<T> {
  const { revalidate, ...rest } = init ?? {};
  const res = await fetch(`${BACKEND}/api/v1${path}`, {
    ...rest,
    ...(revalidate ? { next: { revalidate } } : { cache: 'no-store' }),
    headers: { Accept: 'application/json', ...(rest.headers ?? {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, Array.isArray(body.message) ? body.message.join(', ') : body.message ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

/** Like api(), but returns a fallback instead of throwing (keeps pages up if the API is down). */
export async function apiSafe<T>(path: string, fallback: T, init?: RequestInit & { revalidate?: number }): Promise<T> {
  try {
    return await api<T>(path, init);
  } catch (err) {
    console.error(`[api] ${path}:`, (err as Error).message);
    return fallback;
  }
}

export const emptyPage = <T,>(): Paged<T> => ({ data: [], meta: { total: 0, page: 1, limit: 12, totalPages: 1 } });

// Fetched fresh too, so SEO and contact-detail edits show up as soon as the page re-renders.
export const getSeo = (pageKey: string) => apiSafe<SeoSetting | null>(`/seo/${pageKey}`, null);
export const getSettings = () => apiSafe<SiteSettings>('/settings', {});
