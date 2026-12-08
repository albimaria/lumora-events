import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Facebook, Instagram, Linkedin, Youtube } from '@/components/ui/SocialIcons';
import { PageHero } from '@/components/site/PageHero';
import { ContactForm } from '@/components/site/ContactForm';
import { Reveal } from '@/components/ui/Reveal';
import { getSettings } from '@/lib/api-server';
import { pageMetadata } from '@/lib/metadata';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  return pageMetadata('contact', '/contact', {
    title: 'Contact Lumora Events | Plan Your Event With Us',
    description: 'Tell us about your wedding, corporate event or celebration and we will reply with ideas and a tailored proposal.',
  });
}

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const [{ subject }, s] = await Promise.all([searchParams, getSettings()]);
  const social = [
    { href: s.social?.instagram, label: 'Instagram', Icon: Instagram },
    { href: s.social?.facebook, label: 'Facebook', Icon: Facebook },
    { href: s.social?.linkedin, label: 'LinkedIn', Icon: Linkedin },
    { href: s.social?.youtube, label: 'YouTube', Icon: Youtube },
  ].filter((x) => x.href);

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={<>Tell us about your <span className="script-accent">celebration</span></>}
        intro="Share a few details and a planner will get back to you, usually within one working day."
        image="/images/events/rooftop-dinner-party.webp"
        imageAlt="Guests at a candlelit rooftop dinner"
        crumbs={[{ name: 'Contact', href: '/contact' }]}
      />
      <section className="container-lux grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactForm defaultSubject={subject?.slice(0, 160) ?? ''} />
        </div>
        <aside className="space-y-5 lg:col-span-5">
          <Reveal>
            <div className="card-lux p-8">
              <h2 className="text-3xl">Studio details</h2>
              <ul className="mt-6 space-y-5 text-sm">
                {s.address && <li className="flex gap-4"><MapPin className="size-5 shrink-0 text-gold-400" /><span className="text-mist">{s.address}</span></li>}
                {s.contactPhone && <li className="flex gap-4"><Phone className="size-5 shrink-0 text-gold-400" /><span className="text-mist">{s.contactPhone}</span></li>}
                {s.contactEmail && <li className="flex gap-4"><Mail className="size-5 shrink-0 text-gold-400" /><a href={`mailto:${s.contactEmail}`} className="text-mist hover:text-ivory">{s.contactEmail}</a></li>}
                {s.officeHours && <li className="flex gap-4"><Clock className="size-5 shrink-0 text-gold-400" /><span className="text-mist">{s.officeHours}</span></li>}
              </ul>
              {social.length > 0 && (
                <div className="mt-8 flex gap-2 border-t border-white/[0.07] pt-6">
                  {social.map(({ href, label, Icon }) => (
                    <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid size-10 place-items-center rounded-full border border-white/10 text-mist hover:border-gold-300/50 hover:text-gold-200">
                      <Icon className="size-4" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            {/* Map placeholder — swap for an embedded map once a real address exists. */}
            <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-850" role="img" aria-label="Map placeholder for the studio location">
              <svg className="absolute inset-0 h-full w-full opacity-30" aria-hidden>
                <defs>
                  <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="var(--color-gold-400)" strokeWidth="0.4" /></pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
                <path d="M0 220 C 120 180, 200 260, 320 200 S 520 120, 700 170" stroke="var(--color-gold-400)" strokeWidth="2" fill="none" opacity="0.6" />
                <path d="M120 0 L 180 400" stroke="var(--color-haze)" strokeWidth="1.2" fill="none" />
              </svg>
              <div className="relative text-center">
                <span className="mx-auto grid size-14 animate-float place-items-center rounded-full border border-gold-300/50 bg-gold-300/15">
                  <MapPin className="size-6 text-gold-200" />
                </span>
                <p className="mt-4 font-display text-2xl">White Town, Puducherry</p>
                <p className="text-xs text-haze">Map placeholder · visits by appointment</p>
              </div>
            </div>
          </Reveal>
        </aside>
      </section>
    </>
  );
}
