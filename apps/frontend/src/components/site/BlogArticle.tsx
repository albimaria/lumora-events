import Image from 'next/image';
import Link from 'next/link';
import { Clock, Tag } from 'lucide-react';
import type { BlogFull } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { ShareLinks } from './ShareLinks';

/**
 * Full article layout — used by the public detail page and the admin preview,
 * so "preview" is pixel-identical to what will be published.
 * `content` is HTML sanitised by the API on save (allowlist of safe tags).
 */
export function BlogArticle({ blog, url }: { blog: BlogFull; url: string }) {
  return (
    <article>
      <header className="container-lux pt-36 sm:pt-44">
        <div className="mx-auto max-w-3xl">
          <Breadcrumbs items={[{ name: 'Blog', href: '/blog' }, { name: blog.title, href: `/blog/${blog.slug}` }]} />
          {blog.category && (
            <Link href={`/blog?category=${blog.category.slug}`} className="eyebrow mt-10 hover:text-gold-200">{blog.category.name}</Link>
          )}
          <h1 className="mt-5 text-4xl leading-[1.05] text-ivory sm:text-6xl">{blog.title}</h1>
          <p className="mt-6 text-lg leading-relaxed text-mist">{blog.excerpt}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-white/[0.07] py-5 text-sm text-mist">
            <span className="grid size-10 place-items-center rounded-full border border-gold-300/40 bg-plum font-display text-lg text-gold-200" aria-hidden>
              {blog.authorName.split(' ').map((w) => w[0]).slice(0, 2).join('')}
            </span>
            <span>By <span className="font-semibold text-ivory" rel="author">{blog.authorName}</span></span>
            <span aria-hidden>·</span>
            <time dateTime={blog.publishedAt ?? undefined}>{formatDate(blog.publishedAt) || 'Not yet published'}</time>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden />{blog.readingMinutes} min read</span>
          </div>
        </div>
      </header>

      {blog.featuredImage && (
        <div className="container-lux mt-12">
          <div className="relative mx-auto aspect-[16/9] max-w-5xl overflow-hidden rounded-[2rem] border border-white/10">
            <Image src={blog.featuredImage.url} alt={blog.featuredImageAlt} fill priority sizes="(min-width:1024px) 1024px, 100vw" className="object-cover" />
          </div>
        </div>
      )}

      <div className="container-lux mt-14">
        <div className="prose-lux mx-auto max-w-3xl" dangerouslySetInnerHTML={{ __html: blog.content }} />
        <footer className="mx-auto mt-16 max-w-3xl space-y-8 border-t border-white/[0.07] pt-8">
          {blog.tags.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Tags">
              {blog.tags.map((t) => (
                <li key={t.slug}>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-mist">
                    <Tag className="size-3 text-gold-400" aria-hidden />{t.name}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <ShareLinks url={url} title={blog.title} />
        </footer>
      </div>
    </article>
  );
}
