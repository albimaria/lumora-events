import { clsx } from 'clsx';
import type { ReactNode } from 'react';
import { Reveal } from './Reveal';

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = 'left',
  as: Tag = 'h2',
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  align?: 'left' | 'center';
  as?: 'h1' | 'h2';
  className?: string;
}) {
  return (
    <Reveal className={clsx(align === 'center' && 'mx-auto text-center', 'max-w-3xl', className)}>
      {eyebrow && <p className={clsx('eyebrow', align === 'center' && 'justify-center')}>{eyebrow}</p>}
      <Tag className="mt-5 text-4xl leading-[1.05] text-ivory sm:text-5xl lg:text-[3.4rem]">{title}</Tag>
      {intro && <p className="mt-6 text-base leading-relaxed text-mist sm:text-lg">{intro}</p>}
    </Reveal>
  );
}
