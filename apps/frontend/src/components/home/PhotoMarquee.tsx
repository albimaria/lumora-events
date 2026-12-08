import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';

export interface StripPhoto { src: string; alt: string }

/** "Follow along" — a slowly drifting, slightly tilted strip of photographs. */
export function PhotoMarquee({ photos, instagram }: { photos: StripPhoto[]; instagram?: string }) {
  if (photos.length === 0) return null;
  const loop = [...photos, ...photos];
  return (
    <section className="relative overflow-hidden py-28" aria-labelledby="follow-title">
      <div className="container-lux flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
        <h2 id="follow-title" className="text-5xl leading-none text-ivory sm:text-6xl">
          Follow <span className="script-accent">along</span>
        </h2>
        {instagram && (
          <a href={instagram} target="_blank" rel="noopener noreferrer" className="glass-pill">Instagram <ArrowUpRight className="size-4" /></a>
        )}
      </div>
      <div className="mt-14 -rotate-3 scale-105 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
        <ul className="flex w-max gap-5 [animation:marquee-x_60s_linear_infinite] hover:[animation-play-state:paused]">
          {loop.map((p, i) => (
            <li key={i} aria-hidden={i >= photos.length} className={`photo-frame relative h-72 w-56 shrink-0 rounded-sm sm:h-80 sm:w-64 ${i % 3 === 1 ? 'translate-y-6' : i % 3 === 2 ? '-translate-y-4' : ''}`}>
              <Image src={p.src} alt={i >= photos.length ? '' : p.alt} fill sizes="16rem" className="object-cover transition duration-700 hover:scale-105" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
