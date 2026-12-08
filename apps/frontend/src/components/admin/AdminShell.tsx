'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { BookOpenText, CalendarHeart, ExternalLink, Images, LayoutDashboard, LogOut, Menu, MessagesSquare, Search, Settings, Sparkles, X } from 'lucide-react';
import { clsx } from 'clsx';
import { apiGet, apiPost } from '@/lib/api-client';
import type { Admin } from '@/lib/types';
import { LogoMark } from '../site/Logo';
import { Toaster } from './Toaster';
import { ThemeToggle } from '../theme/ThemeToggle';

const AdminCtx = createContext<Admin | null>(null);
export const useAdmin = () => useContext(AdminCtx);

const NAV = [
  { href: '/admin', label: 'Overview', Icon: LayoutDashboard },
  { href: '/admin/gallery', label: 'Gallery Manager', Icon: Images },
  { href: '/admin/blog', label: 'Blog Manager', Icon: BookOpenText },
  { href: '/admin/events', label: 'Events Manager', Icon: CalendarHeart },
  { href: '/admin/services', label: 'Services Manager', Icon: Sparkles },
  { href: '/admin/messages', label: 'Contact Messages', Icon: MessagesSquare },
  { href: '/admin/seo', label: 'SEO Settings', Icon: Search },
  { href: '/admin/settings', label: 'Settings', Icon: Settings },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    apiGet<Admin>('/auth/me').then(setAdmin).catch(() => {});
    apiGet<{ meta: { unread?: number } }>('/admin/contact?limit=1').then((r) => setUnread(r.meta.unread ?? 0)).catch(() => {});
  }, [pathname]);
  // Close the mobile drawer on navigation.
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }

  async function logout() {
    await apiPost('/auth/logout').catch(() => {});
    router.replace('/admin/login');
    router.refresh();
  }

  const active = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/admin" className="flex items-center gap-3 px-6 py-6">
        <LogoMark className="size-9" />
        <span className="leading-none">
          <span className="block font-display text-xl">Lumora</span>
          <span className="text-[0.55rem] font-bold uppercase tracking-[0.35em] text-gold-400">Studio CMS</span>
        </span>
      </Link>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3">
        <ul className="space-y-1">
          {NAV.map(({ href, label, Icon }) => (
            <li key={href}>
              <Link href={href} aria-current={active(href) ? 'page' : undefined}
                className={clsx('flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition',
                  active(href) ? 'bg-gradient-to-r from-gold-300/15 to-transparent text-gold-100 shadow-[inset_2px_0_0_var(--color-gold-300)]' : 'text-mist hover:bg-white/[0.04] hover:text-ivory')}>
                <Icon className={clsx('size-4', active(href) ? 'text-gold-300' : 'text-haze')} />
                <span className="flex-1">{label}</span>
                {href === '/admin/messages' && unread > 0 && <span className="rounded-full bg-gold-300 px-1.5 text-[0.65rem] font-bold text-on-gold">{unread}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="space-y-1 border-t border-white/[0.06] p-3">
        <ThemeToggle withLabel className="mb-2 w-full justify-start border-transparent hover:bg-white/[0.04]" />
        <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-mist hover:bg-white/[0.04] hover:text-ivory">
          <ExternalLink className="size-4 text-haze" /> View website
        </a>
        <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-mist hover:bg-danger/10 hover:text-danger">
          <LogOut className="size-4" /> Logout
        </button>
        {admin && (
          <div className="mt-2 flex items-center gap-3 rounded-xl bg-white/[0.03] px-3 py-3">
            <span className="grid size-9 place-items-center rounded-full bg-plum font-display text-gold-200">{admin.name[0]}</span>
            <span className="min-w-0 text-xs">
              <span className="block truncate font-semibold text-ivory">{admin.name}</span>
              <span className="block truncate text-haze">{admin.email}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <AdminCtx.Provider value={admin}>
      <Toaster>
        <div className="min-h-screen bg-ink-950 lg:pl-72">
          <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-white/[0.06] bg-ink-900 lg:block">{sidebar}</aside>
          {open && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <div className="absolute inset-0 bg-ink-950/80" onClick={() => setOpen(false)} />
              <aside className="relative h-full w-72 border-r border-white/[0.06] bg-ink-900">
                <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute right-3 top-6 grid size-9 place-items-center rounded-full hover:bg-white/5"><X className="size-4" /></button>
                {sidebar}
              </aside>
            </div>
          )}
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/[0.06] bg-ink-950/80 px-4 py-3 backdrop-blur lg:hidden">
            <button type="button" aria-label="Open menu" onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-full border border-white/10"><Menu className="size-4" /></button>
            <span className="font-display text-xl">Lumora CMS</span>
          </header>
          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 lg:py-10">{children}</main>
        </div>
      </Toaster>
    </AdminCtx.Provider>
  );
}
