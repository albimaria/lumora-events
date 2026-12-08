import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="card-lux flex flex-col items-center px-6 py-20 text-center">
      <div className="grid size-14 place-items-center rounded-full border border-gold-400/30 bg-gold-400/10">
        <Icon className="size-6 text-gold-300" aria-hidden />
      </div>
      <h3 className="mt-6 text-2xl text-ivory">{title}</h3>
      {children && <div className="mt-2 max-w-md text-sm text-mist">{children}</div>}
    </div>
  );
}
