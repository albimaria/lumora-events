import Image from 'next/image';
import Link from 'next/link';
import { CalendarDays, MapPin, Sparkles, Users } from 'lucide-react';
import { clsx } from 'clsx';
import { PageHero } from '@/components/site/PageHero';
import { CtaBand } from '@/components/site/CtaBand';
import { Reveal } from '@/components/ui/Reveal';
import { InkShape, Sparkle } from '@/components/ui/InkShape';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiSafe, emptyPage } from '@/lib/api-server';
import { pageMetadata } from '@/lib/metadata';
import { formatDate } from '@/lib/format';
import type { EventItem, Paged } from '@/lib/types';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  return pageMetadata('events', '/events', {
    title: 'Events Portfolio | Weddings, Conferences & Launches',
    description: 'Explore event formats we design: coastal weddings, heritage receptions, leadership summits and product reveals.',
  });
}

function EventMeta({ e }: { e: EventItem }) {
  return (
    <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-mist">
      {e.venue && <div className="flex items-center gap-1.5"><dt className="sr-only">Venue</dt><MapPin className="size-3.5 text-gold-400" aria-hidden /><dd>{e.venue}</dd></div>}
      {e.guestCount && <div className="flex items-center gap-1.5"><dt className="sr-only">Guests</dt><Users className="size-3.5 text-gold-400" aria-hidden /><dd>{e.guestCount} guests</dd></div>}
      {e.eventDate && <div className="flex items-center gap-1.5"><dt className="sr-only">Date</dt><CalendarDays className="size-3.5 text-gold-400" aria-hidden /><dd>{formatDate(e.eventDate)}</dd></div>}
    </dl>
  );
}

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const [all, categories] = await Promise.all([
    apiSafe<Paged<EventItem>>(`/events?limit=50${category ? `&category=${encodeURIComponent(category)}` : ''}`, emptyPage()),
    apiSafe<string[]>('/events/categories', []),
  ]);
  const featured = category ? [] : all.data.filter((e) => e.featured);
  const rest = category ? all.data : all.data.filter((e) => !e.featured);

  return (
    <>
      <PageHero
        eyebrow="Events"
        title={<>Formats we love to bring to <span className="script-accent">life</span></>}
        intro="A look at the kinds of events we design and produce, from intimate suppers to thousand-guest celebrations. Portfolio entries on this demo site are illustrative."
        image="/images/events/seaside-ceremony.webp"
        imageAlt="Seaside ceremony with floral arch"
        crumbs={[{ name: 'Events', href: '/events' }]}
      />

      <section className="container-lux">
        <nav aria-label="Event categories" className="flex flex-wrap gap-2">
          {['', ...categories].map((c) => (
            <Link
              key={c || 'all'}
              href={c ? `/events?category=${encodeURIComponent(c)}` : '/events'}
              aria-current={(category ?? '') === c ? 'page' : undefined}
              scroll={false}
              className={clsx(
                'rounded-full border px-4 py-2 text-xs font-semibold tracking-wide transition',
                (category ?? '') === c ? 'border-gold-300 bg-gold-300 text-on-gold' : 'border-white/10 text-mist hover:border-gold-300/40 hover:text-ivory',
              )}
            >
              {c || 'All events'}
            </Link>
          ))}
        </nav>

        {all.data.length === 0 && (
          <div className="mt-12"><EmptyState icon={Sparkles} title="No events in this category yet" /></div>
        )}

        {featured.length > 0 && (
          <div className="mt-20 space-y-28 sm:space-y-36">
            <h2 className="sr-only">Featured events</h2>
            {featured.map((e, i) => {
              const flip = i % 2 === 1;
              return (
                <article key={e.id} id={e.slug} className="group grid scroll-mt-32 items-center gap-12 lg:grid-cols-12">
                  <Reveal className={clsx('relative lg:col-span-7', flip && 'lg:order-2')}>
                    <div className="relative aspect-[4/3]">
                      <InkShape variant={(i % 3) as 0 | 1 | 2} tone={flip ? 'a' : 'b'} className={flip ? '-right-[5%] -top-[6%] h-[80%] w-[70%]' : '-left-[5%] -top-[6%] h-[80%] w-[70%]'} />
                      <div className={clsx('photo-frame absolute inset-[4%] transition duration-700 ease-[var(--ease-lux)] group-hover:rotate-0', flip ? 'rotate-2' : '-rotate-2')}>
                        {e.imageUrl && <Image src={e.imageUrl} alt={e.imageAlt ?? e.title} fill sizes="(min-width:1024px) 55vw, 100vw" className="object-cover transition duration-[1.6s] group-hover:scale-105" />}
                      </div>
                      <Sparkle className={flip ? 'left-0 bottom-[8%]' : 'right-0 bottom-[8%]'} size={20} delay={i * 0.6} />
                    </div>
                  </Reveal>
                  <Reveal delay={0.1} className="lg:col-span-5">
                    <p className="font-script text-5xl leading-none text-gold-300">Featured</p>
                    <p className="mt-6 text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-gold-300">{e.category}</p>
                    <h3 className="mt-3 text-4xl leading-tight text-ivory sm:text-5xl">{e.title}</h3>
                    <p className="mt-5 leading-relaxed text-mist">{e.description}</p>
                    <EventMeta e={e} />
                  </Reveal>
                </article>
              );
            })}
          </div>
        )}

        {rest.length > 0 && (
          <div className="mt-32">
            <h2 className="text-4xl text-ivory sm:text-5xl">{category ? category : <>More <span className="script-accent">formats</span></>}</h2>
            <div className="mt-14 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((e, i) => (
                <Reveal key={e.id} delay={(i % 3) * 0.07} className={clsx(i % 3 === 1 && 'lg:mt-20', i % 3 === 2 && 'lg:mt-8')}>
                  <article id={e.slug} className="group scroll-mt-32">
                    <div className={clsx('photo-frame transition duration-700 group-hover:rotate-0', i % 2 ? 'aspect-[4/5] rotate-1' : 'aspect-[4/3] -rotate-1')}>
                      {e.imageUrl && <Image src={e.imageUrl} alt={e.imageAlt ?? e.title} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover grayscale-[0.6] transition duration-[1.4s] group-hover:scale-105 group-hover:grayscale-0" />}
                    </div>
                    <p className="mt-6 text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-gold-300">{e.category}</p>
                    <h3 className="mt-2 text-3xl text-ivory">{e.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-mist">{e.description}</p>
                    <EventMeta e={e} />
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </section>

      <CtaBand title="Have an event in mind?" />
    </>
  );
}
