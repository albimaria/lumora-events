import Image from 'next/image';
import type { ReactNode } from 'react';
import { PHOTOS } from '@/lib/media';
import { Breadcrumbs, type Crumb } from '../ui/Breadcrumbs';
import { InkShape, Sparkle } from '../ui/InkShape';

const POOL = [PHOTOS.bride, PHOTOS.champagne, PHOTOS.stringLights, PHOTOS.mandap, PHOTOS.banquet];

/**
 * Header for inner pages: cinematic slow-zoom backdrop, the page's single H1 on the left
 * and a floating stack of tilted photographs on the right (desktop).
 */
export function PageHero({ eyebrow, title, intro, image, imageAlt, crumbs }: {
  eyebrow: string; title: ReactNode; intro?: ReactNode; image: string; imageAlt: string; crumbs: Crumb[];
}) {
  // Two portrait companions, chosen deterministically per page so each hero differs.
  const seed = [...eyebrow].reduce((a, c) => a + c.charCodeAt(0), 0);
  const a = POOL[seed % POOL.length];
  const b = POOL[(seed + 2) % POOL.length];

  return (
    <section className="relative isolate overflow-hidden pt-32 pb-20 sm:pt-40 lg:min-h-[44rem] lg:pb-28">
      <Image src={image} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-30 [animation:kenburns_30s_ease-in-out_infinite_alternate]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--color-page)_0%,color-mix(in_oklab,var(--color-page)_88%,transparent)_45%,color-mix(in_oklab,var(--color-page)_55%,transparent)_100%)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-page to-transparent" />

      <div className="container-lux grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <Breadcrumbs items={crumbs} />
          <p className="eyebrow mt-10 animate-fade-up">{eyebrow}</p>
          <h1 className="mt-5 max-w-3xl animate-fade-up text-5xl leading-[1.02] text-ivory [animation-delay:120ms] sm:text-6xl lg:text-7xl">{title}</h1>
          {intro && <p className="mt-7 max-w-xl animate-fade-up text-lg leading-relaxed text-mist [animation-delay:240ms]">{intro}</p>}
        </div>

        <div aria-hidden className="relative hidden h-[30rem] animate-fade-up [animation-delay:300ms] lg:block">
          <InkShape variant={1} tone="b" className="left-[2%] top-[8%] h-[78%] w-[82%] opacity-90" />
          <InkShape variant={2} tone="a" className="-right-[6%] bottom-0 h-[50%] w-[60%]" />
          <figure className="photo-frame absolute left-[6%] top-[4%] aspect-[2/3] w-[46%] -rotate-6 animate-float">
            <Image src={a.src} alt="" fill sizes="16rem" className="object-cover" />
          </figure>
          <figure className="photo-frame absolute right-[4%] top-[14%] z-10 aspect-[3/2] w-[62%] rotate-3 animate-float [animation-delay:-2.5s]">
            <Image src={image} alt={imageAlt} fill sizes="24rem" className="object-cover" />
          </figure>
          <figure className="photo-frame absolute bottom-[2%] left-[30%] z-20 aspect-[2/3] w-[34%] rotate-[5deg] animate-float [animation-delay:-4.5s]">
            <Image src={b.src} alt="" fill sizes="12rem" className="object-cover" />
          </figure>
          <Sparkle className="left-[52%] top-0 z-30" size={22} />
          <Sparkle className="right-0 bottom-[30%] z-30" size={14} delay={1.5} />
        </div>
      </div>
    </section>
  );
}
