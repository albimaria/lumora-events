import Image from 'next/image';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Hero3D } from '@/components/three/Hero3D';
import { ButtonLink } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { Sparkle } from '@/components/ui/InkShape';
import { CtaBand } from '@/components/site/CtaBand';
import { Coverflow } from '@/components/home/Coverflow';
import { FeaturedEventsCollage } from '@/components/home/FeaturedEventsCollage';
import { FlyThrough } from '@/components/home/FlyThrough';
import { HorizontalProcess } from '@/components/home/HorizontalProcess';
import { JournalSlider } from '@/components/home/JournalSlider';
import { ParallaxCollage } from '@/components/home/ParallaxCollage';
import { PhotoMarquee } from '@/components/home/PhotoMarquee';
import { TestimonialCarousel } from '@/components/home/TestimonialCarousel';
import { apiSafe, emptyPage, getSettings } from '@/lib/api-server';
import { PHOTOS, sameOrigin } from '@/lib/media';
import { pageMetadata } from '@/lib/metadata';
import type { BlogCard, EventItem, GalleryItem, Paged, ServiceItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  return pageMetadata('home', '/', {
    title: 'Lumora Events | Luxury Wedding & Event Planners',
    description: 'Design-led planning for weddings, corporate events, conferences and private celebrations across South India.',
  });
}

const FORMATS = ['Weddings', 'Sangeet & Mehendi', 'Conferences', 'Product Launches', 'Award Nights', 'Birthdays', 'Rooftop Suppers', 'Destination Weddings'];

export default async function HomePage() {
  const [services, gallery, featured, blogs, settings] = await Promise.all([
    apiSafe<ServiceItem[]>('/services', []),
    apiSafe<Paged<GalleryItem>>('/gallery?limit=14&type=IMAGE', emptyPage()),
    apiSafe<Paged<EventItem>>('/events?featured=true&limit=5', emptyPage()),
    apiSafe<Paged<BlogCard>>('/blogs?limit=6', emptyPage()),
    getSettings(),
  ]);

  // Fall back to site photography when a service has no image of its own.
  const fallback = [PHOTOS.fireRitual, PHOTOS.launch, PHOTOS.chandelier, PHOTOS.rooftop, PHOTOS.headTable, PHOTOS.mandap, PHOTOS.champagne];
  const coverflow = services.map((s, i) => ({
    id: s.id,
    title: s.title,
    subtitle: s.tagline,
    image: s.imageUrl ?? fallback[i % fallback.length].src,
    alt: s.imageAlt ?? s.title,
    href: `/services#${s.slug}`,
  }));

  const flyPhotos = gallery.data.map((g) => ({
    src: sameOrigin(g.url),
    alt: g.altText ?? g.title,
    ratio: g.width && g.height ? g.width / g.height : 1.5,
  }));
  const strip = gallery.data.length >= 6
    ? gallery.data.map((g) => ({ src: g.url, alt: g.altText ?? g.title }))
    : Object.values(PHOTOS).slice(0, 10);

  return (
    <>
      {/* ---------------- HERO ---------------- */}
      <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden lg:items-center">
        <Image src="/images/events/chandelier-dinner-hall.webp" alt="" fill priority sizes="100vw" className="-z-30 object-cover opacity-30 [animation:kenburns_30s_ease-in-out_infinite_alternate]" />
        <div aria-hidden className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,var(--color-page)_0%,color-mix(in_oklab,var(--color-page)_85%,transparent)_40%,color-mix(in_oklab,var(--color-page)_40%,transparent)_100%)]" />
        <div className="absolute inset-0 -z-10">
          <Hero3D />
        </div>
        {/* Keeps the copy legible over the helix on small screens. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-page via-page/70 to-transparent lg:hidden" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-t from-page to-transparent" />

        <div className="container-lux relative w-full pb-28 pt-40 lg:pb-16">
          <div className="max-w-2xl">
            <p className="eyebrow animate-fade-up">Wedding &amp; event design studio · Puducherry</p>
            <h1 className="mt-7 animate-fade-up text-[3.4rem] leading-[0.95] text-ivory [animation-delay:120ms] [text-shadow:0_4px_40px_var(--color-page)] sm:text-7xl lg:text-[6.6rem]">
              Celebrations, <span className="script-accent">designed</span><br className="hidden sm:block" /> with light.
            </h1>
            <p className="mt-8 max-w-lg animate-fade-up text-base leading-relaxed text-mist [animation-delay:240ms] sm:text-lg">
              Lumora plans weddings, corporate events and private celebrations with a designer’s eye and a producer’s discipline.
            </p>
            <div className="mt-11 flex animate-fade-up flex-wrap items-center gap-4 [animation-delay:360ms]">
              <ButtonLink href="/contact" size="lg">Plan your event <ArrowRight className="size-4" /></ButtonLink>
              <a href="#studio" className="glass-pill">Explore our world</a>
            </div>
          </div>
        </div>

        <a href="#studio" className="group absolute bottom-8 left-1/2 hidden -translate-x-1/2 items-center gap-4 text-[0.62rem] uppercase tracking-[0.4em] text-haze transition hover:text-gold-200 sm:flex lg:left-auto lg:right-10 lg:translate-x-0">
          Scroll to explore
          <span className="grid size-12 place-items-center rounded-full border border-gold-300/50 text-gold-200 transition group-hover:bg-gold-300 group-hover:text-on-gold">
            <ArrowDown className="size-4 animate-bounce" />
          </span>
        </a>
        <Sparkle className="left-[46%] top-[22%] hidden lg:block" size={18} delay={0.4} />
        <Sparkle className="left-[8%] bottom-[16%] hidden lg:block" size={12} delay={1.8} />
      </section>

      {/* ---------------- FORMATS MARQUEE ---------------- */}
      <div className="relative border-y border-white/[0.06] py-6" aria-hidden>
        <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="flex w-max shrink-0 gap-14 pr-14 [animation:marquee-x_45s_linear_infinite]">
            {[0, 1].flatMap((k) =>
              FORMATS.map((w, j) => (
                <span key={`${k}-${w}`} className="flex items-center gap-14 whitespace-nowrap">
                  <span className={j % 2 ? 'font-script text-4xl text-gold-300/80' : 'font-display text-3xl italic text-ivory/50'}>{w}</span>
                  <span className="text-gold-400/60">✦</span>
                </span>
              )),
            )}
          </div>
        </div>
      </div>

      {/* ---------------- STUDIO COLLAGE ---------------- */}
      <div id="studio" className="scroll-mt-16">
        <ParallaxCollage />
      </div>

      {/* ---------------- SERVICES COVERFLOW (dynamic) ---------------- */}
      {coverflow.length > 0 && (
        <section className="relative overflow-hidden py-28" aria-labelledby="services-title">
          <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 h-[40rem] w-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-400/[0.06] blur-3xl" />
          <div className="container-lux">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="eyebrow">Services</p>
                <h2 id="services-title" className="mt-5 text-5xl leading-[1.02] text-ivory sm:text-6xl">
                  Everything, <span className="script-accent">orchestrated</span>
                </h2>
              </div>
              <Reveal><p className="max-w-sm text-mist">Full-service planning, or just the parts you need. Drag, swipe or use the arrows to browse.</p></Reveal>
            </div>
            <div className="mt-16">
              <Coverflow items={coverflow} label="Our services" />
            </div>
          </div>
        </section>
      )}

      {/* ---------------- 3D GALLERY FLY-THROUGH (dynamic) ---------------- */}
      <FlyThrough photos={flyPhotos} />

      {/* ---------------- FEATURED EVENTS (dynamic) ---------------- */}
      {featured.data.length > 0 && (
        <section className="container-lux relative py-28" aria-labelledby="featured-title">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">Featured events</p>
              <h2 id="featured-title" className="mt-5 text-5xl leading-[1.02] text-ivory sm:text-6xl">
                Moments we <span className="script-accent">love</span>
              </h2>
            </div>
            <Reveal><ButtonLink href="/events" variant="outline">All event formats <ArrowRight className="size-4" /></ButtonLink></Reveal>
          </div>
          <FeaturedEventsCollage events={featured.data} />
        </section>
      )}

      {/* ---------------- PROCESS (pinned, slides sideways) ---------------- */}
      <HorizontalProcess />

      {/* ---------------- TESTIMONIALS ---------------- */}
      <TestimonialCarousel />

      {/* ---------------- JOURNAL (dynamic) ---------------- */}
      {blogs.data.length > 0 && (
        <section className="container-lux py-28" aria-labelledby="journal-title">
          <div className="mb-20 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">Journal</p>
              <h2 id="journal-title" className="mt-5 text-5xl leading-[1.02] text-ivory sm:text-6xl">
                Ideas &amp; <span className="script-accent">inspiration</span>
              </h2>
            </div>
            <ButtonLink href="/blog" variant="outline" className="md:mr-32">Read the journal <ArrowRight className="size-4" /></ButtonLink>
          </div>
          <JournalSlider posts={blogs.data} />
        </section>
      )}

      {/* ---------------- FOLLOW ALONG ---------------- */}
      <PhotoMarquee photos={strip} instagram={settings.social?.instagram} />

      <CtaBand />
    </>
  );
}
