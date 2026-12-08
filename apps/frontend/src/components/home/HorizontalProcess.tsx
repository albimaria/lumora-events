'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { PHOTOS, type SitePhoto } from '@/lib/media';

const STEPS: { title: string; text: string; photo: SitePhoto }[] = [
  { title: 'Discovery call', text: 'We listen first: the date, the guests, the traditions, the budget and, above all, the feeling you want people to leave with.', photo: PHOTOS.hands },
  { title: 'Concept & budget', text: 'A concept board of colour, light, flow and story, with an itemised estimate and honest trade-offs.', photo: PHOTOS.mandap },
  { title: 'Design & vendors', text: 'Venues, décor, catering, music and logistics, confirmed in writing, with a backup for every outdoor moment.', photo: PHOTOS.banquet },
  { title: 'Rehearse & refine', text: 'Minute-by-minute run-sheets, site walk-throughs and a rehearsal, so the day holds no surprises.', photo: PHOTOS.chandelier },
  { title: 'The day itself', text: 'One lead planner on site from setup to send-off, so you get to be a guest at your own celebration.', photo: PHOTOS.stringLights },
];

/** Pinned section: scrolling down slides the five planning steps sideways (desktop). Stacks vertically on small screens. */
export function HorizontalProcess() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, (v) => -v * distance);
  const bar = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const wide = window.matchMedia('(min-width: 1024px)').matches && !reduce;
      setDistance(wide ? Math.max(0, el.scrollWidth - window.innerWidth) : 0);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [reduce]);

  const pinned = distance > 0;

  return (
    <section ref={section} aria-labelledby="process-title" className="relative" style={pinned ? { height: `calc(100vh + ${distance}px)` } : undefined}>
      <div className={pinned ? 'sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden' : 'py-28'}>
        <div className="container-lux flex items-end justify-between gap-8">
          <div>
            <p className="eyebrow">How we work</p>
            <h2 id="process-title" className="mt-5 text-5xl leading-[1.02] text-ivory sm:text-6xl">
              Five <span className="script-accent">steps</span> to your day
            </h2>
          </div>
          {pinned && (
            <div className="hidden w-56 lg:block" aria-hidden>
              <div className="h-px w-full bg-white/15"><motion.div style={{ width: bar }} className="h-px bg-gold-300" /></div>
              <p className="mt-3 text-right text-[0.65rem] uppercase tracking-[0.35em] text-haze">Scroll to move along</p>
            </div>
          )}
        </div>

        <motion.div ref={track} style={pinned ? { x } : undefined} className="mt-14 flex flex-col gap-14 px-5 sm:px-8 lg:w-max lg:flex-row lg:gap-10 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-24">
          {STEPS.map((s, i) => (
            <article key={s.title} className="group relative flex flex-col gap-6 sm:flex-row lg:w-[40rem] lg:items-center">
              <div className={`photo-frame aspect-[4/3] w-full shrink-0 sm:aspect-[4/5] sm:w-64 ${i % 2 ? 'lg:translate-y-10 lg:rotate-2' : 'lg:-translate-y-6 lg:-rotate-2'}`}>
                <Image src={s.photo.src} alt={s.photo.alt} fill sizes="(min-width:640px) 16rem, 100vw" className="object-cover transition duration-[1.2s] group-hover:scale-105" />
              </div>
              <div>
                <span className="font-display text-7xl leading-none text-gold-300/40 lg:text-8xl">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-2 font-display text-3xl text-ivory sm:text-4xl">{s.title}</h3>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-mist">{s.text}</p>
              </div>
            </article>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
