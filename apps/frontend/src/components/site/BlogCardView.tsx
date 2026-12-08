import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Clock } from 'lucide-react';
import type { BlogCard } from '@/lib/types';
import { formatDate } from '@/lib/format';

/** Public blog card: featured image, title, author, date, short description and Read More. */
export function BlogCardView({ post, priority = false }: { post: BlogCard; priority?: boolean }) {
  return (
    <article className="group card-lux flex h-full flex-col overflow-hidden transition duration-500 hover:-translate-y-1 hover:border-gold-400/30">
      <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden" tabIndex={-1} aria-hidden>
        {post.featuredImage ? (
          <Image
            src={post.featuredImage.url}
            alt={post.featuredImageAlt}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-[1.2s] ease-[var(--ease-lux)] group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-plum to-ink-800" />
        )}
        {post.category && (
          <span className="absolute left-4 top-4 rounded-full bg-ink-950/70 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold-200 backdrop-blur">
            {post.category.name}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-haze">
          <span className="text-mist">By {post.authorName}</span>
          <span aria-hidden>·</span>
          <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt)}</time>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1"><Clock className="size-3" aria-hidden />{post.readingMinutes} min read</span>
        </div>
        <h3 className="mt-4 text-2xl leading-snug text-ivory">
          <Link href={`/blog/${post.slug}`} className="transition hover:text-gold-100">{post.title}</Link>
        </h3>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-mist">{post.excerpt}</p>
        <Link
          href={`/blog/${post.slug}`}
          className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-gold-300 transition hover:gap-3 hover:text-gold-200"
          aria-label={`Read more: ${post.title}`}
        >
          Read More <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </div>
    </article>
  );
}
