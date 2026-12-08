import Link from 'next/link';
import { Mail, Phone, MapPin } from 'lucide-react';
import { Facebook, Instagram, Linkedin, Youtube } from '../ui/SocialIcons';
import type { SiteSettings } from '@/lib/types';
import { NAV } from '@/lib/site';
import { LogoMark } from './Logo';

const SERVICES = ['Wedding Planning', 'Corporate Events', 'Conferences', 'Product Launches', 'Birthday Celebrations', 'Private Parties'];

export function Footer({ settings }: { settings: SiteSettings }) {
  const social = [
    { href: settings.social?.instagram, label: 'Instagram', Icon: Instagram },
    { href: settings.social?.facebook, label: 'Facebook', Icon: Facebook },
    { href: settings.social?.linkedin, label: 'LinkedIn', Icon: Linkedin },
    { href: settings.social?.youtube, label: 'YouTube', Icon: Youtube },
  ].filter((s) => s.href);

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-white/[0.06] bg-ink-900">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-gold-400/[0.06] blur-3xl" />
      <div className="container-lux relative grid gap-12 py-20 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-3">
            <LogoMark className="size-10" />
            <span className="font-display text-3xl">Lumora Events</span>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-mist">
            {settings.tagline ?? 'Weddings and events, designed with light.'} A design-led planning studio for weddings, corporate events and private celebrations.
          </p>
          <div className="mt-7 flex gap-2">
            {social.map(({ href, label, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                className="grid size-10 place-items-center rounded-full border border-white/10 text-mist transition hover:border-gold-300/50 hover:text-gold-200">
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.25em] text-gold-300">Explore</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {NAV.map((n) => (
              <li key={n.href}><Link href={n.href} className="text-mist transition hover:text-ivory">{n.label}</Link></li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.25em] text-gold-300">Services</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {SERVICES.map((s) => (
              <li key={s}><Link href="/services" className="text-mist transition hover:text-ivory">{s}</Link></li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.25em] text-gold-300">Studio</h2>
          <ul className="mt-5 space-y-4 text-sm text-mist">
            {settings.address && <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-gold-400" />{settings.address}</li>}
            {settings.contactPhone && <li className="flex gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-gold-400" />{settings.contactPhone}</li>}
            {settings.contactEmail && (
              <li className="flex gap-3"><Mail className="mt-0.5 size-4 shrink-0 text-gold-400" /><a href={`mailto:${settings.contactEmail}`} className="hover:text-ivory">{settings.contactEmail}</a></li>
            )}
            {settings.officeHours && <li className="pl-7 text-haze">{settings.officeHours}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/[0.06]">
        <div className="container-lux flex flex-col gap-3 py-6 text-xs text-haze md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Lumora Events · Demonstration website — business details and portfolio are illustrative.</p>
          <p>
            Photography: <a href="https://www.freepik.com" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Freepik</a> (free licence) and AI-generated imagery ·{' '}
            <Link href="/admin/login" className="hover:text-ivory" rel="nofollow">Admin</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
