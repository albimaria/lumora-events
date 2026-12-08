import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { ButtonLink } from '../ui/Button';
import { Reveal } from '../ui/Reveal';
import { Sparkle } from '../ui/InkShape';

const DEFAULT_TITLE = <>Let’s design something <span className="script-accent">unforgettable</span></>;

/** Cinematic full-bleed call to action. */
export function CtaBand({ title = DEFAULT_TITLE, text = 'Tell us the date, the guest list and the feeling you want. We will come back with ideas, a plan and an honest budget.' }: { title?: ReactNode; text?: string }) {
  return (
    <section className="relative isolate mt-28 overflow-hidden py-32 sm:py-44">
      <Image src="/images/events/candlelit-head-table.webp" alt="" fill sizes="100vw" className="-z-20 object-cover [animation:kenburns_26s_ease-in-out_infinite_alternate]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_70%_at_50%_50%,color-mix(in_oklab,var(--color-page)_60%,transparent),var(--color-page)_100%)]" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-page to-transparent" />
      <Sparkle className="left-[14%] top-[24%]" size={22} />
      <Sparkle className="right-[16%] top-[30%]" size={14} delay={1.3} />
      <Sparkle className="right-[24%] bottom-[22%]" size={18} delay={2.2} />
      <Reveal className="container-lux text-center">
        <p className="eyebrow justify-center">Start planning</p>
        <h2 className="mx-auto mt-6 max-w-4xl text-5xl leading-[1.05] text-ivory sm:text-7xl">{title}</h2>
        <p className="mx-auto mt-7 max-w-xl text-mist sm:text-lg">{text}</p>
        <div className="mt-11 flex flex-wrap justify-center gap-4">
          <ButtonLink href="/contact" size="lg">Book a consultation <ArrowRight className="size-4" /></ButtonLink>
          <ButtonLink href="/services" size="lg" variant="outline" className="backdrop-blur">View services</ButtonLink>
        </div>
      </Reveal>
    </section>
  );
}
