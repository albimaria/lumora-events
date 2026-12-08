'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Film, ImageIcon, Images, Loader2, Play, X } from 'lucide-react';
import { clsx } from 'clsx';
import type { Category, GalleryItem, Paged } from '@/lib/types';
import { EmptyState } from '../ui/EmptyState';

type TypeFilter = 'ALL' | 'IMAGE' | 'VIDEO';

/**
 * Public gallery: filter by category and media type, load more (paginated API),
 * and a keyboard-accessible lightbox with video playback.
 */
export function GalleryExplorer({ initial, categories, pageSize = 12 }: { initial: Paged<GalleryItem>; categories: Category[]; pageSize?: number }) {
  const [items, setItems] = useState(initial.data);
  const [meta, setMeta] = useState(initial.meta);
  const [category, setCategory] = useState('');
  const [type, setType] = useState<TypeFilter>('ALL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const firstRender = useRef(true);

  // A live refresh hands us new server data: show it (or re-run the active filter).
  const initialKey = `${initial.meta.total}:${initial.data.map((g) => `${g.id}@${g.updatedAt}`).join(',')}`;
  const [seenKey, setSeenKey] = useState(initialKey);
  const [reloadTick, setReloadTick] = useState(0);
  if (initialKey !== seenKey) {
    setSeenKey(initialKey);
    if (!category && type === 'ALL') {
      setItems(initial.data);
      setMeta(initial.meta);
      setActive(null);
    } else {
      setReloadTick((t) => t + 1);
    }
  }

  const load = useCallback(
    async (page: number, append: boolean) => {
      setLoading(true);
      setError(null);
      const qs = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (category) qs.set('category', category);
      if (type !== 'ALL') qs.set('type', type);
      try {
        const res = await fetch(`/api/v1/gallery?${qs}`);
        if (!res.ok) throw new Error();
        const body: Paged<GalleryItem> = await res.json();
        setItems((prev) => (append ? [...prev, ...body.data] : body.data));
        setMeta(body.meta);
      } catch {
        setError('We couldn’t load the gallery right now. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [category, type, pageSize],
  );

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    void load(1, false);
  }, [load, reloadTick]);

  const close = () => setActive(null);
  const step = useCallback((dir: 1 | -1) => setActive((i) => (i === null ? i : (i + dir + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [active, step]);

  const current = active !== null ? items[active] : null;

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          {[{ slug: '', name: 'All work' }, ...categories].map((c) => (
            <button
              key={c.slug || 'all'}
              type="button"
              aria-pressed={category === c.slug}
              onClick={() => setCategory(c.slug)}
              className={clsx(
                'rounded-full border px-4 py-2 text-xs font-semibold tracking-wide transition',
                category === c.slug ? 'border-gold-300 bg-gold-300 text-on-gold' : 'border-white/10 text-mist hover:border-gold-300/40 hover:text-ivory',
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Filter by media type" className="flex rounded-full border border-white/10 p-1">
          {([['ALL', 'All', Images], ['IMAGE', 'Photos', ImageIcon], ['VIDEO', 'Videos', Film]] as const).map(([val, label, Icon]) => (
            <button
              key={val}
              type="button"
              aria-pressed={type === val}
              onClick={() => setType(val)}
              className={clsx('inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition', type === val ? 'bg-white/10 text-ivory' : 'text-haze hover:text-ivory')}
            >
              <Icon className="size-3.5" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-xs text-haze" aria-live="polite">
        {loading && !items.length ? 'Loading…' : `${meta.total} ${meta.total === 1 ? 'item' : 'items'}`}
      </p>

      {error && <p role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{error}</p>}

      {/* Grid */}
      {items.length === 0 && !loading ? (
        <div className="mt-8">
          <EmptyState icon={Images} title="Nothing here yet">
            New photos and videos appear here as soon as they are published. Try another filter.
          </EmptyState>
        </div>
      ) : (
        <ul className={clsx('mt-10 columns-1 gap-7 sm:columns-2 lg:columns-3', loading && 'opacity-60 transition')}>
          {items.map((item, i) => (
            <li key={item.id} className="mb-7 break-inside-avoid">
              <motion.figure
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.7, delay: (i % 3) * 0.06 }}
                className={clsx(
                  'photo-frame group bg-ink-800 transition-transform duration-700 ease-[var(--ease-lux)] hover:z-10 hover:rotate-0 hover:scale-[1.02]',
                  i % 4 === 1 && 'rotate-1',
                  i % 4 === 3 && '-rotate-1',
                )}
              >
                <button type="button" onClick={() => setActive(i)} className="block w-full text-left" aria-label={`Open ${item.type === 'VIDEO' ? 'video' : 'image'}: ${item.title}`}>
                  {item.type === 'IMAGE' ? (
                    <Image
                      src={item.url}
                      alt={item.altText ?? item.title}
                      title={item.title}
                      width={item.width ?? 1200}
                      height={item.height ?? 800}
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="h-auto w-full transition duration-[1.2s] ease-[var(--ease-lux)] group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="relative aspect-video w-full">
                      {item.thumbnailUrl ? (
                        <Image src={item.thumbnailUrl} alt={item.title} fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
                      ) : (
                        <video src={`${item.url}#t=0.5`} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
                      )}
                      <span className="absolute inset-0 grid place-items-center">
                        <span className="grid size-16 place-items-center rounded-full border border-gold-200/60 bg-ink-950/50 backdrop-blur transition group-hover:scale-110">
                          <Play className="ml-1 size-6 fill-gold-200 text-gold-200" aria-hidden />
                        </span>
                      </span>
                    </div>
                  )}
                  <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-ink-950/95 via-ink-950/50 to-transparent p-5 pt-16 opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                    {item.category && <span className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-gold-300">{item.category.name}</span>}
                    <span className="mt-1 block font-display text-xl text-ivory">{item.title}</span>
                    {item.caption && <span className="mt-1 block text-xs text-mist">{item.caption}</span>}
                  </figcaption>
                </button>
              </motion.figure>
            </li>
          ))}
        </ul>
      )}

      {meta.page < meta.totalPages && (
        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => load(meta.page + 1, true)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full border border-gold-300/40 px-7 py-3 text-sm font-semibold text-gold-100 transition hover:bg-gold-300/10 disabled:opacity-50"
          >
            {loading && <Loader2 className="size-4 animate-spin" />} Load more
          </button>
        </div>
      )}

      {/* Lightbox */}
      <AnimatePresence>
        {current && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={current.title}
            className="fixed inset-0 z-[100] flex flex-col bg-ink-950/95 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          >
            <div className="flex items-center justify-between p-4 sm:p-6" onClick={(e) => e.stopPropagation()}>
              <p className="text-xs text-haze">{(active ?? 0) + 1} / {items.length}</p>
              <button type="button" onClick={close} aria-label="Close" autoFocus className="grid size-11 place-items-center rounded-full border border-white/15 text-ivory hover:bg-white/10">
                <X className="size-5" />
              </button>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20" onClick={(e) => e.stopPropagation()}>
              <motion.div key={current.id} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }} className="relative h-full w-full max-w-6xl">
                {current.type === 'IMAGE' ? (
                  <Image src={current.url} alt={current.altText ?? current.title} fill sizes="100vw" className="object-contain" />
                ) : (
                  <video src={current.url} poster={current.thumbnailUrl ?? undefined} controls autoPlay playsInline className="h-full w-full object-contain">
                    Your browser does not support HTML5 video.
                  </video>
                )}
              </motion.div>
              {items.length > 1 && (
                <>
                  <button type="button" onClick={() => step(-1)} aria-label="Previous" className="absolute left-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-ink-950/60 text-ivory hover:bg-white/10 sm:left-6">
                    <ChevronLeft className="size-5" />
                  </button>
                  <button type="button" onClick={() => step(1)} aria-label="Next" className="absolute right-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-ink-950/60 text-ivory hover:bg-white/10 sm:right-6">
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
            </div>
            <div className="mx-auto w-full max-w-3xl p-6 text-center" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-2xl text-ivory">{current.title}</h2>
              {(current.caption || current.description) && <p className="mt-2 text-sm text-mist">{current.caption ?? current.description}</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
