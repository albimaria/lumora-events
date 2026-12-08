'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import type { FlyPhoto } from '../three/FlyThroughScene';

const FlyThroughScene = dynamic(() => import('../three/FlyThroughScene'), { ssr: false, loading: () => null });

interface Photo extends FlyPhoto { alt: string }

const LINES = [
  { text: <>Step <span className="script-accent">inside</span></>, range: [0.02, 0.12, 0.24, 0.32] },
  { text: <>every light, every <span className="script-accent">detail</span></>, range: [0.34, 0.42, 0.56, 0.64] },
  { text: <>every <span className="script-accent">moment</span>.</>, range: [0.66, 0.74, 0.9, 0.98] },
] as const;

function Line({ progress, line }: { progress: ReturnType<typeof useScroll>['scrollYProgress']; line: (typeof LINES)[number] }) {
  const opacity = useTransform(progress, [...line.range], [0, 1, 1, 0]);
  const y = useTransform(progress, [line.range[0], line.range[3]], [40, -40]);
  const scale = useTransform(progress, [line.range[0], line.range[3]], [0.94, 1.06]);
  return (
    <motion.p style={{ opacity, y, scale }} className="absolute inset-x-0 text-center font-display text-5xl leading-[1.05] text-ivory [text-shadow:0_2px_30px_var(--color-page)] sm:text-7xl lg:text-8xl">
      {line.text}
    </motion.p>
  );
}

/**
 * Scroll-pinned 3D fly-through: the camera travels through the latest published
 * gallery photographs floating in space. Falls back to a still collage when WebGL
 * is unavailable or the visitor prefers reduced motion.
 */
export function FlyThrough({ photos }: { photos: Photo[] }) {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [active, setActive] = useState(false);
  // Mount the WebGL scene only once the section approaches, so it never competes with the hero.
  const [mounted, setMounted] = useState(false);
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (v) => { progress.current = v; });
  const hint = useTransform(scrollYProgress, [0, 0.06], [1, 0]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let gl = false;
    try { const c = document.createElement('canvas'); gl = Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { /* no WebGL */ }
    const raf = requestAnimationFrame(() => setEnabled(!reduce && gl));
    const el = section.current;
    const io = el ? new IntersectionObserver(([e]) => { setActive(e.isIntersecting); if (e.isIntersecting) setMounted(true); }, { rootMargin: '600px 0px' }) : null;
    if (el) io?.observe(el);
    return () => { cancelAnimationFrame(raf); io?.disconnect(); };
  }, []);

  if (photos.length < 4) return null;

  if (enabled === false) {
    return (
      <section className="container-lux py-28" aria-label="Moments from our gallery">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {photos.slice(0, 8).map((p, i) => (
            <div key={i} className={`photo-frame aspect-[3/4] ${i % 2 ? 'mt-10' : ''}`}>
              <Image src={p.src} alt={p.alt} fill sizes="25vw" className="object-cover" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={section} className="relative h-[340vh]" aria-label="A walk through moments from our gallery">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {enabled && mounted && <FlyThroughScene photos={photos} progress={progress} active={active} />}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,var(--color-page)_100%)]" />
        <div className="pointer-events-none absolute inset-0 flex items-center">
          {LINES.map((l, i) => <Line key={i} progress={scrollYProgress} line={l} />)}
        </div>
        <motion.p style={{ opacity: hint }} className="absolute inset-x-0 top-28 text-center text-[0.65rem] uppercase tracking-[0.45em] text-haze">
          Keep scrolling — walk through the gallery
        </motion.p>
        <div className="absolute inset-x-0 bottom-10 flex justify-center">
          <Link href="/gallery" className="glass-pill">Open the full gallery <ArrowUpRight className="size-4" /></Link>
        </div>
        {/* Accessible list of what the 3D scene shows. */}
        <ul className="sr-only">{photos.map((p, i) => <li key={i}>{p.alt}</li>)}</ul>
      </div>
    </section>
  );
}
