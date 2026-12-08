'use client';

import { Field } from '../ui';
import type { Category } from '@/lib/types';

export interface GalleryMeta {
  title: string;
  altText: string;
  caption: string;
  description: string;
  categoryId: string;
  seoTitle: string;
  seoDescription: string;
  status: 'DRAFT' | 'PUBLISHED';
}

export const emptyMeta = (title = ''): GalleryMeta => ({
  title, altText: '', caption: '', description: '', categoryId: '', seoTitle: '', seoDescription: '', status: 'DRAFT',
});

export function validateMeta(m: GalleryMeta, type: 'IMAGE' | 'VIDEO') {
  const e: Partial<Record<keyof GalleryMeta, string>> = {};
  if (m.title.trim().length < 2) e.title = 'Title is required (2+ characters).';
  if (type === 'IMAGE' && m.altText.trim().length < 5) e.altText = 'Alt text is required for images — describe what is in the photo.';
  return e;
}

/** Shared metadata form for uploading and editing gallery items. */
export function GalleryMetaFields({ idPrefix, meta, onChange, type, categories, errors = {} }: {
  idPrefix: string; meta: GalleryMeta; onChange: (m: GalleryMeta) => void; type: 'IMAGE' | 'VIDEO'; categories: Category[];
  errors?: Partial<Record<keyof GalleryMeta, string>>;
}) {
  const set = <K extends keyof GalleryMeta>(k: K) => (v: GalleryMeta[K]) => onChange({ ...meta, [k]: v });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field id={`${idPrefix}-title`} label={type === 'IMAGE' ? 'Image title' : 'Video title'} value={meta.title} onChange={set('title')} max={160} required error={errors.title} />
      </div>
      {type === 'IMAGE' && (
        <div className="sm:col-span-2">
          <Field id={`${idPrefix}-alt`} label="Alt text" value={meta.altText} onChange={set('altText')} max={250} recommended={[40, 125]} required error={errors.altText}
            hint="Describe the image for screen readers and Google Images, e.g. “Floral arch on a beach at sunset”. Avoid “image of…”." />
        </div>
      )}
      <div className="sm:col-span-2">
        <Field id={`${idPrefix}-caption`} label="Caption" value={meta.caption} onChange={set('caption')} max={300} hint="Shown with the image in the gallery lightbox." />
      </div>
      <div className="sm:col-span-2">
        <Field id={`${idPrefix}-desc`} label={type === 'IMAGE' ? 'Image description' : 'Video description'} value={meta.description} onChange={set('description')} max={2000} textarea rows={3} />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-cat`} className="field-label">Category</label>
        <select id={`${idPrefix}-cat`} value={meta.categoryId} onChange={(e) => set('categoryId')(e.target.value)} className="field">
          <option value="">Uncategorised</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${idPrefix}-status`} className="field-label">Publication status</label>
        <select id={`${idPrefix}-status`} value={meta.status} onChange={(e) => set('status')(e.target.value as GalleryMeta['status'])} className="field">
          <option value="DRAFT">Draft — hidden from the website</option>
          <option value="PUBLISHED">Published — visible in the gallery</option>
        </select>
      </div>
      <div className="sm:col-span-2 rounded-xl border border-white/[0.06] bg-ink-950/40 p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">Search appearance</p>
        <div className="grid gap-4">
          <Field id={`${idPrefix}-seot`} label="SEO title" value={meta.seoTitle} onChange={set('seoTitle')} max={70} recommended={[30, 60]} />
          <Field id={`${idPrefix}-seod`} label="SEO description" value={meta.seoDescription} onChange={set('seoDescription')} max={170} recommended={[70, 160]} textarea rows={2} />
        </div>
      </div>
    </div>
  );
}
