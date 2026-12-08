'use client';

import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Film, FolderPlus, ImageIcon, Images, Loader2, Pencil, Play, Search, Trash2, Upload } from 'lucide-react';
import { clsx } from 'clsx';
import { ConfirmDialog, Modal, PageHeader, Skeleton, StatusBadge } from '@/components/admin/ui';
import { GalleryUploader } from '@/components/admin/gallery/GalleryUploader';
import { GalleryMetaFields, validateMeta, type GalleryMeta } from '@/components/admin/gallery/GalleryMetaFields';
import { useToast } from '@/components/admin/Toaster';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api-client';
import { formatBytes } from '@/lib/upload-rules';
import { formatDate } from '@/lib/format';
import type { Category, GalleryItem, Paged } from '@/lib/types';

function GalleryManager() {
  const toast = useToast();
  const params = useSearchParams();
  const [items, setItems] = useState<GalleryItem[] | null>(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [uploadOpen, setUploadOpen] = useState(params.get('upload') === '1');
  const [editing, setEditing] = useState<GalleryItem | null>(null);
  const [deleting, setDeleting] = useState<GalleryItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page), limit: '24' });
    if (q.trim()) qs.set('q', q.trim());
    if (type) qs.set('type', type);
    if (status) qs.set('status', status);
    if (category) qs.set('category', category);
    try {
      const res = await apiGet<Paged<GalleryItem>>(`/admin/gallery?${qs}`);
      setItems(res.data);
      setMeta(res.meta);
    } catch (e) {
      toast('error', (e as Error).message);
      setItems([]);
    }
  }, [page, q, type, status, category, toast]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);
  useEffect(() => { apiGet<Category[]>('/gallery/categories').then(setCategories).catch(() => {}); }, []);
  // Back to page 1 whenever a filter changes (adjusting state during render, not in an effect).
  const filterKey = `${q}|${type}|${status}|${category}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  async function togglePublish(item: GalleryItem) {
    setBusyId(item.id);
    try {
      const next = item.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
      const updated = await apiPatch<GalleryItem>(`/admin/gallery/${item.id}`, { status: next });
      setItems((list) => list?.map((i) => (i.id === item.id ? updated : i)) ?? null);
      toast('success', next === 'PUBLISHED' ? `“${item.title}” is now live in the public gallery.` : `“${item.title}” is now hidden from the public gallery.`);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusyId(deleting.id);
    try {
      await apiDelete(`/admin/gallery/${deleting.id}`);
      setItems((list) => list?.filter((i) => i.id !== deleting.id) ?? null);
      setMeta((m) => ({ ...m, total: m.total - 1 }));
      toast('success', 'Item and its stored file were deleted.');
      setDeleting(null);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function addCategory() {
    const name = window.prompt('New gallery category name');
    if (!name?.trim()) return;
    try {
      const c = await apiPost<Category>('/admin/gallery/categories', { name: name.trim() });
      setCategories((cs) => [...cs, c]);
      toast('success', `Category “${c.name}” added.`);
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Gallery Manager"
        description="Upload, describe and publish photos and videos. Published items appear on the public Gallery page instantly."
        actions={
          <>
            <Button variant="subtle" size="sm" onClick={addCategory}><FolderPlus className="size-3.5" /> Category</Button>
            <Button size="sm" onClick={() => setUploadOpen(true)}><Upload className="size-3.5" /> Upload media</Button>
          </>
        }
      />

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-haze" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, alt text or caption…" aria-label="Search media" className="field pl-11" />
        </div>
        <div className="grid grid-cols-3 gap-2 lg:flex">
          <select aria-label="Filter by type" value={type} onChange={(e) => setType(e.target.value)} className="field lg:w-36">
            <option value="">All types</option><option value="IMAGE">Images</option><option value="VIDEO">Videos</option>
          </select>
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="field lg:w-40">
            <option value="">All statuses</option><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option>
          </select>
          <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="field lg:w-44">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <p className="mt-4 text-xs text-haze">{items ? `${meta.total} item${meta.total === 1 ? '' : 's'}` : 'Loading…'}</p>

      {/* Grid */}
      <div className="mt-4">
        {!items ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={Images} title="No media found">
            {q || type || status || category ? 'Try clearing the filters.' : 'Upload your first image or video to start the gallery.'}
          </EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <li key={item.id} className="card-lux group overflow-hidden">
                <div className="relative aspect-[4/3] bg-ink-800">
                  {item.type === 'IMAGE' ? (
                    <Image src={item.url} alt={item.altText ?? item.title} fill sizes="(min-width:1280px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover" />
                  ) : item.thumbnailUrl ? (
                    <Image src={item.thumbnailUrl} alt={item.title} fill sizes="25vw" className="object-cover" />
                  ) : (
                    <video src={`${item.url}#t=0.5`} muted preload="metadata" className="h-full w-full object-cover" />
                  )}
                  {item.type === 'VIDEO' && <span className="absolute inset-0 grid place-items-center"><Play className="size-10 fill-ivory/80 text-ivory/80" /></span>}
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <StatusBadge status={item.status} />
                  </div>
                  <span className="absolute right-3 top-3 grid size-7 place-items-center rounded-full bg-ink-950/70" title={item.type}>
                    {item.type === 'IMAGE' ? <ImageIcon className="size-3.5 text-gold-200" /> : <Film className="size-3.5 text-gold-200" />}
                  </span>
                </div>
                <div className="p-4">
                  <p className="truncate font-semibold text-ivory" title={item.title}>{item.title}</p>
                  <p className={clsx('mt-0.5 line-clamp-1 text-xs', item.altText ? 'text-mist' : 'text-warning')}>
                    {item.type === 'IMAGE' ? (item.altText ? `Alt: ${item.altText}` : 'Missing alt text') : item.description || 'Video'}
                  </p>
                  <p className="mt-2 text-[0.7rem] text-haze">{item.category?.name ?? 'Uncategorised'} · {formatBytes(item.sizeBytes)} · {formatDate(item.createdAt, { day: 'numeric', month: 'short' })}</p>
                  <div className="mt-4 flex gap-1.5">
                    <Button size="sm" variant={item.status === 'PUBLISHED' ? 'subtle' : 'outline'} className="flex-1" disabled={busyId === item.id} onClick={() => togglePublish(item)}>
                      {busyId === item.id ? <Loader2 className="size-3.5 animate-spin" /> : item.status === 'PUBLISHED' ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                      {item.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button size="sm" variant="subtle" aria-label={`Edit ${item.title}`} onClick={() => setEditing(item)}><Pencil className="size-3.5" /></Button>
                    <Button size="sm" variant="danger" aria-label={`Delete ${item.title}`} onClick={() => setDeleting(item)}><Trash2 className="size-3.5" /></Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {meta.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3 text-sm">
          <Button variant="subtle" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span className="text-haze">Page {meta.page} of {meta.totalPages}</span>
          <Button variant="subtle" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload media" wide>
        <GalleryUploader
          categories={categories}
          onClose={() => setUploadOpen(false)}
          onUploaded={(created) => { setItems((list) => [created, ...(list ?? [])]); setMeta((m) => ({ ...m, total: m.total + 1 })); }}
        />
      </Modal>

      <EditDialog item={editing} categories={categories} onClose={() => setEditing(null)}
        onSaved={(u) => { setItems((list) => list?.map((i) => (i.id === u.id ? u : i)) ?? null); setEditing(null); }} />

      <ConfirmDialog open={Boolean(deleting)} title="Delete media?" busy={busyId === deleting?.id} onCancel={() => setDeleting(null)} onConfirm={confirmDelete}
        message={<>“<strong className="text-ivory">{deleting?.title}</strong>” will be removed from the gallery and its stored file deleted. This cannot be undone.</>} />
    </div>
  );
}

function EditDialog({ item, categories, onClose, onSaved }: { item: GalleryItem | null; categories: Category[]; onClose: () => void; onSaved: (i: GalleryItem) => void }) {
  const toast = useToast();
  const [m, setM] = useState<GalleryMeta | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof GalleryMeta, string>>>({});
  const [saving, setSaving] = useState(false);

  // Load the item into the form when a different item is opened.
  const [prevItem, setPrevItem] = useState<GalleryItem | null>(null);
  if (item !== prevItem) {
    setPrevItem(item);
    setErrors({});
    setM(item ? {
      title: item.title, altText: item.altText ?? '', caption: item.caption ?? '', description: item.description ?? '',
      categoryId: item.category?.id ?? '', seoTitle: item.seoTitle ?? '', seoDescription: item.seoDescription ?? '', status: item.status,
    } : null);
  }

  async function save() {
    if (!item || !m) return;
    const errs = validateMeta(m, item.type);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const updated = await apiPatch<GalleryItem>(`/admin/gallery/${item.id}`, m);
      toast('success', 'Changes saved.');
      onSaved(updated);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={Boolean(item)} onClose={onClose} title="Edit media" wide>
      {item && m && (
        <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
          <div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-ink-800">
              {item.type === 'IMAGE'
                ? <Image src={item.url} alt={m.altText || item.title} fill sizes="256px" className="object-cover" />
                : <video src={item.url} controls className="h-full w-full object-cover" />}
            </div>
            <dl className="mt-3 space-y-1 text-xs text-haze">
              <div className="flex justify-between"><dt>Type</dt><dd className="text-mist">{item.mimeType}</dd></div>
              <div className="flex justify-between"><dt>Size</dt><dd className="text-mist">{formatBytes(item.sizeBytes)}</dd></div>
              {item.width && <div className="flex justify-between"><dt>Dimensions</dt><dd className="text-mist">{item.width} × {item.height}</dd></div>}
            </dl>
          </div>
          <div>
            <GalleryMetaFields idPrefix="edit" meta={m} onChange={(v) => { setM(v); setErrors({}); }} type={item.type} categories={categories} errors={errors} />
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="subtle" onClick={onClose}>Cancel</Button>
              <Button onClick={save} disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />}Save changes</Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function GalleryManagerPage() {
  return (
    <Suspense>
      <GalleryManager />
    </Suspense>
  );
}
