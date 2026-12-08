'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '../ui/Button';

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PUBLISHED: 'bg-success/15 text-success border-success/30',
    DRAFT: 'bg-white/5 text-mist border-white/15',
    SCHEDULED: 'bg-warning/15 text-warning border-warning/30',
  };
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.12em]', map[status] ?? map.DRAFT)}>
      <span className="size-1.5 rounded-full bg-current" />{status.toLowerCase()}
    </span>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-4xl text-ivory">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-mist">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    setTimeout(() => ref.current?.querySelector<HTMLElement>('input,textarea,select,button')?.focus(), 50);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus();
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto bg-ink-950/80 p-4 backdrop-blur-sm sm:p-8"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16 }}
            className={clsx('card-lux my-auto w-full bg-ink-900 shadow-2xl shadow-black/60', wide ? 'max-w-4xl' : 'max-w-xl')}>
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <h2 className="text-2xl">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Close dialog" className="grid size-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-ivory"><X className="size-4" /></button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', busy, onConfirm, onCancel }: {
  open: boolean; title: string; message: ReactNode; confirmLabel?: string; busy?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <div className="flex gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-danger/15"><AlertTriangle className="size-5 text-danger" /></span>
        <div className="text-sm text-mist">{message}</div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="subtle" onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>{busy && <Loader2 className="size-4 animate-spin" />}{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

/** Text input / textarea with label, live character counter and SEO-friendly guidance. */
export function Field({ id, label, value, onChange, max, recommended, hint, error, textarea, rows = 3, required, ...rest }: {
  id: string; label: string; value: string; onChange: (v: string) => void; max?: number; recommended?: [number, number];
  hint?: ReactNode; error?: string; textarea?: boolean; rows?: number; required?: boolean; placeholder?: string; type?: string;
}) {
  const len = value.length;
  const inRange = recommended ? len >= recommended[0] && len <= recommended[1] : true;
  const props = {
    id, value, maxLength: max, required, 'aria-invalid': Boolean(error), 'aria-describedby': `${id}-meta`,
    className: clsx('field', textarea && 'resize-y'), ...rest,
  };
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="field-label">{label}{required && <span className="text-gold-400"> *</span>}</label>
        {max && (
          <span className={clsx('text-[0.65rem] tabular-nums', !recommended ? 'text-haze' : len === 0 ? 'text-haze' : inRange ? 'text-success' : 'text-warning')}>
            {len}/{max}{recommended && ` · ideal ${recommended[0]}–${recommended[1]}`}
          </span>
        )}
      </div>
      {textarea ? (
        <textarea {...props} rows={rows} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...props} onChange={(e) => onChange(e.target.value)} />
      )}
      <div id={`${id}-meta`}>
        {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; id: string }) {
  return (
    <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-3 text-sm text-ivory/85">
      <button id={id} type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={clsx('relative h-6 w-11 rounded-full border transition', checked ? 'border-gold-300 bg-gold-300' : 'border-white/15 bg-white/5')}>
        <span className={clsx('absolute top-0.5 size-[18px] rounded-full transition-all', checked ? 'left-[22px] bg-ink-950' : 'left-0.5 bg-mist')} />
      </button>
      {label}
    </label>
  );
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return <div className="flex items-center justify-center gap-3 py-20 text-sm text-mist"><Loader2 className="size-5 animate-spin text-gold-300" />{label}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('skeleton animate-shimmer rounded-xl', className)} />;
}
