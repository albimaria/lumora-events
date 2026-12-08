'use client';

import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Loader2, MapPin, Pencil, Plus, Search, Star, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Field, Modal, PageHeader, Skeleton, StatusBadge, Toggle } from '@/components/admin/ui';
import { ImagePicker } from '@/components/admin/ImagePicker';
import { useToast } from '@/components/admin/Toaster';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api-client';
import { formatDate, slugify } from '@/lib/format';
import type { EventItem, Paged } from '@/lib/types';

interface EventForm {
  title: string; slug: string; category: string; summary: string; description: string; venue: string;
  eventDate: string; guestCount: string; featured: boolean; status: 'DRAFT' | 'PUBLISHED';
  imageId: string | null; imageUrl: string | null; imageAlt: string; sortOrder: string;
}

const blank: EventForm = {
  title: '', slug: '', category: '', summary: '', description: '', venue: '', eventDate: '', guestCount: '',
  featured: false, status: 'DRAFT', imageId: null, imageUrl: null, imageAlt: '', sortOrder: '0',
};

const toForm = (e: EventItem): EventForm => ({
  title: e.title, slug: e.slug, category: e.category, summary: e.summary, description: e.description, venue: e.venue ?? '',
  eventDate: e.eventDate ? e.eventDate.slice(0, 10) : '', guestCount: e.guestCount ? String(e.guestCount) : '',
  featured: e.featured, status: e.status, imageId: e.imageId, imageUrl: e.imageUrl, imageAlt: e.imageAlt ?? '', sortOrder: String(e.sortOrder),
});

function validateEvent(f: EventForm) {
  const e: Partial<Record<keyof EventForm, string>> = {};
  if (f.title.trim().length < 3) e.title = 'Title must be at least 3 characters.';
  if (f.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug)) e.slug = 'Use lowercase letters, numbers and hyphens only.';
  if (!f.category.trim()) e.category = 'Category is required (e.g. Wedding, Corporate).';
  if (f.summary.trim().length < 10) e.summary = 'Summary must be at least 10 characters.';
  if (f.description.trim().length < 20) e.description = 'Description must be at least 20 characters.';
  if (f.guestCount && (!/^\d+$/.test(f.guestCount) || Number(f.guestCount) < 1)) e.guestCount = 'Enter a whole number above 0.';
  if (f.imageUrl && !f.imageAlt.trim()) e.imageAlt = 'Describe the image for accessibility and SEO.';
  return e;
}

export default function EventsAdminPage() {
  const toast = useToast();
  const [rows, setRows] = useState<EventItem[] | null>(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<EventItem | 'new' | null>(null);
  const [form, setForm] = useState<EventForm>(blank);
  const [errors, setErrors] = useState<Partial<Record<keyof EventForm, string>>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<EventItem | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiGet<Paged<EventItem>>(`/admin/events?limit=50${q ? `&q=${encodeURIComponent(q)}` : ''}`);
      setRows(res.data);
    } catch (e) {
      toast('error', (e as Error).message);
      setRows([]);
    }
  }, [q, toast]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  function open(item: EventItem | 'new') {
    setEditing(item);
    setForm(item === 'new' ? blank : toForm(item));
    setErrors({});
  }

  const set = <K extends keyof EventForm>(k: K) => (v: EventForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    const errs = validateEvent(form);
    setErrors(errs);
    if (Object.keys(errs).length) return toast('error', 'Please fix the highlighted fields.');
    const body = {
      title: form.title, slug: form.slug || slugify(form.title), category: form.category, summary: form.summary,
      description: form.description, venue: form.venue, eventDate: form.eventDate || undefined,
      guestCount: form.guestCount ? Number(form.guestCount) : undefined, featured: form.featured, status: form.status,
      imageId: form.imageId ?? '', imageUrl: form.imageId ? '' : (form.imageUrl ?? ''), imageAlt: form.imageAlt,
      sortOrder: Number(form.sortOrder) || 0,
    };
    setSaving(true);
    try {
      if (editing === 'new') await apiPost('/admin/events', body);
      else if (editing) await apiPatch(`/admin/events/${editing.id}`, body);
      toast('success', editing === 'new' ? 'Event created.' : 'Event updated.');
      setEditing(null);
      void load();
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(e: EventItem) {
    const status = e.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await apiPatch(`/admin/events/${e.id}`, { status });
      setRows((r) => r?.map((x) => (x.id === e.id ? { ...x, status } : x)) ?? r);
      toast('success', status === 'PUBLISHED' ? 'Event is now live on the website.' : 'Event hidden from the website.');
    } catch (err) {
      toast('error', (err as Error).message);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusyDelete(true);
    try {
      await apiDelete(`/admin/events/${deleting.id}`);
      setRows((r) => r?.filter((x) => x.id !== deleting.id) ?? r);
      toast('success', 'Event deleted.');
      setDeleting(null);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setBusyDelete(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Events Manager" description="Showcase events on the public Events page. Featured events appear first."
        actions={<Button onClick={() => open('new')}><Plus className="size-4" />New event</Button>} />

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-haze" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events…" aria-label="Search events" className="field pl-10" />
      </div>

      {rows === null ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-80" />)}</div>
      ) : rows.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No events yet">Create your first event to show it on the public Events page.</EmptyState>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((e) => (
            <li key={e.id} className="card-lux flex flex-col overflow-hidden">
              <div className="relative aspect-[16/10] bg-ink-800">
                {e.imageUrl && <Image src={e.imageUrl} alt={e.imageAlt ?? ''} fill sizes="(min-width:1280px) 30vw, (min-width:768px) 45vw, 100vw" className="object-cover" />}
                <div className="absolute left-3 top-3 flex gap-2">
                  <span className="rounded-full bg-ink-950/85 backdrop-blur"><StatusBadge status={e.status} /></span>
                  {e.featured && <span className="inline-flex items-center gap-1 rounded-full bg-gold-300 px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-on-gold"><Star className="size-3" />Featured</span>}
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="eyebrow text-[0.6rem]">{e.category}</p>
                <h2 className="mt-1 text-2xl leading-tight">{e.title}</h2>
                <p className="mt-2 line-clamp-2 text-sm text-mist">{e.summary}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-haze">
                  {e.eventDate && <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{formatDate(e.eventDate)}</span>}
                  {e.venue && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{e.venue}</span>}
                  {e.guestCount && <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{e.guestCount} guests</span>}
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.06] pt-4">
                  <Toggle id={`pub-${e.id}`} checked={e.status === 'PUBLISHED'} onChange={() => togglePublish(e)} label="Published" />
                  <div className="flex gap-1">
                    <button type="button" onClick={() => open(e)} aria-label={`Edit ${e.title}`} className="grid size-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-ivory"><Pencil className="size-4" /></button>
                    <button type="button" onClick={() => setDeleting(e)} aria-label={`Delete ${e.title}`} className="grid size-9 place-items-center rounded-full text-mist hover:bg-danger/10 hover:text-danger"><Trash2 className="size-4" /></button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={editing !== null} onClose={() => !saving && setEditing(null)} title={editing === 'new' ? 'New event' : 'Edit event'} wide>
        <form onSubmit={(ev) => { ev.preventDefault(); void save(); }} noValidate className="grid gap-5 md:grid-cols-[1fr_18rem]">
          <div className="grid gap-4">
            <Field id="ev-title" label="Title" value={form.title} onChange={set('title')} max={160} required error={errors.title} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="ev-slug" label="URL slug" value={form.slug} onChange={(v) => set('slug')(v.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-'))} max={180} error={errors.slug}
                hint={form.slug ? undefined : `Leave empty to use “${slugify(form.title) || 'auto-generated'}”`} />
              <Field id="ev-cat" label="Category" value={form.category} onChange={set('category')} max={80} required error={errors.category} placeholder="Wedding" />
            </div>
            <Field id="ev-summary" label="Summary (shown on cards)" value={form.summary} onChange={set('summary')} max={300} required textarea rows={2} error={errors.summary} />
            <Field id="ev-desc" label="Full description" value={form.description} onChange={set('description')} max={5000} required textarea rows={6} error={errors.description} />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field id="ev-venue" label="Venue" value={form.venue} onChange={set('venue')} max={160} />
              <Field id="ev-date" label="Event date" type="date" value={form.eventDate} onChange={set('eventDate')} />
              <Field id="ev-guests" label="Guest count" value={form.guestCount} onChange={set('guestCount')} error={errors.guestCount} placeholder="250" />
            </div>
          </div>
          <div className="grid content-start gap-4">
            <ImagePicker id="ev-image" label="Cover image" seoName={form.slug || slugify(form.title)} value={form.imageUrl ? { id: form.imageId, url: form.imageUrl } : null}
              onChange={(a) => setForm((f) => ({ ...f, imageId: a?.id ?? null, imageUrl: a?.url ?? null }))} />
            <Field id="ev-alt" label="Image alt text" value={form.imageAlt} onChange={set('imageAlt')} max={250} recommended={[40, 125]} error={errors.imageAlt} textarea rows={2} />
            <div>
              <label htmlFor="ev-status" className="field-label">Status</label>
              <select id="ev-status" className="field" value={form.status} onChange={(e) => set('status')(e.target.value as EventForm['status'])}>
                <option value="DRAFT">Draft — hidden</option>
                <option value="PUBLISHED">Published — visible</option>
              </select>
            </div>
            <Field id="ev-sort" label="Sort order" type="number" value={form.sortOrder} onChange={set('sortOrder')} hint="Lower numbers appear first." />
            <Toggle id="ev-featured" checked={form.featured} onChange={set('featured')} label="Feature on Events page" />
          </div>
          <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-5 md:col-span-2">
            <Button type="button" variant="subtle" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />}{editing === 'new' ? 'Create event' : 'Save changes'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={deleting !== null} title="Delete event?" busy={busyDelete} onCancel={() => setDeleting(null)} onConfirm={confirmDelete}
        message={<>“{deleting?.title}” will be removed from the website permanently.</>} />
    </div>
  );
}
