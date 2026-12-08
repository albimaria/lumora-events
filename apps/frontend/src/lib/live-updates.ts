/**
 * Same-browser signal between the admin panel and open public tabs.
 * The admin announces a successful save; public tabs check the content version at once.
 */
export const CONTENT_CHANNEL = 'lumora-content';

export function announceContentChange(path: string, method: string) {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  if (method.toUpperCase() === 'GET' || !path.startsWith('/admin/')) return;
  if (path.startsWith('/admin/contact') || path.startsWith('/admin/uploads')) return;
  const ch = new BroadcastChannel(CONTENT_CHANNEL);
  ch.postMessage({ type: 'changed', at: Date.now() });
  ch.close();
}
