'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, Circle, ExternalLink, Eye, Link2, Loader2, Lock, Plus, Save, Send, Trash2, Undo2, Unlock, X } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Field, StatusBadge } from '../ui';
import { ImagePicker } from '../ImagePicker';
import { useToast } from '../Toaster';
import { RichTextEditor } from './RichTextEditor';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api-client';
import { slugify } from '@/lib/format';
import { SITE_URL } from '@/lib/site';
import type { BlogFull, Category, PublishStatus } from '@/lib/types';

export interface FormState {
  title: string;
  slug: string;
  authorName: string;
  excerpt: string;
  content: string;
  featuredImageId: string | null;
  featuredImageUrl: string | null;
  featuredImageAlt: string;
  categoryId: string;
  tags: string[];
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImageId: string | null;
  ogImageUrl: string | null;
  status: PublishStatus;
  publishedAt: string; // datetime-local value
}

const toLocalInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export function fromBlog(b?: BlogFull | null): FormState {
  return {
    title: b?.title ?? '', slug: b?.slug ?? '', authorName: b?.authorName ?? '', excerpt: b?.excerpt ?? '', content: b?.content ?? '',
    featuredImageId: b?.featuredImageId ?? null, featuredImageUrl: b?.featuredImage?.url ?? null, featuredImageAlt: b?.featuredImageAlt === b?.title ? '' : b?.featuredImageAlt ?? '',
    categoryId: b?.categoryId ?? '', tags: b?.tags.map((t) => t.name) ?? [],
    metaTitle: b?.metaTitle ?? '', metaDescription: b?.metaDescription ?? '', focusKeyword: b?.focusKeyword ?? '', canonicalUrl: b?.canonicalUrl ?? '',
    ogTitle: b?.ogTitle ?? '', ogDescription: b?.ogDescription ?? '', ogImageId: b?.ogImageId ?? null, ogImageUrl: b?.ogImage?.url ?? null,
    status: b?.status ?? 'DRAFT', publishedAt: toLocalInput(b?.publishedAt ?? null),
  };
}

type Errors = Partial<Record<keyof FormState, string>>;

export function validateBlog(f: FormState, intent: PublishStatus): Errors {
  const e: Errors = {};
  if (f.title.trim().length < 5) e.title = 'Title must be at least 5 characters.';
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug)) e.slug = 'Use lowercase letters, numbers and single hyphens only.';
  if (f.authorName.trim().length < 2) e.authorName = 'Author name is required.';
  if (f.excerpt.trim().length < 20) e.excerpt = 'Short description must be at least 20 characters.';
  if (f.content.replace(/<[^>]+>/g, '').trim().length < 20) e.content = 'Write at least a few sentences of content.';
  if (f.canonicalUrl && !/^https?:\/\/\S+$/.test(f.canonicalUrl)) e.canonicalUrl = 'Must be a full URL starting with https://';
  if (intent !== 'DRAFT' && !f.featuredImageId) e.featuredImageId = 'Add a featured image before publishing.';
  if (f.featuredImageId && f.featuredImageAlt.trim().length < 5) e.featuredImageAlt = 'Describe the featured image (alt text).';
  if (intent === 'SCHEDULED' && (!f.publishedAt || new Date(f.publishedAt) <= new Date())) e.publishedAt = 'Pick a future date and time.';
  return e;
}

function seoChecks(f: FormState) {
  const kw = f.focusKeyword.trim().toLowerCase();
  const text = f.content.replace(/<[^>]+>/g, ' ').toLowerCase();
  const firstPara = (f.content.match(/<p>(.*?)<\/p>/i)?.[1] ?? '').toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;
  const title = (f.metaTitle || f.title).toLowerCase();
  const desc = (f.metaDescription || f.excerpt).toLowerCase();
  return [
    { ok: Boolean(kw), label: 'Focus keyword set' },
    { ok: Boolean(kw) && title.includes(kw), label: 'Keyword in SEO title' },
    { ok: Boolean(kw) && desc.includes(kw), label: 'Keyword in meta description' },
    { ok: Boolean(kw) && f.slug.includes(slugify(kw)), label: 'Keyword in URL slug' },
    { ok: Boolean(kw) && firstPara.includes(kw), label: 'Keyword in first paragraph' },
    { ok: (f.metaTitle || f.title).length >= 30 && (f.metaTitle || f.title).length <= 60, label: 'SEO title 30–60 characters' },
    { ok: (f.metaDescription || f.excerpt).length >= 70 && (f.metaDescription || f.excerpt).length <= 160, label: 'Meta description 70–160 characters' },
    { ok: words >= 300, label: `Content length ≥ 300 words (${words})` },
    { ok: /<h2/i.test(f.content), label: 'Uses H2 subheadings' },
    { ok: !/<img(?![^>]*alt="[^"]+")/i.test(f.content), label: 'All inline images have alt text' },
    { ok: Boolean(f.featuredImageId && f.featuredImageAlt), label: 'Featured image with alt text' },
  ];
}

export function BlogEditor({ initial }: { initial?: BlogFull | null }) {
  const router = useRouter();
  const toast = useToast();
  const [blog, setBlog] = useState<BlogFull | null>(initial ?? null);
  const [f, setF] = useState<FormState>(() => fromBlog(initial));
  const [errors, setErrors] = useState<Errors>({});
  const [slugLocked, setSlugLocked] = useState(Boolean(initial)); // new posts: slug follows the title until edited
  const [slugResult, setSlugResult] = useState<{ slug: string; available: boolean | null; reason: string | null } | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState<PublishStatus | 'preview' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dirty, setDirty] = useState(false);
  const isPublished = blog?.status === 'PUBLISHED';

  useEffect(() => { apiGet<Category[]>('/blogs/categories').then(setCategories).catch(() => {}); }, []);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setF((s) => ({ ...s, [k]: v, ...(k === 'title' && !slugLocked ? { slug: slugify(v as string) } : {}) }));
    setDirty(true);
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  // Live duplicate-slug check (debounced). Only the async result is state; the rest is derived.
  const needsSlugCheck = Boolean(f.slug) && !(blog && f.slug === blog.slug);
  useEffect(() => {
    if (!needsSlugCheck) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({ slug: f.slug, ...(blog ? { excludeId: blog.id } : {}) });
        const r = await apiGet<{ available: boolean; reason: string | null }>(`/admin/blogs/slug-check?${qs}`);
        if (!cancelled) setSlugResult({ slug: f.slug, ...r });
      } catch {
        if (!cancelled) setSlugResult({ slug: f.slug, available: null, reason: null });
      }
    }, 400);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [f.slug, blog, needsSlugCheck]);
  const slugState: { checking: boolean; available: boolean | null; reason?: string | null } = !f.slug
    ? { checking: false, available: null }
    : !needsSlugCheck
      ? { checking: false, available: true }
      : slugResult?.slug === f.slug
        ? { checking: false, available: slugResult.available, reason: slugResult.reason }
        : { checking: true, available: null };

  const checks = useMemo(() => seoChecks(f), [f]);
  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);

  function payload(status: PublishStatus) {
    return {
      title: f.title, slug: f.slug, authorName: f.authorName, excerpt: f.excerpt, content: f.content,
      featuredImageId: f.featuredImageId, featuredImageAlt: f.featuredImageAlt, categoryId: f.categoryId, tags: f.tags,
      metaTitle: f.metaTitle, metaDescription: f.metaDescription, focusKeyword: f.focusKeyword, canonicalUrl: f.canonicalUrl,
      ogTitle: f.ogTitle, ogDescription: f.ogDescription, ogImageId: f.ogImageId,
      status,
      ...(f.publishedAt && (status === 'SCHEDULED' || status === 'PUBLISHED') ? { publishedAt: new Date(f.publishedAt).toISOString() } : {}),
    };
  }

  async function save(status: PublishStatus, opts: { preview?: boolean } = {}) {
    const errs = validateBlog(f, status);
    if (slugState.available === false) errs.slug = slugState.reason ?? 'This slug is already in use.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast('error', 'Please fix the highlighted fields.');
      document.getElementById(`b-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    setSaving(opts.preview ? 'preview' : status);
    try {
      const body = payload(status);
      // "Publish now" from a scheduled draft should not keep a future date.
      if (status === 'PUBLISHED' && f.publishedAt && new Date(f.publishedAt) > new Date()) delete (body as { publishedAt?: string }).publishedAt;
      const saved = blog ? await apiPatch<BlogFull>(`/admin/blogs/${blog.id}`, body) : await apiPost<BlogFull>('/admin/blogs', body);
      setBlog(saved);
      setF(fromBlog(saved));
      setSlugLocked(true);
      setDirty(false);
      if (opts.preview) {
        window.open(`/admin/preview/${saved.id}`, '_blank', 'noopener');
      } else {
        toast('success', status === 'PUBLISHED' ? 'Published — the post is live on the blog.' : status === 'SCHEDULED' ? 'Scheduled for publication.' : 'Draft saved.');
      }
      if (!blog) router.replace(`/admin/blog/${saved.id}`);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setSaving(null);
    }
  }

  async function remove() {
    if (!blog) return;
    try {
      await apiDelete(`/admin/blogs/${blog.id}`);
      toast('success', 'Post deleted.');
      router.replace('/admin/blog');
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }

  function addTag(raw: string) {
    const t = raw.trim().replace(/,$/, '');
    if (!t || f.tags.includes(t) || f.tags.length >= 10) return;
    set('tags', [...f.tags, t.slice(0, 40)]);
    setTagInput('');
  }

  async function addCategory() {
    const name = window.prompt('New blog category');
    if (!name?.trim()) return;
    try {
      const c = await apiPost<Category>('/admin/blogs/categories', { name: name.trim() });
      setCategories((cs) => [...cs, c]);
      set('categoryId', c.id);
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }

  const serpTitle = f.metaTitle || f.title || 'Your post title';
  const serpDesc = f.metaDescription || f.excerpt || 'Your meta description will appear here in Google search results.';
  const publicUrl = `${SITE_URL}/blog/${f.slug || 'your-post-slug'}`;

  return (
    <div>
      {/* Header bar */}
      <div className="sticky top-0 z-20 -mx-4 mb-6 border-b border-white/[0.06] bg-ink-950/90 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8 lg:top-0">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/blog" className="grid size-9 place-items-center rounded-full border border-white/10 text-mist hover:text-ivory" aria-label="Back to Blog Manager"><ArrowLeft className="size-4" /></Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-2xl">{blog ? 'Edit post' : 'New post'}</p>
            <div className="flex items-center gap-2 text-xs text-haze">{blog && <StatusBadge status={blog.status} />}{dirty && <span>Unsaved changes</span>}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="subtle" size="sm" onClick={() => save(blog?.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT', { preview: true })} disabled={Boolean(saving)}>
              {saving === 'preview' ? <Loader2 className="size-3.5 animate-spin" /> : <Eye className="size-3.5" />} Preview
            </Button>
            {isPublished ? (
              <>
                <Button variant="subtle" size="sm" onClick={() => save('DRAFT')} disabled={Boolean(saving)}><Undo2 className="size-3.5" /> Unpublish</Button>
                <Button size="sm" onClick={() => save('PUBLISHED')} disabled={Boolean(saving)}>
                  {saving === 'PUBLISHED' ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Update
                </Button>
              </>
            ) : (
              <>
                <Button variant="subtle" size="sm" onClick={() => save('DRAFT')} disabled={Boolean(saving)}>
                  {saving === 'DRAFT' ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save draft
                </Button>
                {f.status === 'SCHEDULED' || (f.publishedAt && new Date(f.publishedAt) > new Date()) ? (
                  <Button size="sm" onClick={() => save('SCHEDULED')} disabled={Boolean(saving)}>
                    {saving === 'SCHEDULED' ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />} Schedule
                  </Button>
                ) : null}
                <Button size="sm" onClick={() => save('PUBLISHED')} disabled={Boolean(saving)}>
                  {saving === 'PUBLISHED' ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />} Publish now
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        {/* ---------- Main column ---------- */}
        <div className="space-y-6">
          <section className="card-lux space-y-5 p-6">
            <Field id="b-title" label="Blog title" value={f.title} onChange={(v) => set('title', v)} max={160} recommended={[30, 70]} required error={errors.title}
              hint="The page’s H1. Clear and specific works best." />

            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="b-slug" className="field-label">URL slug <span className="text-gold-400">*</span></label>
                <button type="button" onClick={() => setSlugLocked((l) => !l)} className="inline-flex items-center gap-1 text-[0.7rem] text-haze hover:text-gold-200">
                  {slugLocked ? <><Lock className="size-3" /> Manual</> : <><Unlock className="size-3" /> Auto from title</>}
                </button>
              </div>
              <div className={clsx('flex items-stretch overflow-hidden rounded-xl border bg-ink-950/60 focus-within:border-gold-400/70', errors.slug || slugState.available === false ? 'border-danger/60' : 'border-white/10')}>
                <span className="hidden items-center border-r border-white/10 px-3 text-xs text-haze sm:flex">/blog/</span>
                <input id="b-slug" value={f.slug} maxLength={180} aria-invalid={Boolean(errors.slug) || slugState.available === false} aria-describedby="b-slug-meta"
                  onChange={(e) => { setSlugLocked(true); set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-{2,}/g, '-')); }}
                  onBlur={() => set('slug', slugify(f.slug))}
                  className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none" />
                <span className="flex items-center px-3" aria-hidden>
                  {slugState.checking ? <Loader2 className="size-4 animate-spin text-haze" /> : slugState.available === true ? <Check className="size-4 text-success" /> : slugState.available === false ? <X className="size-4 text-danger" /> : null}
                </span>
              </div>
              <div id="b-slug-meta" aria-live="polite">
                {errors.slug ? <p className="field-error">{errors.slug}</p>
                  : slugState.available === false ? <p className="field-error">{slugState.reason ?? 'Slug already in use'} — choose another.</p>
                  : <p className="field-hint">Short, lowercase, hyphenated and keyword-rich, e.g. <code>essential-wedding-planning-tips</code>.{isPublished && ' Changing it on a published post automatically redirects the old URL.'}</p>}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="b-authorName" label="Author name" value={f.authorName} onChange={(v) => set('authorName', v)} max={100} required error={errors.authorName} />
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor="b-category" className="field-label">Category</label>
                  <button type="button" onClick={addCategory} className="inline-flex items-center gap-1 text-[0.7rem] text-haze hover:text-gold-200"><Plus className="size-3" /> New</button>
                </div>
                <select id="b-category" value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)} className="field">
                  <option value="">No category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>

            <Field id="b-excerpt" label="Short description" value={f.excerpt} onChange={(v) => set('excerpt', v)} max={300} recommended={[120, 160]} textarea rows={3} required error={errors.excerpt}
              hint="Shown on the blog card and used as the meta description if you leave that empty." />
          </section>

          <section className="card-lux p-6">
            <span className="field-label" id="b-content-label">Full blog content <span className="text-gold-400">*</span></span>
            <div id="b-content" tabIndex={-1} aria-labelledby="b-content-label">
              <RichTextEditor value={f.content} onChange={(html) => set('content', html)} onError={(m) => toast('error', m)} invalid={Boolean(errors.content)} />
            </div>
            {errors.content && <p className="field-error">{errors.content}</p>}
          </section>

          {/* SEO */}
          <section className="card-lux space-y-5 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl">Search engine optimisation</h2>
              <span className={clsx('rounded-full px-3 py-1 text-xs font-bold', score >= 80 ? 'bg-success/15 text-success' : score >= 50 ? 'bg-warning/15 text-warning' : 'bg-danger/15 text-danger')}>SEO score {score}</span>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#fff] p-5 text-left font-[arial,sans-serif]" aria-label="Google search preview">
              <p className="truncate text-xs text-[#202124]">{SITE_URL.replace(/^https?:\/\//, '')} › blog › {f.slug || '…'}</p>
              <p className="mt-1 truncate text-lg leading-snug text-[#1a0dab]">{serpTitle.length > 60 ? `${serpTitle.slice(0, 60)}…` : serpTitle}</p>
              <p className="mt-1 line-clamp-2 text-sm text-[#4d5156]">{serpDesc.length > 160 ? `${serpDesc.slice(0, 160)}…` : serpDesc}</p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field id="b-metaTitle" label="Meta title" value={f.metaTitle} onChange={(v) => set('metaTitle', v)} max={70} recommended={[30, 60]} placeholder={f.title} hint="Leave empty to use the blog title." />
              </div>
              <div className="sm:col-span-2">
                <Field id="b-metaDescription" label="Meta description" value={f.metaDescription} onChange={(v) => set('metaDescription', v)} max={170} recommended={[70, 160]} textarea rows={2} placeholder={f.excerpt} />
              </div>
              <Field id="b-focusKeyword" label="Focus keyword" value={f.focusKeyword} onChange={(v) => set('focusKeyword', v)} max={80} hint="The main phrase people would search for." />
              <Field id="b-canonicalUrl" label="Canonical URL" value={f.canonicalUrl} onChange={(v) => set('canonicalUrl', v)} max={500} error={errors.canonicalUrl} placeholder={publicUrl} hint="Only set if this article was first published elsewhere." />
            </div>
            <ul className="grid gap-2 border-t border-white/[0.06] pt-5 sm:grid-cols-2" aria-label="SEO checklist">
              {checks.map((c) => (
                <li key={c.label} className={clsx('flex items-center gap-2 text-xs', c.ok ? 'text-ivory/85' : 'text-haze')}>
                  {c.ok ? <CheckCircle2 className="size-3.5 text-success" /> : <Circle className="size-3.5" />} {c.label}
                </li>
              ))}
            </ul>
          </section>

          {/* Open Graph */}
          <section className="card-lux space-y-5 p-6">
            <h2 className="text-2xl">Social sharing (Open Graph)</h2>
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-5">
                <Field id="b-ogTitle" label="Open Graph title" value={f.ogTitle} onChange={(v) => set('ogTitle', v)} max={100} placeholder={f.metaTitle || f.title} />
                <Field id="b-ogDescription" label="Open Graph description" value={f.ogDescription} onChange={(v) => set('ogDescription', v)} max={200} textarea rows={3} placeholder={f.metaDescription || f.excerpt} />
                <ImagePicker id="b-ogImage" label="Open Graph image (1200×630 recommended)" value={f.ogImageUrl ? { id: f.ogImageId, url: f.ogImageUrl } : null} seoName={`${f.slug}-social`}
                  onChange={(a) => { set('ogImageId', a?.id ?? null); set('ogImageUrl', a?.url ?? null); }} />
              </div>
              <div aria-label="Social card preview">
                <p className="field-label">Preview</p>
                <div className="overflow-hidden rounded-xl border border-white/10 bg-ink-800">
                  <div className="relative aspect-[1.91/1] bg-ink-700">
                    {(f.ogImageUrl || f.featuredImageUrl) && <Image src={(f.ogImageUrl || f.featuredImageUrl)!} alt="" fill sizes="400px" className="object-cover" />}
                  </div>
                  <div className="p-4">
                    <p className="text-[0.65rem] uppercase tracking-wider text-haze">{SITE_URL.replace(/^https?:\/\//, '')}</p>
                    <p className="mt-1 line-clamp-1 font-semibold text-ivory">{f.ogTitle || f.metaTitle || f.title || 'Post title'}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-mist">{f.ogDescription || f.metaDescription || f.excerpt}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* ---------- Sidebar ---------- */}
        <aside className="space-y-6">
          <section className="card-lux space-y-4 p-6">
            <h2 className="text-xl">Publishing</h2>
            <div>
              <label htmlFor="b-status" className="field-label">Publication status</label>
              <select id="b-status" value={f.status} onChange={(e) => set('status', e.target.value as PublishStatus)} className="field">
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="SCHEDULED">Scheduled</option>
              </select>
            </div>
            <Field id="b-publishedAt" type="datetime-local" label="Published date" value={f.publishedAt} onChange={(v) => set('publishedAt', v)} error={errors.publishedAt}
              hint="Leave empty to use the moment you publish. A future date schedules the post." />
            {blog?.status === 'PUBLISHED' && (
              <a href={`/blog/${blog.slug}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-xs text-gold-300 hover:text-gold-200">
                <ExternalLink className="size-3.5" /> View live post
              </a>
            )}
          </section>

          <section className="card-lux space-y-4 p-6">
            <h2 className="text-xl">Featured image</h2>
            <ImagePicker id="b-featuredImageId" label="Image (shown on the card and at the top of the post)" value={f.featuredImageUrl ? { id: f.featuredImageId, url: f.featuredImageUrl } : null}
              seoName={f.slug || f.title} onChange={(a) => { set('featuredImageId', a?.id ?? null); set('featuredImageUrl', a?.url ?? null); }} />
            {errors.featuredImageId && <p className="field-error">{errors.featuredImageId}</p>}
            <Field id="b-featuredImageAlt" label="Featured image alt text" value={f.featuredImageAlt} onChange={(v) => set('featuredImageAlt', v)} max={250} recommended={[40, 125]} error={errors.featuredImageAlt} />
          </section>

          <section className="card-lux space-y-3 p-6">
            <h2 className="text-xl">Tags</h2>
            <div className="flex flex-wrap gap-1.5">
              {f.tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-full border border-gold-400/30 bg-gold-400/10 px-2.5 py-1 text-xs text-gold-100">
                  {t}
                  <button type="button" aria-label={`Remove tag ${t}`} onClick={() => set('tags', f.tags.filter((x) => x !== t))} className="text-gold-300 hover:text-ivory"><X className="size-3" /></button>
                </span>
              ))}
            </div>
            <input aria-label="Add tag" value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="Type a tag and press Enter" className="field"
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagInput); } }} onBlur={() => addTag(tagInput)} />
            <p className="field-hint">Up to 10 tags.</p>
          </section>

          {blog && (
            <section className="card-lux space-y-3 p-6">
              <h2 className="text-xl">Share link</h2>
              <p className="flex items-center gap-2 break-all text-xs text-mist"><Link2 className="size-3.5 shrink-0 text-gold-400" />{`/blog/${blog.slug}`}</p>
              <Button variant="danger" size="sm" className="w-full" onClick={() => setConfirmDelete(true)}><Trash2 className="size-3.5" /> Delete post</Button>
            </section>
          )}
        </aside>
      </div>

      <ConfirmDialog open={confirmDelete} title="Delete this post?" onCancel={() => setConfirmDelete(false)} onConfirm={remove}
        message={<>“<strong className="text-ivory">{blog?.title}</strong>” will be permanently removed from the website.</>} />
    </div>
  );
}
