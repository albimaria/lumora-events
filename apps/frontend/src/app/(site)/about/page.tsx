import Image from 'next/image';
import { Feather, Leaf, Scale, Sparkles } from 'lucide-react';
import { PageHero } from '@/components/site/PageHero';
import { CtaBand } from '@/components/site/CtaBand';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { InkShape, Sparkle } from '@/components/ui/InkShape';
import { pageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic'; // footer settings and SEO edits appear immediately

export function generateMetadata() {
  return pageMetadata('about', '/about', {
    title: 'About Lumora Events | Our Story, Team & Values',
    description: 'Meet the planners behind Lumora Events: our mission, values and approach to designing weddings and events.',
  });
}

const VALUES = [
  { Icon: Feather, title: 'Grace under pressure', text: 'We absorb the stress so hosts can be guests at their own event.' },
  { Icon: Scale, title: 'Honest advice', text: 'We will tell you when an idea doesn’t fit the venue, the budget or the season — and offer a better one.' },
  { Icon: Sparkles, title: 'Craft in the details', text: 'Lighting, timing, signage, the walk from car to seat: small things add up to how an event feels.' },
  { Icon: Leaf, title: 'Responsible celebrations', text: 'Local florals, reusable décor and caterers who plan to avoid waste wherever we can.' },
];

// Illustrative team for the demo site — monogram avatars, not photographs of real people.
const TEAM = [
  { initials: 'AR', name: 'Ananya Raman', role: 'Founder & Creative Director', bio: 'Leads concept and design for weddings and destination celebrations.' },
  { initials: 'KM', name: 'Karthik Menon', role: 'Head of Corporate Events', bio: 'Runs conferences, launches and award nights from run-of-show to wrap.' },
  { initials: 'MP', name: 'Meera Pillai', role: 'Lead Planner, Celebrations', bio: 'Plans birthdays, anniversaries and intimate private parties.' },
  { initials: 'RS', name: 'Rohan Sebastian', role: 'Production & Logistics', bio: 'Vendors, staging, power, transport — the invisible half of every event.' },
];

const EXPERTISE = [
  ['Multi-day weddings', 'Engagement, mehendi, sangeet, muhurtham and reception, each with its own look and logistics.'],
  ['Destination planning', 'Guest travel, hotel blocks, local permits and vendor sourcing in unfamiliar cities.'],
  ['Stage & production', 'Staging, AV, lighting design and show-calling for corporate audiences.'],
  ['Hospitality', 'Welcome desks, guest communications, transport and VIP handling.'],
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title={<>We plan the day, so you can <span className="script-accent">live</span> it.</>}
        intro="Lumora Events is a planning and design studio for weddings, corporate events and private celebrations, based in Puducherry and working across South India."
        image="/images/events/candlelit-head-table.webp"
        imageAlt="Head table decorated with flowers and candles"
        crumbs={[{ name: 'About', href: '/about' }]}
      />

      {/* Story */}
      <section className="container-lux grid items-center gap-16 lg:grid-cols-2">
        <Reveal className="relative mx-auto aspect-[1/1.1] w-full max-w-xl">
          <InkShape variant={0} tone="b" className="-left-[6%] top-[8%] h-[76%] w-[78%]" />
          <InkShape variant={2} tone="a" className="-right-[4%] bottom-0 h-[46%] w-[58%]" />
          <figure className="photo-frame absolute left-[4%] top-0 aspect-[2/3] w-[56%] -rotate-3">
            <Image src="/images/events/wedding-fire-ritual.webp" alt="Bride's hands with mehendi beside the sacred fire" fill sizes="(min-width:1024px) 26vw, 55vw" className="object-cover" />
          </figure>
          <figure className="photo-frame absolute right-[2%] top-[30%] z-10 aspect-[2/3] w-[44%] rotate-3">
            <Image src="/images/events/marigold-mandap.webp" alt="Mandap draped in marigold and jasmine garlands, lit by brass lamps" fill sizes="(min-width:1024px) 20vw, 45vw" className="object-cover" />
          </figure>
          <p className="absolute bottom-0 left-0 z-20 max-w-[16rem] font-script text-3xl leading-tight text-gold-300 sm:text-4xl">Every celebration has its own rhythm.</p>
          <Sparkle className="right-[8%] top-[10%]" size={22} />
        </Reveal>
        <div>
          <SectionHeading eyebrow="Our story" title="Born from a love of gatherings." />
          <Reveal delay={0.1} className="mt-6 space-y-5 text-mist">
            <p>Lumora began with a simple belief: the best events are deeply personal and flawlessly run. Too often, hosts spend their own celebration solving problems. We wanted to change that.</p>
            <p>Today our team blends design — colour, light, florals, space — with production discipline: schedules, contracts, contingency plans. The result is an event that looks beautiful and feels effortless.</p>
            <p>We work with a trusted network of venues, decorators, caterers, photographers and technicians, and we stay with you from the first conversation to the final guest leaving.</p>
          </Reveal>
        </div>
      </section>

      {/* Mission & vision */}
      <section className="relative isolate mt-36 overflow-hidden py-32">
        <Image src="/images/events/chrysanthemum-hall.webp" alt="" fill sizes="100vw" className="-z-20 object-cover opacity-40 [animation:kenburns_28s_ease-in-out_infinite_alternate]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--color-page),color-mix(in_oklab,var(--color-page)_70%,transparent)_30%,color-mix(in_oklab,var(--color-page)_70%,transparent)_70%,var(--color-page))]" />
        <div className="container-lux grid gap-16 md:grid-cols-2 md:gap-24">
          {[
            { label: 'Mission', text: 'To design and deliver events that reflect the people behind them — thoughtfully planned, beautifully executed and free of stress for our hosts.' },
            { label: 'Vision', text: 'To be South India’s most trusted name for design-led celebrations, known as much for calm, reliable production as for how our events look.' },
          ].map(({ label, text }, i) => (
            <Reveal key={label} delay={i * 0.12} className={i ? 'md:mt-24' : ''}>
              <h2 className="text-[0.7rem] font-semibold uppercase tracking-[0.35em] text-gold-300">Our {label.toLowerCase()}</h2>
              <p aria-hidden className="mt-2 font-script text-7xl leading-none text-gold-300 sm:text-8xl">{label}</p>
              <p className="mt-8 font-display text-2xl leading-snug text-ivory sm:text-3xl">{text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="container-lux mt-32">
        <SectionHeading eyebrow="Values" title={<>What guides every <span className="script-accent">decision</span></>} />
        <ol className="mt-16 grid gap-x-16 md:grid-cols-2">
          {VALUES.map(({ Icon, title, text }, i) => (
            <Reveal key={title} delay={(i % 2) * 0.08}>
              <li className="group flex gap-6 border-t border-white/[0.09] py-10 transition hover:border-gold-300/50">
                <span className="font-display text-5xl leading-none text-gold-300/50 transition group-hover:text-gold-300">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="flex items-center gap-3 text-3xl text-ivory"><Icon className="size-5 text-gold-300" strokeWidth={1.4} aria-hidden />{title}</h3>
                  <p className="mt-3 leading-relaxed text-mist">{text}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Expertise */}
      <section className="relative mt-32 border-y border-white/[0.06] bg-ink-900/50 py-24">
        <div className="container-lux grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="Experience & expertise" title="Specialists in the complicated." intro="Large guest lists, multiple venues, tight timelines and many traditions in one celebration — that’s where planning matters most." />
          </div>
          <dl className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.07] sm:grid-cols-2 lg:col-span-7">
            {EXPERTISE.map(([t, d]) => (
              <div key={t} className="bg-ink-900 p-8">
                <dt className="font-display text-2xl text-gold-100">{t}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-mist">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Team */}
      <section className="container-lux mt-32">
        <SectionHeading eyebrow="The team" title="The people you’ll work with." intro={<span className="text-sm text-haze">Illustrative team profiles for this demonstration site.</span>} />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TEAM.map((m, i) => (
            <Reveal key={m.name} delay={i * 0.07}>
              <article className="group h-full px-4 py-6 text-center">
                <div className="mx-auto grid size-36 place-items-center rounded-full border border-gold-300/40 shadow-[0_30px_60px_-30px_var(--color-glow)] bg-gradient-to-br from-plum to-ink-800 font-display text-4xl text-gold-200 transition duration-500 group-hover:scale-105">
                  {m.initials}
                </div>
                <h3 className="mt-6 text-2xl">{m.name}</h3>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-gold-400">{m.role}</p>
                <p className="mt-4 text-sm text-mist">{m.bio}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <CtaBand title="Ready to meet the team?" />
    </>
  );
}
