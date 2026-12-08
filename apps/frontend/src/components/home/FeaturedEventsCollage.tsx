import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { clsx } from 'clsx';
import type { EventItem } from '@/lib/types';
import { Reveal } from '../ui/Reveal';
import { InkShape, Sparkle } from '../ui/InkShape';

// Irregular, editorial placement — deliberately not a tidy grid.
const SLOTS = [
  { box: 'lg:col-start-1 lg:col-span-5 lg:row-start-1', ratio: 'aspect-[4/5]', tilt: '-rotate-2' },
  { box: 'lg:col-start-7 lg:col-span-6 lg:row-start-1 lg:mt-32', ratio: 'aspect-[3/2]', tilt: 'rotate-1' },
  { box: 'lg:col-start-2 lg:col-span-4 lg:row-start-2 lg:mt-20', ratio: 'aspect-[3/2]', tilt: 'rotate-2' },
  { box: 'lg:col-start-7 lg:col-span-4 lg:row-start-2 lg:mt-16', ratio: 'aspect-[4/5]', tilt: '-rotate-1' },
  { box: 'lg:col-start-4 lg:col-span-5 lg:row-start-3 lg:mt-16', ratio: 'aspect-[16/10]', tilt: 'rotate-1' },
];

/** Featured events from the CMS, laid out as a staggered black-and-white collage that blooms into colour on hover. */
export function FeaturedEventsCollage({ events }: { events: EventItem[] }) {
  if (events.length === 0) return null;
  return (
    <div className="relative mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-0">
      <InkShape variant={1} tone="b" className="-left-24 top-24 hidden h-[28rem] w-[30rem] opacity-80 lg:block" />
      <InkShape variant={2} tone="a" className="-right-20 top-[46%] hidden h-[26rem] w-[28rem] lg:block" />
      <Sparkle className="left-[44%] top-10 hidden lg:block" size={24} />
      <Sparkle className="right-[6%] top-[30%] hidden lg:block" size={14} delay={1.4} />
      {events.slice(0, SLOTS.length).map((e, i) => {
        const slot = SLOTS[i];
        return (
          <Reveal key={e.id} delay={(i % 2) * 0.1} className={clsx('relative', slot.box)}>
            <Link href={`/events#${e.slug}`} className="group block">
              <div className={clsx('photo-frame transition duration-700 ease-[var(--ease-lux)] group-hover:rotate-0 group-hover:scale-[1.02]', slot.ratio, slot.tilt)}>
                {e.imageUrl ? (
                  <Image
                    src={e.imageUrl}
                    alt={e.imageAlt ?? e.title}
                    fill
                    sizes="(min-width:1024px) 40vw, (min-width:640px) 50vw, 100vw"
                    className="object-cover grayscale transition duration-[1.2s] ease-[var(--ease-lux)] group-hover:scale-105 group-hover:grayscale-0"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-plum to-ink-800" />
                )}
              </div>
              <div className="mt-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-gold-300">{e.category}{e.venue ? ` · ${e.venue}` : ''}</p>
                  <h3 className="mt-2 font-display text-2xl leading-tight text-ivory transition group-hover:text-gold-100 sm:text-3xl">{e.title}</h3>
                </div>
                <ArrowUpRight className="mt-1 size-5 shrink-0 text-haze transition group-hover:rotate-45 group-hover:text-gold-300" aria-hidden />
              </div>
            </Link>
          </Reveal>
        );
      })}
    </div>
  );
}
