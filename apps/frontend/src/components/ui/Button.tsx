import Link from 'next/link';
import { clsx } from 'clsx';
import type { ComponentProps, ReactNode } from 'react';

type Variant = 'gold' | 'ghost' | 'outline' | 'danger' | 'subtle';
type Size = 'sm' | 'md' | 'lg';

const base =
  'group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-semibold tracking-wide transition-all duration-300 ease-[var(--ease-lux)] disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap';

const variants: Record<Variant, string> = {
  gold: 'bg-gradient-to-r from-btn-a via-btn-b to-btn-c text-on-btn shadow-[0_10px_40px_-14px_var(--color-glow)] hover:shadow-[0_14px_50px_-10px_var(--color-glow)] hover:-translate-y-0.5',
  outline: 'border border-gold-300/50 text-gold-100 hover:border-gold-200 hover:bg-gold-300/10',
  ghost: 'text-ivory/80 hover:text-ivory hover:bg-white/5',
  subtle: 'bg-white/[0.06] text-ivory hover:bg-white/[0.1] border border-white/10',
  danger: 'bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-xs',
  md: 'h-11 px-6 text-sm',
  lg: 'h-13 px-8 text-sm sm:text-[0.95rem] py-4',
};

interface Common {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  className?: string;
}

export function Button({ variant = 'gold', size = 'md', className, children, ...rest }: Common & ComponentProps<'button'>) {
  return (
    <button className={clsx(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({ variant = 'gold', size = 'md', className, children, ...rest }: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={clsx(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
    </Link>
  );
}
