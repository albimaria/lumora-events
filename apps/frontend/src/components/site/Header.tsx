'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { ThemeToggle } from '../theme/ThemeToggle';
import { clsx } from 'clsx';
import { NAV } from '@/lib/site';
import { Logo } from './Logo';
import { ButtonLink } from '../ui/Button';

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    const raf = requestAnimationFrame(onScroll); // initial state, outside the effect body
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); };
  }, []);

  // Close the mobile menu on navigation.
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header
      className={clsx(
        'fixed inset-x-0 top-0 z-50 transition-all duration-500',
        scrolled ? 'border-b border-white/[0.06] bg-ink-950/75 py-3 backdrop-blur-xl' : 'py-5',
      )}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-md focus:bg-gold-300 focus:px-3 focus:py-2 focus:text-on-gold">
        Skip to content
      </a>
      <div className="container-lux flex items-center justify-between gap-6">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={clsx(
                    'relative rounded-full px-4 py-2 text-[0.82rem] font-medium tracking-wide transition',
                    isActive(item.href) ? 'text-gold-200' : 'text-ivory/70 hover:text-ivory',
                  )}
                >
                  {item.label}
                  {isActive(item.href) && (
                    <motion.span layoutId="nav-dot" className="absolute inset-x-4 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-gold-300 to-transparent" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {/* Wrapper controls visibility: ButtonLink's own inline-flex would override `hidden`. */}
          <span className="hidden sm:block">
            <ButtonLink href="/contact" size="sm">Plan your event</ButtonLink>
          </span>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border border-white/10 text-ivory lg:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-nav"
            aria-label="Mobile"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-x-0 top-[68px] bottom-0 z-40 bg-ink-950/97 backdrop-blur-xl lg:hidden"
          >
            <ul className="container-lux flex flex-col gap-1 pt-6">
              {NAV.map((item, i) => (
                <motion.li key={item.href} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i }}>
                  <Link
                    href={item.href}
                    className={clsx('block border-b border-white/[0.06] py-4 font-display text-3xl', isActive(item.href) ? 'text-gold-200' : 'text-ivory')}
                  >
                    {item.label}
                  </Link>
                </motion.li>
              ))}
              <li className="pt-8">
                <ButtonLink href="/contact" size="lg" className="w-full">Plan your event</ButtonLink>
              </li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
