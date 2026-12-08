'use client';

import { Moon, Sun } from 'lucide-react';
import { clsx } from 'clsx';
import { useTheme } from './useTheme';

/** Sun/moon switch: Ivory & Champagne (light) ↔ Obsidian & Gold (dark). */
export function ThemeToggle({ className, withLabel = false }: { className?: string; withLabel?: boolean }) {
  const { theme, toggle } = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className={clsx(
        'group inline-flex items-center gap-2.5 rounded-full border border-white/10 text-mist transition hover:border-gold-400/50 hover:text-gold-200',
        withLabel ? 'h-10 px-3.5 text-sm' : 'size-10 justify-center',
        className,
      )}
    >
      <span className="relative grid size-5 place-items-center">
        <Sun className={clsx('absolute size-[18px] transition-all duration-500', theme === 'light' ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0')} />
        <Moon className={clsx('absolute size-[18px] transition-all duration-500', theme === 'dark' ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-50 opacity-0')} />
      </span>
      {withLabel && <span suppressHydrationWarning>{theme === 'dark' ? 'Dark · Obsidian' : 'Light · Ivory'}</span>}
    </button>
  );
}
