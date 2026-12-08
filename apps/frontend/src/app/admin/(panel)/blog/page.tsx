'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { BookOpen, ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog, PageHeader, Skeleton, StatusBadge } from '@/components/admin/ui';
import { useToast } from '@/components/admin/Toaster';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiDelete, apiGet } from '@/lib/api-client';
import { formatDate } from '@/lib/format';
import type { BlogCard, Category, Paged } from '@/lib/types';

export default function BlogManagerPage() {
  const toast = useToast();
  const [posts, setPosts] = useState<BlogCard[] | null>(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<BlogCard | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page), limit: '15' });
    if (q.trim()) qs.set('q', q.trim());
    if (status) qs.set('status', status);
    if (category) qs.set('category', category);
    try {
      const r = await apiGet<Paged<BlogCard>>(`/admin/blogs?${qs}`);
      setPosts(r.data);
      setMeta(r.meta);
    } catch (e) {
      toast('error', (e as Error).message);
      setPosts([]);
    }
  }, [page, q, status, category, toast]);

  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);
  useEffect(() => { apiGet<Category[]>('/blogs/categories').then(setCategories).catch(() => {}); }, []);
  // Back to page 1 whenever a filter changes (adjusting state during render, not in an effect).
  const filterKey = `${q}|${status}|${category}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await apiDelete(`/admin/blogs/${deleting.id}`);
      setPosts((p) => p?.filter((x) => x.id !== deleting.id) ?? null);
      toast('success', 'Post deleted.');
      setDeleting(null);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Blog Manager" description="Write, schedule and publish articles. Published posts appear on the public blog immediately."
        actions={<ButtonLink href="/admin/blog/new" size="sm"><Plus className="size-3.5" /> New post</ButtonLink>} />

      <div className="mt-6 flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-haze" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, description or author…" aria-label="Search posts" className="field pl-11" />
        </div>
        <div className="grid grid-cols-2 gap-2 lg:flex">
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="field lg:w-40">
            <option value="">All statuses</option><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option><option value="SCHEDULED">Scheduled</option>
          </select>
          <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="field lg:w-44">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div className="card-lux mt-6 overflow-hidden">
        {!posts ? (
          <div className="space-y-3 p-6">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : posts.length === 0 ? (
          <div className="p-6"><EmptyState icon={BookOpen} title="No posts found">{q || status || category ? 'Try clearing the filters.' : 'Write your first article.'}</EmptyState></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.06] text-[0.68rem] uppercase tracking-[0.14em] text-haze">
                <tr><th className="px-5 py-3 font-semibold">Post</th><th className="px-5 py-3 font-semibold">Status</th><th className="hidden px-5 py-3 font-semibold md:table-cell">Category</th><th className="hidden px-5 py-3 font-semibold lg:table-cell">Date</th><th className="px-5 py-3 text-right font-semibold">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {posts.map((p) => (
                  <tr key={p.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-4">
                        <div className="relative hidden h-12 w-18 shrink-0 overflow-hidden rounded-lg bg-ink-700 sm:block">
                          {p.featuredImage && <Image src={p.featuredImage.url} alt="" fill sizes="72px" className="object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <Link href={`/admin/blog/${p.id}`} className="line-clamp-1 font-semibold text-ivory hover:text-gold-100">{p.title}</Link>
                          <p className="text-xs text-haze">/blog/{p.slug} · {p.authorName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={p.status} /></td>
                    <td className="hidden px-5 py-4 text-mist md:table-cell">{p.category?.name ?? '—'}</td>
                    <td className="hidden px-5 py-4 text-xs text-mist lg:table-cell">{p.publishedAt ? formatDate(p.publishedAt, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        {p.status !== 'DRAFT' && <a href={`/blog/${p.slug}`} target="_blank" rel="noopener" aria-label={`View ${p.title}`} className="grid size-8 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-ivory"><ExternalLink className="size-3.5" /></a>}
                        <Link href={`/admin/blog/${p.id}`} aria-label={`Edit ${p.title}`} className="grid size-8 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-ivory"><Pencil className="size-3.5" /></Link>
                        <button type="button" onClick={() => setDeleting(p)} aria-label={`Delete ${p.title}`} className="grid size-8 place-items-center rounded-full text-mist hover:bg-danger/10 hover:text-danger"><Trash2 className="size-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {meta.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          <Button variant="subtle" size="sm" disabled={page <= 1} onClick={() => setPage((x) => x - 1)}>Previous</Button>
          <span className="text-haze">Page {meta.page} of {meta.totalPages}</span>
          <Button variant="subtle" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((x) => x + 1)}>Next</Button>
        </div>
      )}
      <ConfirmDialog open={Boolean(deleting)} title="Delete post?" busy={busy} onCancel={() => setDeleting(null)} onConfirm={confirmDelete}
        message={<>“<strong className="text-ivory">{deleting?.title}</strong>” will be permanently deleted.</>} />
    </div>
  );
}
