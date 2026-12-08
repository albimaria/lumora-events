'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { PHOTOS, type SitePhoto } from '@/lib/media';
import { InkShape, Sparkle } from '../ui/InkShape';

const PIECES: { photo: SitePhoto; className: string; speed: number; rotate: number }[] = [
  { photo: PHOTOS.bride, className: 'left-[4%] top-[6%] w-[46%] aspect-[2/3] z-20', speed: -90, rotate: -4 },
  { photo: PHOTOS.floralArch, className: 'right-[2%] top-0 w-[48%] aspect-[3/2] z-10', speed: 40, rotate: 3 },
  { photo: PHOTOS.banquet, className: 'right-[8%] top-[38%] w-[38%] aspect-[2/3] z-30', speed: -150, rotate: 5 },
  { photo: PHOTOS.shore, className: 'left-[18%] bottom-[2%] w-[42%] aspect-[3/2] z-30', speed: 70, rotate: -2 },
];

function Piece({ piece, progress, still }: { piece: (typeof PIECES)[number]; progress: MotionValue<number>; still: boolean }) {
  const y = useTransform(progress, [0, 1], [-piece.speed / 2, piece.speed / 2]);
  const rotate = useTransform(progress, [0, 1], [piece.rotate - 2, piece.rotate + 2]);
  return (
    <motion.figure style={still ? { rotate: piece.rotate } : { y, rotate }} className={`photo-frame absolute rounded-sm ${piece.className}`}>
      <Image src={piece.photo.src} alt={piece.photo.alt} fill sizes="(min-width:1024px) 22vw, 45vw" className="object-cover" />
    </motion.figure>
  );
}

/** "We design your vision" — overlapping, tilted photographs on ink shapes, each drifting at its own scroll speed. */
export function ParallaxCollage() {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const shapeY = useTransform(scrollYProgress, [0, 1], [60, -60]);

  return (
    <section ref={ref} className="relative overflow-hidden py-28 sm:py-36">
      <div className="container-lux grid items-center gap-16 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="relative z-10">
          <p className="eyebrow">The studio</p>
          <h2 className="mt-6 text-5xl leading-[1.02] text-ivory sm:text-6xl lg:text-7xl">
            We design <br />your <span className="script-accent">vision</span>
          </h2>
          <p className="mt-8 max-w-md text-base leading-relaxed text-mist sm:text-lg">
            We are a small team of planners, designers and producers. Great events feel effortless to guests because every detail was decided long before the doors opened.
          </p>
          <dl className="mt-10 grid max-w-md grid-cols-2 gap-6 border-t border-white/[0.08] pt-8">
            <div>
              <dt className="font-display text-2xl text-gold-200">End-to-end</dt>
              <dd className="mt-1 text-sm text-mist">Concept, vendors, logistics and on-the-day production.</dd>
            </div>
            <div>
              <dt className="font-display text-2xl text-gold-200">Pan-South India</dt>
              <dd className="mt-1 text-sm text-mist">Puducherry, Chennai, Bengaluru and destination venues.</dd>
            </div>
          </dl>
          <Link href="/about" className="glass-pill mt-10">Our story <ArrowUpRight className="size-4" /></Link>
        </div>

        <div className="relative mx-auto aspect-[1/1.05] w-full max-w-2xl">
          <motion.div style={still ? undefined : { y: shapeY }} className="absolute inset-0">
            <InkShape variant={0} tone="b" className="-left-[6%] top-[10%] h-[70%] w-[70%]" />
            <InkShape variant={2} tone="a" className="-right-[8%] bottom-[-4%] h-[62%] w-[66%]" />
          </motion.div>
          {PIECES.map((p) => <Piece key={p.photo.src} piece={p} progress={scrollYProgress} still={still} />)}
          <Sparkle className="left-[48%] top-[2%] z-40" size={26} />
          <Sparkle className="right-[2%] top-[34%] z-40" size={16} delay={1.2} />
          <Sparkle className="left-[6%] bottom-[22%] z-40" size={20} delay={2.1} />
          <Sparkle className="left-[60%] bottom-[4%] z-40" size={12} delay={0.6} />
        </div>
      </div>
    </section>
  );
}
