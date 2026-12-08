'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { clsx } from 'clsx';

export interface CoverflowItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  alt: string;
  href: string;
}

/**
 * 3D coverflow: panels arranged on a curved stage with CSS perspective.
 * Drag or swipe, use the arrow keys or buttons. Autoplay pauses on hover/focus and is
 * disabled for reduced motion.
 */
export function Coverflow({ items, label }: { items: CoverflowItem[]; label: string }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const n = items.length;

  const go = useCallback((dir: number) => setActive((a) => (a + dir + n) % n), [n]);

  useEffect(() => {
    if (reduce || paused || n < 2) return;
    const id = window.setInterval(() => go(1), 4800);
    return () => window.clearInterval(id);
  }, [reduce, paused, n, go]);

  if (n === 0) return null;
  if (active >= n) setActive(0);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  const onDown = (e: PointerEvent) => { drag.current = { x: e.clientX, moved: false }; };
  const onUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKey}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300/60"
    >
      <div
        className="relative h-[30rem] touch-pan-y select-none [perspective:1600px] sm:h-[34rem]"
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => { drag.current = null; }}
      >
        {items.map((item, i) => {
          // Shortest signed distance on the ring, so the carousel loops seamlessly.
          let off = i - active;
          if (off > n / 2) off -= n;
          if (off < -n / 2) off += n;
          const abs = Math.abs(off);
          const visible = abs <= 2;
          return (
            <article
              key={item.id}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}: ${item.title}`}
              aria-hidden={off !== 0}
              onClick={() => off !== 0 && setActive(i)}
              className={clsx(
                'absolute left-1/2 top-0 h-full w-[17rem] -ml-[8.5rem] sm:w-[21rem] sm:-ml-[10.5rem]',
                'transition-[transform,opacity,filter] duration-[900ms] ease-[var(--ease-lux)] [transform-style:preserve-3d]',
                off !== 0 && 'cursor-pointer',
              )}
              style={{
                transform: `translateX(${off * 62}%) translateZ(${-abs * 190}px) rotateY(${-off * 38}deg)`,
                opacity: visible ? 1 - abs * 0.22 : 0,
                filter: off === 0 ? 'none' : `brightness(${1 - abs * 0.25}) saturate(${1 - abs * 0.3})`,
                zIndex: 50 - abs,
                pointerEvents: visible ? 'auto' : 'none',
              }}
            >
              <div className="relative h-full overflow-hidden rounded-[1.75rem] border border-gold-300/35 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.7)]">
                <Image src={item.image} alt={item.alt} fill sizes="(min-width:640px) 21rem, 17rem" draggable={false} className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0b]/90 via-[#0a0a0b]/20 to-transparent" />
                {/* glass rim */}
                <div className="pointer-events-none absolute inset-2 rounded-[1.4rem] border border-white/15" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="font-display text-sm tracking-[0.3em] text-[#eed89c]">{String(i + 1).padStart(2, '0')}</p>
                  <h3 className="mt-2 flex items-end justify-between gap-3 font-display text-3xl leading-tight text-[#f7f2e7]">
                    {off === 0 ? (
                      <Link href={item.href} className="after:absolute after:inset-0" draggable={false}>{item.title}</Link>
                    ) : (
                      <span>{item.title}</span>
                    )}
                    <ArrowUpRight className="mb-1 size-6 shrink-0 text-[#eed89c]" aria-hidden />
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm text-[#d9d2c4]">{item.subtitle}</p>
                </div>
              </div>
              {/* floor reflection */}
              <div aria-hidden className="absolute -bottom-3 left-[8%] right-[8%] h-6 rounded-[50%] bg-black/40 blur-xl" />
            </article>
          );
        })}
      </div>

      <div className="mt-10 flex items-center justify-center gap-6">
        <button type="button" onClick={() => go(-1)} aria-label="Previous" className="grid size-12 place-items-center rounded-full border border-gold-300/40 text-gold-200 transition hover:bg-gold-300 hover:text-on-gold">
          <ArrowLeft className="size-5" />
        </button>
        <div className="flex gap-2" role="tablist" aria-label="Choose slide">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={item.title}
              onClick={() => setActive(i)}
              className={clsx('h-1.5 rounded-full transition-all duration-500', i === active ? 'w-8 bg-gold-300' : 'w-1.5 bg-white/25 hover:bg-white/50')}
            />
          ))}
        </div>
        <button type="button" onClick={() => go(1)} aria-label="Next" className="grid size-12 place-items-center rounded-full border border-gold-300/40 text-gold-200 transition hover:bg-gold-300 hover:text-on-gold">
          <ArrowRight className="size-5" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{`Showing ${items[active]?.title}`}</p>
    </div>
  );
}
