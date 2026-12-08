import Link from 'next/link';

export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <defs>
        <linearGradient id="lumora-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-gold-100)" />
          <stop offset="0.5" stopColor="var(--color-gold-300)" />
          <stop offset="1" stopColor="var(--color-gold-500)" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18.5" fill="none" stroke="url(#lumora-g)" strokeWidth="1.2" />
      <path d="M14 11v18h12" fill="none" stroke="url(#lumora-g)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="27.5" cy="12.5" r="2" fill="var(--color-gold-200)" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-3" aria-label="Lumora Events — home">
      <LogoMark className="size-9 transition-transform duration-700 group-hover:rotate-[20deg]" />
      <span className="leading-none">
        <span className="block font-display text-2xl tracking-wide text-ivory">Lumora</span>
        <span className="mt-0.5 block text-[0.58rem] font-semibold uppercase tracking-[0.42em] text-gold-300">Events</span>
      </span>
    </Link>
  );
}
