import { clsx } from 'clsx';

/** Organic brush-ink blobs (editorial print look) and twinkling sparkle stars. Purely decorative. */
const BLOBS = [
  'M421 66c62 39 96 117 87 190-9 74-60 142-131 176-71 35-162 36-230 4C79 404 34 339 18 268 2 197 15 120 63 72 112 23 196 3 272 9c58 5 107 22 149 57Z',
  'M372 31c71 23 128 92 136 168 8 77-33 161-99 214-66 52-157 73-233 48C100 436 39 365 17 287-6 209 10 124 64 72 118 20 210 1 282 7c34 3 60 12 90 24Z',
  'M447 108c48 56 57 147 24 215s-108 112-188 124c-81 12-167-8-219-61C13 334-6 248 25 184 57 120 139 79 214 55c75-25 145-34 191 11 16 14 29 28 42 42Z',
];

export function InkShape({ variant = 0, tone = 'a', className }: { variant?: 0 | 1 | 2; tone?: 'a' | 'b'; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 520 470" className={clsx('pointer-events-none absolute', className)} preserveAspectRatio="none">
      <path d={BLOBS[variant]} fill={tone === 'a' ? 'var(--color-shape-a)' : 'var(--color-shape-b)'} />
    </svg>
  );
}

export function Sparkle({ className, delay = 0, size = 22 }: { className?: string; delay?: number; size?: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={clsx('pointer-events-none absolute text-gold-300 [animation:twinkle_3.6s_ease-in-out_infinite]', className)}
      style={{ animationDelay: `${delay}s` }}
    >
      <path fill="currentColor" d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" />
    </svg>
  );
}
