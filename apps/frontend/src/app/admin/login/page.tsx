import type { Metadata } from 'next';
import Image from 'next/image';
import { Suspense } from 'react';
import { LoginForm } from './LoginForm';
import { LogoMark } from '@/components/site/Logo';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <main className="relative grid min-h-screen lg:grid-cols-2">
      <ThemeToggle className="absolute right-5 top-5 z-10" />
      <div className="relative hidden overflow-hidden lg:block">
        <Image src="/images/events/floral-arch-aisle.webp" alt="" fill priority sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-ink-950/20" />
        <div className="absolute bottom-12 left-12 right-12">
          <p className="eyebrow">Lumora Studio CMS</p>
          <p className="mt-4 max-w-md font-display text-4xl leading-tight">Manage your gallery, journal and website content in one place.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <LogoMark className="size-12" />
          <h1 className="mt-8 text-4xl">Welcome back</h1>
          <p className="mt-2 text-sm text-mist">Sign in to the administrator dashboard.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
