import Image from 'next/image';
import { Check, Sparkles } from 'lucide-react';
import { serviceIcon } from '@/lib/service-icons';
import { PageHero } from '@/components/site/PageHero';
import { CtaBand } from '@/components/site/CtaBand';
import { Reveal } from '@/components/ui/Reveal';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { InkShape, Sparkle } from '@/components/ui/InkShape';
import { JsonLd } from '@/components/ui/JsonLd';
import { apiSafe } from '@/lib/api-server';
import { pageMetadata } from '@/lib/metadata';
import { absoluteUrl } from '@/lib/site';
import type { ServiceItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  return pageMetadata('services', '/services', {
    title: 'Event Planning Services | Weddings, Corporate & More',
    description: 'Wedding planning, corporate events, conferences, product launches, birthdays and private parties.',
  });
}

export default async function ServicesPage() {
  const services = await apiSafe<ServiceItem[]>('/services', []);

  return (
    <>
      <PageHero
        eyebrow="Services"
        title={<>Everything an event needs, under one <span className="script-accent">roof</span></>}
        intro="Choose full planning, partial planning or on-the-day coordination. Every service includes a dedicated lead planner."
        image="/images/events/chandelier-dinner-hall.webp"
        imageAlt="Banquet hall with crystal chandeliers"
        crumbs={[{ name: 'Services', href: '/services' }]}
      />

      <section className="container-lux">
        {services.length === 0 ? (
          <EmptyState icon={Sparkles} title="Services coming soon">Our service list is being updated.</EmptyState>
        ) : (
          <div className="space-y-24 sm:space-y-32">
            {services.map((s, i) => {
              const Icon = serviceIcon(s.icon);
              const flip = i % 2 === 1;
              return (
                <article key={s.id} id={s.slug} className="grid scroll-mt-32 items-center gap-10 lg:grid-cols-2 lg:gap-20">
                  <Reveal className={flip ? 'lg:order-2' : ''}>
                    <div className="group relative mx-auto aspect-[5/4] w-full max-w-xl">
                      <InkShape variant={(i % 3) as 0 | 1 | 2} tone={flip ? 'a' : 'b'} className={flip ? '-right-[6%] top-[6%] h-[92%] w-[86%]' : '-left-[6%] top-[6%] h-[92%] w-[86%]'} />
                      <div className={`photo-frame absolute inset-[6%] transition duration-700 ease-[var(--ease-lux)] group-hover:rotate-0 ${flip ? 'rotate-2' : '-rotate-2'}`}>
                        {s.imageUrl && (
                          <Image src={s.imageUrl} alt={s.imageAlt ?? s.title} fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover transition duration-[1.6s] ease-[var(--ease-lux)] group-hover:scale-105" />
                        )}
                      </div>
                      <span aria-hidden className={`absolute -top-6 font-script text-8xl leading-none text-gold-300 ${flip ? 'right-2' : 'left-2'}`}>{String(i + 1).padStart(2, '0')}</span>
                      <Sparkle className={flip ? 'left-[4%] bottom-[10%]' : 'right-[4%] bottom-[10%]'} size={18} delay={i * 0.7} />
                    </div>
                  </Reveal>
                  <Reveal delay={0.1}>
                    <span className="grid size-14 place-items-center rounded-2xl border border-gold-400/30 bg-gold-400/10">
                      <Icon className="size-6 text-gold-300" strokeWidth={1.5} aria-hidden />
                    </span>
                    <h2 className="mt-6 text-4xl text-ivory sm:text-5xl">{s.title}</h2>
                    <p className="mt-3 font-display text-xl italic text-gold-200">{s.tagline}</p>
                    <p className="mt-5 leading-relaxed text-mist">{s.description}</p>
                    {s.features.length > 0 && (
                      <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                        {s.features.map((f) => (
                          <li key={f} className="flex items-start gap-3 text-sm text-ivory/85">
                            <Check className="mt-0.5 size-4 shrink-0 text-gold-400" aria-hidden /> {f}
                          </li>
                        ))}
                      </ul>
                    )}
                    <ButtonLink href={`/contact?subject=${encodeURIComponent(s.title)}`} variant="outline" className="mt-9">Enquire about {s.title.toLowerCase()}</ButtonLink>
                  </Reveal>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Lumora Events services',
          itemListElement: services.map((s, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: { '@type': 'Service', name: s.title, description: s.tagline, url: absoluteUrl(`/services#${s.slug}`), provider: { '@type': 'Organization', name: 'Lumora Events' } },
          })),
        }}
      />
      <CtaBand />
    </>
  );
}
