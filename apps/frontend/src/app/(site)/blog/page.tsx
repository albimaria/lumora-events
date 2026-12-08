import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { clsx } from 'clsx';
import type { Metadata } from 'next';
import { PageHero } from '@/components/site/PageHero';
import { BlogCardView } from '@/components/site/BlogCardView';
import { Reveal } from '@/components/ui/Reveal';
import { EmptyState } from '@/components/ui/EmptyState';
import { InkShape } from '@/components/ui/InkShape';
import { formatDate } from '@/lib/format';
import { apiSafe, emptyPage } from '@/lib/api-server';
import { pageMetadata } from '@/lib/metadata';
import type { BlogCard, Category, Paged } from '@/lib/types';

export const dynamic = 'force-dynamic';

type SP = Promise<{ page?: string; category?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { page, category } = await searchParams;
  const base = await pageMetadata('blog', '/blog', {
    title: 'Event Planning Blog | Tips & Ideas | Lumora Events',
    description: 'Practical guides on wedding planning, corporate events, venues and celebrations.',
  });
  // Filtered/paginated views point canonically at the main listing.
  return page || category ? { ...base, robots: { index: false, follow: true } } : base;
}

const PAGE_SIZE = 9;

export default async function BlogPage({ searchParams }: { searchParams: SP }) {
  const { page: pageParam, category } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const qs = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (category) qs.set('category', category);

  const [posts, categories] = await Promise.all([
    apiSafe<Paged<BlogCard>>(`/blogs?${qs}`, emptyPage()),
    apiSafe<Category[]>('/blogs/categories', []),
  ]);

  // Page one of the unfiltered journal leads with the newest story.
  const lead = page === 1 && !category ? posts.data[0] : undefined;
  const others = lead ? posts.data.slice(1) : posts.data;

  const href = (p: number, c = category) => {
    const q = new URLSearchParams();
    if (c) q.set('category', c);
    if (p > 1) q.set('page', String(p));
    const s = q.toString();
    return s ? `/blog?${s}` : '/blog';
  };

  return (
    <>
      <PageHero
        eyebrow="Journal"
        title={<>Planning guides, ideas &amp; <span className="script-accent">inspiration</span></>}
        intro="Practical advice from our planners on weddings, corporate events, venues and celebrations."
        image="/images/events/wedding-tent-banquet.webp"
        imageAlt="Banquet tent with a floral chandelier"
        crumbs={[{ name: 'Blog', href: '/blog' }]}
      />

      <section className="container-lux">
        <nav aria-label="Blog categories" className="flex flex-wrap gap-2">
          {[{ slug: '', name: 'All articles' }, ...categories].map((c) => (
            <Link
              key={c.slug || 'all'}
              href={href(1, c.slug || undefined)}
              aria-current={(category ?? '') === c.slug ? 'page' : undefined}
              className={clsx(
                'rounded-full border px-4 py-2 text-xs font-semibold tracking-wide transition',
                (category ?? '') === c.slug ? 'border-gold-300 bg-gold-300 text-on-gold' : 'border-white/10 text-mist hover:border-gold-300/40 hover:text-ivory',
              )}
            >
              {c.name}
            </Link>
          ))}
        </nav>

        {posts.data.length === 0 ? (
          <div className="mt-12">
            <EmptyState icon={BookOpen} title="No articles yet">New posts appear here as soon as they are published.</EmptyState>
          </div>
        ) : (
          <>
            {lead && (
              <Reveal className="mt-16">
                <article className="group grid items-center gap-10 lg:grid-cols-12">
                  <Link href={`/blog/${lead.slug}`} tabIndex={-1} aria-hidden className="relative block aspect-[16/11] lg:col-span-7">
                    <InkShape variant={1} tone="b" className="-left-[4%] -top-[6%] h-[80%] w-[70%]" />
                    <span className="photo-frame absolute inset-[3%] -rotate-1 transition duration-700 group-hover:rotate-0">
                      {lead.featuredImage && <Image src={lead.featuredImage.url} alt={lead.featuredImageAlt} fill priority sizes="(min-width:1024px) 55vw, 100vw" className="object-cover transition duration-[1.4s] group-hover:scale-105" />}
                    </span>
                  </Link>
                  <div className="lg:col-span-5">
                    <p className="font-script text-5xl leading-none text-gold-300">Latest story</p>
                    {lead.category && <p className="mt-6 text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-gold-300">{lead.category.name}</p>}
                    <h2 className="mt-3 text-4xl leading-tight text-ivory sm:text-5xl">
                      <Link href={`/blog/${lead.slug}`} className="transition hover:text-gold-100">{lead.title}</Link>
                    </h2>
                    <p className="mt-4 text-sm text-haze">
                      By <span className="text-mist">{lead.authorName}</span> · <time dateTime={lead.publishedAt ?? undefined}>{formatDate(lead.publishedAt)}</time> · {lead.readingMinutes} min read
                    </p>
                    <p className="mt-5 leading-relaxed text-mist">{lead.excerpt}</p>
                    <Link href={`/blog/${lead.slug}`} className="glass-pill mt-8" aria-label={`Read more: ${lead.title}`}>Read More <ArrowUpRight className="size-4" aria-hidden /></Link>
                  </div>
                </article>
              </Reveal>
            )}
            {others.length > 0 && (
              <div className="mt-24 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
                {others.map((post, i) => (
                  <Reveal key={post.id} delay={(i % 3) * 0.07} className={i % 3 === 1 ? 'lg:mt-14' : ''}><BlogCardView post={post} priority={i < 3} /></Reveal>
                ))}
              </div>
            )}
          </>
        )}

        {posts.meta.totalPages > 1 && (
          <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-2">
            {page > 1 && (
              <Link href={href(page - 1)} rel="prev" className="grid size-11 place-items-center rounded-full border border-white/10 hover:border-gold-300/50" aria-label="Previous page">
                <ChevronLeft className="size-4" />
              </Link>
            )}
            {Array.from({ length: posts.meta.totalPages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={href(p)}
                aria-current={p === page ? 'page' : undefined}
                className={clsx('grid size-11 place-items-center rounded-full border text-sm', p === page ? 'border-gold-300 bg-gold-300 text-on-gold' : 'border-white/10 hover:border-gold-300/50')}
              >
                {p}
              </Link>
            ))}
            {page < posts.meta.totalPages && (
              <Link href={href(page + 1)} rel="next" className="grid size-11 place-items-center rounded-full border border-white/10 hover:border-gold-300/50" aria-label="Next page">
                <ChevronRight className="size-4" />
              </Link>
            )}
          </nav>
        )}
      </section>
    </>
  );
}
