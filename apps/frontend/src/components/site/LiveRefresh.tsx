'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { RefreshCw } from 'lucide-react';
import { CONTENT_CHANNEL } from '@/lib/live-updates';

const POLL_MS = 5_000;

/**
 * Keeps public pages current without a manual reload. It polls the API's content
 * version (only while the tab is visible) and listens for saves made in the admin
 * panel in the same browser. On a change it re-renders the page's server data in
 * place: scroll position and anything typed in forms are kept.
 */
export function LiveRefresh() {
  const router = useRouter();
  const version = useRef<string | null>(null);
  const [, startTransition] = useTransition();
  const [notice, setNotice] = useState(false);

  useEffect(() => {
    let stopped = false;
    let busy = false;
    let hideTimer: number | undefined;

    const check = async () => {
      if (busy || stopped || document.visibilityState !== 'visible') return;
      busy = true;
      try {
        const res = await fetch('/api/v1/updates', { cache: 'no-store' });
        if (!res.ok) return;
        const { version: next } = (await res.json()) as { version: string };
        if (version.current !== null && next !== version.current) {
          startTransition(() => router.refresh());
          setNotice(true);
          window.clearTimeout(hideTimer);
          hideTimer = window.setTimeout(() => setNotice(false), 3200);
        }
        version.current = next;
      } catch {
        /* API briefly unavailable: try again on the next tick */
      } finally {
        busy = false;
      }
    };

    void check();
    const timer = window.setInterval(check, POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && void check();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CONTENT_CHANNEL) : null;
    if (channel) channel.onmessage = () => void check();

    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.clearTimeout(hideTimer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      channel?.close();
    };
  }, [router]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-6 left-1/2 z-[90] -translate-x-1/2">
      {notice && (
        <p className="glass-pill animate-fade-up !h-10 !px-5 !text-[0.62rem]">
          <RefreshCw className="size-3.5 text-gold-300" aria-hidden /> Updated with the latest content
        </p>
      )}
    </div>
  );
}
