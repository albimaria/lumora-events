'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

// three.js is ~600 KB; load it only in the browser, after the page is interactive.
const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false, loading: () => null });

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Renders the 3D scene only when the device can and the user hasn't asked for
 * reduced motion. Otherwise the static photographic backdrop stays in place.
 */
export function Hero3D() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = requestIdleCallback?.(() => setEnabled(!reduce && webglAvailable())) ?? window.setTimeout(() => setEnabled(!reduce && webglAvailable()), 200);
    return () => (typeof cancelIdleCallback === 'function' ? cancelIdleCallback(id as number) : clearTimeout(id as number));
  }, []);
  return enabled ? <HeroScene /> : null;
}
