'use client';

import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { clsx } from 'clsx';
import { PHOTOS } from '@/lib/media';

// Clearly labelled sample testimonials — this is a demonstration site.
const TESTIMONIALS = [
  { quote: 'They turned a long list of family traditions into one calm, beautiful day. We actually got to enjoy our own wedding.', role: 'Wedding' },
  { quote: 'Our leadership summit ran to the minute. Speakers, AV, catering: every handover was invisible to our guests.', role: 'Corporate summit' },
  { quote: 'A rooftop sixtieth that felt personal in every detail, from the menu to the memory book.', role: 'Private celebration' },
];

export function TestimonialCarousel() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const n = TESTIMONIALS.length;
  const go = useCallback((d: number) => setI((v) => (v + d + n) % n), [n]);

  useEffect(() => {
    if (reduce || paused) return;
    const id = window.setInterval(() => go(1), 7000);
    return () => window.clearInterval(id);
  }, [reduce, paused, go]);

  const t = TESTIMONIALS[i];
  return (
    <section
      aria-roledescription="carousel"
      aria-labelledby="testimonials-title"
      className="relative isolate overflow-hidden py-32 sm:py-40"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Image src={PHOTOS.champagne.src} alt="" fill sizes="100vw" className="-z-20 object-cover [animation:kenburns_24s_ease-in-out_infinite_alternate]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--color-page)_0%,color-mix(in_oklab,var(--color-page)_80%,transparent)_45%,color-mix(in_oklab,var(--color-page)_55%,transparent)_100%)]" />

      <div className="container-lux">
        <p className="eyebrow">Kind words</p>
        <h2 id="testimonials-title" className="mt-4 font-script text-6xl leading-none text-gold-300 sm:text-8xl">Testimonials</h2>

        <div className="mt-12 min-h-[15rem] max-w-3xl sm:min-h-[13rem]" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.figure
              key={i}
              initial={reduce ? false : { opacity: 0, y: 24, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={reduce ? undefined : { opacity: 0, y: -18, filter: 'blur(6px)' }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <blockquote className="font-display text-3xl leading-snug text-ivory sm:text-[2.6rem]">“{t.quote}”</blockquote>
              <figcaption className="mt-8 flex items-center gap-4 text-sm">
                <span className="h-px w-10 bg-gold-300" aria-hidden />
                <span className="font-semibold text-ivory">Sample client</span>
                <span className="text-haze">{t.role} · demo testimonial</span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        <div className="mt-10 flex items-center gap-6">
          <button type="button" onClick={() => go(-1)} aria-label="Previous testimonial" className="grid size-12 place-items-center rounded-full border border-gold-300/40 text-gold-200 backdrop-blur transition hover:bg-gold-300 hover:text-on-gold"><ArrowLeft className="size-5" /></button>
          <button type="button" onClick={() => go(1)} aria-label="Next testimonial" className="grid size-12 place-items-center rounded-full border border-gold-300/40 text-gold-200 backdrop-blur transition hover:bg-gold-300 hover:text-on-gold"><ArrowRight className="size-5" /></button>
          <div className="flex gap-2">
            {TESTIMONIALS.map((_, k) => (
              <button key={k} type="button" onClick={() => setI(k)} aria-label={`Show testimonial ${k + 1}`} aria-current={k === i} className={clsx('h-1.5 rounded-full transition-all duration-500', k === i ? 'w-8 bg-gold-300' : 'w-1.5 bg-white/30')} />
            ))}
          </div>
        </div>
        <p className="mt-8 text-xs text-haze">Sample testimonials shown for demonstration purposes.</p>
      </div>
    </section>
  );
}
