import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { BlogArticle } from '@/components/site/BlogArticle';
import { Header } from '@/components/site/Header';
import { StatusBadge } from '@/components/admin/ui';
import { absoluteUrl } from '@/lib/site';
import type { BlogFull } from '@/lib/types';

export const metadata = { title: 'Preview', robots: { index: false, follow: false } };

/**
 * Server-rendered preview of any post (including drafts), using the visitor's
 * admin session cookie. Renders with the exact public article component.
 */
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = (await cookies()).get('lumora_session')?.value;
  const res = await fetch(`${process.env.BACKEND_URL ?? 'http://localhost:4000'}/api/v1/admin/blogs/${encodeURIComponent(id)}`, {
    headers: { cookie: `lumora_session=${session ?? ''}` },
    cache: 'no-store',
  });
  if (!res.ok) notFound();
  const blog: BlogFull = await res.json();
  return (
    <div className="min-h-screen bg-ink-950">
      <div className="sticky top-0 z-[70] flex items-center justify-center gap-3 border-b border-warning/30 bg-warning/15 px-4 py-2 text-xs text-warning backdrop-blur">
        Preview mode <StatusBadge status={blog.status} /> {blog.status !== 'PUBLISHED' && '· not visible to the public yet'}
      </div>
      <div className="relative [&_header.fixed]:!absolute">
        <Header />
        <BlogArticle blog={blog} url={absoluteUrl(`/blog/${blog.slug}`)} />
      </div>
    </div>
  );
}
