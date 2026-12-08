'use client';

import { announceContentChange } from './live-updates';

/** Browser-side API helper. Calls go to this origin and are proxied to NestJS. */
export class ClientApiError extends Error {
  constructor(public status: number, message: string, public details?: string[]) {
    super(message);
  }
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 401 && typeof window !== 'undefined' && window.location.pathname.startsWith('/admin') && !window.location.pathname.startsWith('/admin/login')) {
    // Hard redirect on purpose: this helper runs outside React, and a full load clears client state.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(body.message) ? body.message : [body.message ?? res.statusText];
    throw new ClientApiError(res.status, msg.join('. '), msg);
  }
  return body as T;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(`/api/v1${path}`, {
    credentials: 'same-origin',
    ...init,
    headers: {
      Accept: 'application/json',
      // Required on every write: our CSRF defence (see backend CsrfGuard).
      'X-Requested-With': 'lumora',
      ...(isForm || !init.body ? {} : { 'Content-Type': 'application/json' }),
      ...(init.headers ?? {}),
    },
  });
  const data = await parse<T>(res);
  announceContentChange(path, init.method ?? 'GET');
  return data;
}

export const apiGet = <T,>(path: string) => apiFetch<T>(path);
export const apiPost = <T,>(path: string, body?: unknown) =>
  apiFetch<T>(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body ?? {}) });
export const apiPatch = <T,>(path: string, body: unknown) =>
  apiFetch<T>(path, { method: 'PATCH', body: body instanceof FormData ? body : JSON.stringify(body) });
export const apiDelete = <T,>(path: string) => apiFetch<T>(path, { method: 'DELETE' });

/**
 * Upload with progress (fetch has no upload progress events, XHR does).
 */
export function uploadWithProgress<T>(path: string, form: FormData, onProgress: (pct: number) => void, method = 'POST'): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, `/api/v1${path}`);
    xhr.setRequestHeader('X-Requested-With', 'lumora');
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let body: { message?: string | string[] } = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* ignore */ }
      if (xhr.status >= 200 && xhr.status < 300) {
        announceContentChange(path, method);
        resolve(body as T);
      }
      else {
        const msg = Array.isArray(body.message) ? body.message : [body.message ?? `Upload failed (${xhr.status})`];
        reject(new ClientApiError(xhr.status, msg.join('. '), msg));
      }
    };
    xhr.onerror = () => reject(new ClientApiError(0, 'Network error — is the API running?'));
    xhr.send(form);
  });
}
