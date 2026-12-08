'use client';

import { useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { BlogCard } from '@/lib/types';
import { BlogCardView } from '../site/BlogCardView';

/** Horizontal, snap-scrolling row of blog cards with arrow controls. */
export function JournalSlider({ posts }: { posts: BlogCard[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const move = (dir: number) => {
    const el = rail.current;
    if (!el) return;
    const card = el.querySelector('li');
    el.scrollBy({ left: dir * ((card?.clientWidth ?? 360) + 24), behavior: 'smooth' });
  };
  return (
    <div className="relative">
      <div className="absolute -top-20 right-0 hidden gap-3 md:flex">
        <button type="button" onClick={() => move(-1)} aria-label="Scroll posts left" className="grid size-12 place-items-center rounded-full border border-gold-300/40 text-gold-200 transition hover:bg-gold-300 hover:text-on-gold"><ArrowLeft className="size-5" /></button>
        <button type="button" onClick={() => move(1)} aria-label="Scroll posts right" className="grid size-12 place-items-center rounded-full border border-gold-300/40 text-gold-200 transition hover:bg-gold-300 hover:text-on-gold"><ArrowRight className="size-5" /></button>
      </div>
      <div ref={rail} className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-5 pb-6 sm:-mx-8 sm:px-8" tabIndex={0} aria-label="Latest journal posts">
        <ul className="flex gap-6">
          {posts.map((post, i) => (
            <li key={post.id} className={`w-[82vw] shrink-0 snap-start sm:w-[24rem] ${i % 2 ? 'lg:mt-12' : ''}`}>
              <BlogCardView post={post} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
