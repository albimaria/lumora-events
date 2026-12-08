import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { BlogArticle } from '@/components/site/BlogArticle';
import { BlogCardView } from '@/components/site/BlogCardView';
import { ReadingProgress } from '@/components/site/ReadingProgress';
import { CtaBand } from '@/components/site/CtaBand';
import { JsonLd } from '@/components/ui/JsonLd';
import { Reveal } from '@/components/ui/Reveal';
import { ApiError, api } from '@/lib/api-server';
import { absoluteUrl, SITE_NAME } from '@/lib/site';
import type { BlogCard, BlogFull } from '@/lib/types';
import { cache } from 'react';

export const dynamic = 'force-dynamic';

type Res = { blog: BlogFull; related: BlogCard[] } | { redirectTo: string };
type Params = Promise<{ slug: string }>;

// cache(): generateMetadata and the page share one API call per request.
const getPost = cache(async (slug: string): Promise<Res | null> => {
  try {
    return await api<Res>(`/blogs/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const res = await getPost(slug);
  if (!res || 'redirectTo' in res) return { title: 'Article not found', robots: { index: false } };
  const b = res.blog;
  const title = b.metaTitle || b.title;
  const description = b.metaDescription || b.excerpt;
  const canonical = b.canonicalUrl || absoluteUrl(`/blog/${b.slug}`);
  const ogImage = b.ogImage?.url ?? b.featuredImage?.url;
  return {
    title: { absolute: title },
    description,
    keywords: [b.focusKeyword, ...b.tags.map((t) => t.name)].filter(Boolean) as string[],
    authors: [{ name: b.authorName }],
    alternates: { canonical },
    openGraph: {
      type: 'article',
      title: b.ogTitle || title,
      description: b.ogDescription || description,
      url: absoluteUrl(`/blog/${b.slug}`),
      publishedTime: b.publishedAt ?? undefined,
      modifiedTime: b.updatedAt,
      authors: [b.authorName],
      section: b.category?.name,
      tags: b.tags.map((t) => t.name),
      images: ogImage ? [{ url: ogImage, width: b.ogImage?.width ?? b.featuredImage?.width ?? undefined, height: b.ogImage?.height ?? b.featuredImage?.height ?? undefined, alt: b.featuredImageAlt }] : undefined,
    },
    twitter: { card: 'summary_large_image', title: b.ogTitle || title, description: b.ogDescription || description, images: ogImage ? [ogImage] : undefined },
  };
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const res = await getPost(slug);
  if (!res) notFound();
  // Old slug → 308 permanent redirect to the new URL (keeps links and rankings).
  if ('redirectTo' in res) permanentRedirect(`/blog/${res.redirectTo}`);

  const { blog, related } = res;
  const url = absoluteUrl(`/blog/${blog.slug}`);

  return (
    <>
      <ReadingProgress />
      <BlogArticle blog={blog} url={url} />

      {related.length > 0 && (
        <section className="container-lux mt-28" aria-labelledby="related-title">
          <h2 id="related-title" className="text-4xl">Related articles</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {related.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.07}><BlogCardView post={p} /></Reveal>
            ))}
          </div>
        </section>
      )}

      <CtaBand />

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          mainEntityOfPage: { '@type': 'WebPage', '@id': url },
          headline: blog.title.slice(0, 110),
          description: blog.metaDescription || blog.excerpt,
          image: blog.featuredImage ? [blog.featuredImage.url] : undefined,
          datePublished: blog.publishedAt,
          dateModified: blog.updatedAt,
          author: { '@type': 'Person', name: blog.authorName },
          publisher: { '@type': 'Organization', name: SITE_NAME, logo: { '@type': 'ImageObject', url: absoluteUrl('/icon.svg') } },
          articleSection: blog.category?.name,
          keywords: blog.tags.map((t) => t.name).join(', ') || undefined,
          wordCount: blog.content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length,
        }}
      />
    </>
  );
}
