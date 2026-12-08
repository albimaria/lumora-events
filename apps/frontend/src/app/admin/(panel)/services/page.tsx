'use client';

import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Check, Loader2, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Field, Modal, PageHeader, Skeleton, StatusBadge, Toggle } from '@/components/admin/ui';
import { ImagePicker } from '@/components/admin/ImagePicker';
import { useToast } from '@/components/admin/Toaster';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api-client';
import { slugify } from '@/lib/format';
import { SERVICE_ICONS, serviceIcon } from '@/lib/service-icons';
import type { ServiceItem } from '@/lib/types';

interface ServiceForm {
  title: string; slug: string; tagline: string; description: string; features: string[]; icon: string;
  status: 'DRAFT' | 'PUBLISHED'; imageId: string | null; imageUrl: string | null; imageAlt: string; sortOrder: string;
}

const blank: ServiceForm = {
  title: '', slug: '', tagline: '', description: '', features: [], icon: 'Sparkles', status: 'DRAFT',
  imageId: null, imageUrl: null, imageAlt: '', sortOrder: '0',
};

const toForm = (s: ServiceItem): ServiceForm => ({
  title: s.title, slug: s.slug, tagline: s.tagline, description: s.description, features: s.features, icon: s.icon ?? 'Sparkles',
  status: s.status, imageId: s.imageId, imageUrl: s.imageUrl, imageAlt: s.imageAlt ?? '', sortOrder: String(s.sortOrder),
});

function validateService(f: ServiceForm) {
  const e: Partial<Record<keyof ServiceForm, string>> = {};
  if (f.title.trim().length < 3) e.title = 'Title must be at least 3 characters.';
  if (f.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug)) e.slug = 'Use lowercase letters, numbers and hyphens only.';
  if (f.tagline.trim().length < 5) e.tagline = 'Tagline must be at least 5 characters.';
  if (f.description.trim().length < 20) e.description = 'Description must be at least 20 characters.';
  if (f.imageUrl && !f.imageAlt.trim()) e.imageAlt = 'Describe the image for accessibility and SEO.';
  return e;
}

export default function ServicesAdminPage() {
  const toast = useToast();
  const [rows, setRows] = useState<ServiceItem[] | null>(null);
  const [editing, setEditing] = useState<ServiceItem | 'new' | null>(null);
  const [form, setForm] = useState<ServiceForm>(blank);
  const [feature, setFeature] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof ServiceForm, string>>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<ServiceItem | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const [version, setVersion] = useState(0);
  const load = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    apiGet<ServiceItem[]>('/admin/services').then(setRows).catch((e: Error) => { toast('error', e.message); setRows([]); });
  }, [version, toast]);

  function open(item: ServiceItem | 'new') {
    setEditing(item);
    setForm(item === 'new' ? blank : toForm(item));
    setFeature('');
    setErrors({});
  }
  const set = <K extends keyof ServiceForm>(k: K) => (v: ServiceForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  function addFeature() {
    const v = feature.trim();
    if (!v) return;
    if (form.features.length >= 12) return toast('error', 'A service can list up to 12 features.');
    if (!form.features.includes(v)) set('features')([...form.features, v.slice(0, 120)]);
    setFeature('');
  }

  async function save() {
    const errs = validateService(form);
    setErrors(errs);
    if (Object.keys(errs).length) return toast('error', 'Please fix the highlighted fields.');
    const body = {
      title: form.title, slug: form.slug || slugify(form.title), tagline: form.tagline, description: form.description,
      features: form.features, icon: form.icon, status: form.status,
      imageId: form.imageId ?? '', imageUrl: form.imageId ? '' : (form.imageUrl ?? ''), imageAlt: form.imageAlt,
      sortOrder: Number(form.sortOrder) || 0,
    };
    setSaving(true);
    try {
      if (editing === 'new') await apiPost('/admin/services', body);
      else if (editing) await apiPatch(`/admin/services/${editing.id}`, body);
      toast('success', editing === 'new' ? 'Service created.' : 'Service updated.');
      setEditing(null);
      void load();
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(s: ServiceItem) {
    const status = s.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await apiPatch(`/admin/services/${s.id}`, { status });
      setRows((r) => r?.map((x) => (x.id === s.id ? { ...x, status } : x)) ?? r);
      toast('success', status === 'PUBLISHED' ? 'Service is now live.' : 'Service hidden from the website.');
    } catch (err) {
      toast('error', (err as Error).message);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusyDelete(true);
    try {
      await apiDelete(`/admin/services/${deleting.id}`);
      setRows((r) => r?.filter((x) => x.id !== deleting.id) ?? r);
      toast('success', 'Service deleted.');
      setDeleting(null);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setBusyDelete(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Services Manager" description="What you offer, in the order it appears on the Services and Home pages."
        actions={<Button onClick={() => open('new')}><Plus className="size-4" />New service</Button>} />

      {rows === null ? (
        <div className="space-y-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : rows.length === 0 ? (
        <EmptyState icon={Sparkles} title="No services yet">Add the services you offer so visitors can find them.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {rows.map((s) => {
            const Icon = serviceIcon(s.icon);
            return (
              <li key={s.id} className="card-lux flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div className="relative h-20 w-full shrink-0 overflow-hidden rounded-xl bg-ink-800 sm:w-32">
                  {s.imageUrl && <Image src={s.imageUrl} alt={s.imageAlt ?? ''} fill sizes="128px" className="object-cover" />}
                  <span className="absolute bottom-1.5 left-1.5 grid size-7 place-items-center rounded-full bg-ink-950/85 text-gold-300"><Icon className="size-3.5" /></span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl leading-tight">{s.title}</h2>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="mt-0.5 truncate text-sm text-mist">{s.tagline}</p>
                  <p className="mt-1 text-xs text-haze">{s.features.length} feature{s.features.length === 1 ? '' : 's'} · order {s.sortOrder}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Toggle id={`pub-${s.id}`} checked={s.status === 'PUBLISHED'} onChange={() => togglePublish(s)} label="Live" />
                  <button type="button" onClick={() => open(s)} aria-label={`Edit ${s.title}`} className="grid size-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-ivory"><Pencil className="size-4" /></button>
                  <button type="button" onClick={() => setDeleting(s)} aria-label={`Delete ${s.title}`} className="grid size-9 place-items-center rounded-full text-mist hover:bg-danger/10 hover:text-danger"><Trash2 className="size-4" /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={editing !== null} onClose={() => !saving && setEditing(null)} title={editing === 'new' ? 'New service' : 'Edit service'} wide>
        <form onSubmit={(ev) => { ev.preventDefault(); void save(); }} noValidate className="grid gap-5 md:grid-cols-[1fr_18rem]">
          <div className="grid gap-4">
            <Field id="sv-title" label="Title" value={form.title} onChange={set('title')} max={120} required error={errors.title} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="sv-slug" label="URL slug" value={form.slug} max={140} error={errors.slug}
                onChange={(v) => set('slug')(v.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-'))}
                hint={form.slug ? undefined : `Leave empty to use “${slugify(form.title) || 'auto-generated'}”`} />
              <Field id="sv-sort" label="Sort order" type="number" value={form.sortOrder} onChange={set('sortOrder')} hint="Lower numbers appear first." />
            </div>
            <Field id="sv-tagline" label="Tagline" value={form.tagline} onChange={set('tagline')} max={200} required error={errors.tagline} />
            <Field id="sv-desc" label="Description" value={form.description} onChange={set('description')} max={4000} required textarea rows={5} error={errors.description} />
            <div>
              <label htmlFor="sv-feature" className="field-label">What’s included ({form.features.length}/12)</label>
              <div className="flex gap-2">
                <input id="sv-feature" className="field" value={feature} maxLength={120} placeholder="e.g. Venue scouting & negotiation"
                  onChange={(e) => setFeature(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addFeature(); } }} />
                <Button type="button" variant="subtle" onClick={addFeature}>Add</Button>
              </div>
              {form.features.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {form.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-3 py-2 text-sm">
                      <Check className="size-3.5 text-gold-300" /><span className="flex-1">{f}</span>
                      <button type="button" aria-label={`Remove ${f}`} onClick={() => set('features')(form.features.filter((x) => x !== f))} className="text-haze hover:text-danger"><X className="size-3.5" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="grid content-start gap-4">
            <ImagePicker id="sv-image" label="Image" seoName={form.slug || slugify(form.title)} value={form.imageUrl ? { id: form.imageId, url: form.imageUrl } : null}
              onChange={(a) => setForm((f) => ({ ...f, imageId: a?.id ?? null, imageUrl: a?.url ?? null }))} />
            <Field id="sv-alt" label="Image alt text" value={form.imageAlt} onChange={set('imageAlt')} max={250} recommended={[40, 125]} error={errors.imageAlt} textarea rows={2} />
            <fieldset>
              <legend className="field-label">Icon</legend>
              <div className="grid grid-cols-6 gap-1.5">
                {Object.entries(SERVICE_ICONS).map(([key, Icon]) => (
                  <button key={key} type="button" onClick={() => set('icon')(key)} aria-label={key} aria-pressed={form.icon === key} title={key}
                    className={clsx('grid aspect-square place-items-center rounded-lg border transition', form.icon === key ? 'border-gold-300 bg-gold-300/15 text-gold-200' : 'border-white/10 text-mist hover:border-white/25')}>
                    <Icon className="size-4" />
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="sv-status" className="field-label">Status</label>
              <select id="sv-status" className="field" value={form.status} onChange={(e) => set('status')(e.target.value as ServiceForm['status'])}>
                <option value="DRAFT">Draft — hidden</option>
                <option value="PUBLISHED">Published — visible</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-5 md:col-span-2">
            <Button type="button" variant="subtle" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />}{editing === 'new' ? 'Create service' : 'Save changes'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={deleting !== null} title="Delete service?" busy={busyDelete} onCancel={() => setDeleting(null)} onConfirm={confirmDelete}
        message={<>“{deleting?.title}” will be removed from the website permanently.</>} />
    </div>
  );
}
