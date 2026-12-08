'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { CheckCircle2, CircleAlert, ExternalLink, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, PageHeader, Skeleton, Toggle } from '@/components/admin/ui';
import { ImagePicker } from '@/components/admin/ImagePicker';
import { useToast } from '@/components/admin/Toaster';
import { apiGet, apiPatch } from '@/lib/api-client';
import { timeAgo } from '@/lib/format';
import { SITE_URL } from '@/lib/site';
import type { SeoSetting } from '@/lib/types';

const PAGES: { key: string; label: string; path: string }[] = [
  { key: 'home', label: 'Home', path: '/' },
  { key: 'about', label: 'About', path: '/about' },
  { key: 'services', label: 'Services', path: '/services' },
  { key: 'events', label: 'Events', path: '/events' },
  { key: 'gallery', label: 'Gallery', path: '/gallery' },
  { key: 'blog', label: 'Blog', path: '/blog' },
  { key: 'contact', label: 'Contact', path: '/contact' },
];

interface SeoForm { metaTitle: string; metaDescription: string; ogImageUrl: string; noIndex: boolean }

function checks(f: SeoForm) {
  return [
    { ok: f.metaTitle.length >= 30 && f.metaTitle.length <= 60, text: 'Title is 30–60 characters (not truncated in Google)' },
    { ok: f.metaDescription.length >= 120 && f.metaDescription.length <= 160, text: 'Description is 120–160 characters' },
    { ok: /lumora/i.test(f.metaTitle), text: 'Title includes the brand name' },
    { ok: Boolean(f.ogImageUrl), text: 'Social share image set (otherwise the site default is used)' },
    { ok: !f.noIndex, text: 'Page is indexable by search engines' },
  ];
}

export default function SeoAdminPage() {
  const toast = useToast();
  const [all, setAll] = useState<SeoSetting[] | null>(null);
  const [active, setActive] = useState('home');
  const [form, setForm] = useState<SeoForm>({ metaTitle: '', metaDescription: '', ogImageUrl: '', noIndex: false });
  const [errors, setErrors] = useState<Partial<Record<keyof SeoForm, string>>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiGet<SeoSetting[]>('/seo').then(setAll).catch((e: Error) => { toast('error', e.message); setAll([]); });
  }, [toast]);

  const current = all?.find((s) => s.pageKey === active);
  // Reset the form when switching pages or after a save returns fresh data.
  const [prevCurrent, setPrevCurrent] = useState<SeoSetting | undefined | null>(null);
  if (current !== prevCurrent) {
    setPrevCurrent(current);
    setForm({ metaTitle: current?.metaTitle ?? '', metaDescription: current?.metaDescription ?? '', ogImageUrl: current?.ogImageUrl ?? '', noIndex: current?.noIndex ?? false });
    setErrors({});
  }

  const page = PAGES.find((p) => p.key === active)!;
  const dirty = useMemo(() => !current
    ? Boolean(form.metaTitle || form.metaDescription)
    : form.metaTitle !== current.metaTitle || form.metaDescription !== current.metaDescription || form.ogImageUrl !== (current.ogImageUrl ?? '') || form.noIndex !== current.noIndex,
  [form, current]);
  const set = <K extends keyof SeoForm>(k: K) => (v: SeoForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  function switchTo(key: string) {
    if (dirty && !window.confirm('You have unsaved changes on this page. Discard them?')) return;
    setActive(key);
  }

  async function save() {
    const e: typeof errors = {};
    if (form.metaTitle.trim().length < 10 || form.metaTitle.length > 70) e.metaTitle = 'Meta title must be 10–70 characters.';
    if (form.metaDescription.trim().length < 50 || form.metaDescription.length > 170) e.metaDescription = 'Meta description must be 50–170 characters.';
    setErrors(e);
    if (Object.keys(e).length) return toast('error', 'Please fix the highlighted fields.');
    setSaving(true);
    try {
      const saved = await apiPatch<SeoSetting>(`/admin/seo/${active}`, form);
      setAll((a) => [...(a ?? []).filter((s) => s.pageKey !== active), saved]);
      toast('success', `SEO for the ${page.label} page saved — live on the next page load.`);
    } catch (err) {
      toast('error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const host = SITE_URL.replace(/^https?:\/\//, '');
  const list = checks(form);
  const score = Math.round((list.filter((c) => c.ok).length / list.length) * 100);

  return (
    <div className="space-y-8">
      <PageHeader title="SEO Settings" description="Meta titles, descriptions and share images for each of the seven public pages. Blog posts have their own SEO fields." />

      {all === null ? (
        <div className="grid gap-6 lg:grid-cols-[14rem_1fr]"><Skeleton className="h-80" /><Skeleton className="h-[32rem]" /></div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
          <nav aria-label="Pages" className="card-lux h-fit p-2">
            <ul className="flex gap-1 overflow-x-auto lg:flex-col">
              {PAGES.map((p) => {
                const s = all.find((x) => x.pageKey === p.key);
                return (
                  <li key={p.key}>
                    <button type="button" onClick={() => switchTo(p.key)} aria-current={active === p.key ? 'page' : undefined}
                      className={clsx('flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-sm transition', active === p.key ? 'bg-gold-300/15 text-gold-100' : 'text-mist hover:bg-white/[0.04] hover:text-ivory')}>
                      <span>{p.label}</span>
                      {s?.noIndex ? <span className="text-[0.6rem] font-bold uppercase text-warning">noindex</span> : !s ? <CircleAlert className="size-3.5 text-warning" aria-label="Not configured" /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
            <form onSubmit={(e) => { e.preventDefault(); void save(); }} noValidate className="card-lux space-y-5 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-3xl">{page.label} page</h2>
                  <a href={page.path} target="_blank" rel="noopener" className="mt-1 inline-flex items-center gap-1 text-xs text-haze hover:text-gold-200">{host}{page.path === '/' ? '' : page.path}<ExternalLink className="size-3" /></a>
                </div>
                {current && <p className="text-xs text-haze">Updated {timeAgo(current.updatedAt)}</p>}
              </div>
              <Field id="seo-title" label="Meta title" value={form.metaTitle} onChange={set('metaTitle')} max={70} recommended={[30, 60]} required error={errors.metaTitle}
                hint="Shown as the blue link in Google and in the browser tab." />
              <Field id="seo-desc" label="Meta description" value={form.metaDescription} onChange={set('metaDescription')} max={170} recommended={[120, 160]} required textarea rows={3} error={errors.metaDescription}
                hint="The snippet under the link in search results — write it like an invitation." />
              <ImagePicker id="seo-og" label="Social share image (1200×630 recommended)" seoName={`${page.key}-share`}
                value={form.ogImageUrl ? { url: form.ogImageUrl } : null} onChange={(a) => set('ogImageUrl')(a?.url ?? '')} />
              <div className="rounded-xl border border-white/[0.06] bg-ink-950/40 p-4">
                <Toggle id="seo-noindex" checked={form.noIndex} onChange={set('noIndex')} label="Hide this page from search engines (noindex)" />
                {form.noIndex && <p className="mt-2 text-xs text-warning">Search engines will drop this page from results and it is removed from sitemap.xml. Use only for pages you don’t want found.</p>}
              </div>
              <div className="flex items-center justify-end gap-3 border-t border-white/[0.06] pt-5">
                {dirty && <span className="text-xs text-warning">Unsaved changes</span>}
                <Button type="submit" disabled={saving || !dirty}>{saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}Save SEO</Button>
              </div>
            </form>

            <aside className="space-y-5">
              <div className="card-lux p-5">
                <p className="eyebrow text-[0.6rem]">Google preview</p>
                <div className="mt-3 rounded-xl bg-[#fff] p-4 shadow-sm font-sans">
                  <p className="truncate text-xs text-[#202124]">{host}{page.path === '/' ? '' : ` › ${page.key}`}</p>
                  <p className="mt-1 line-clamp-1 text-lg leading-snug text-[#1a0dab]">{form.metaTitle || 'Meta title'}</p>
                  <p className="mt-1 line-clamp-2 text-[0.8rem] leading-snug text-[#4d5156]">{form.metaDescription || 'Meta description appears here.'}</p>
                </div>
              </div>
              <div className="card-lux p-5">
                <p className="eyebrow text-[0.6rem]">Social share preview</p>
                <div className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-ink-950">
                  <div className="relative aspect-[1200/630] bg-ink-800">
                    <Image src={form.ogImageUrl || '/images/events/candlelit-head-table.webp'} alt="" fill sizes="350px" className="object-cover" />
                    {!form.ogImageUrl && <span className="absolute bottom-2 right-2 rounded bg-ink-950/80 px-2 py-0.5 text-[0.6rem] text-mist">site default</span>}
                  </div>
                  <div className="p-3">
                    <p className="text-[0.65rem] uppercase text-haze">{host}</p>
                    <p className="line-clamp-1 text-sm font-semibold text-ivory">{form.metaTitle || 'Meta title'}</p>
                    <p className="line-clamp-2 text-xs text-mist">{form.metaDescription}</p>
                  </div>
                </div>
              </div>
              <div className="card-lux p-5">
                <div className="flex items-baseline justify-between">
                  <p className="eyebrow text-[0.6rem]">SEO checklist</p>
                  <span className={clsx('text-2xl tabular-nums', score >= 80 ? 'text-success' : score >= 50 ? 'text-warning' : 'text-danger')}>{score}</span>
                </div>
                <ul className="mt-3 space-y-2">
                  {list.map((c) => (
                    <li key={c.text} className="flex gap-2 text-xs">
                      {c.ok ? <CheckCircle2 className="size-4 shrink-0 text-success" /> : <CircleAlert className="size-4 shrink-0 text-warning" />}
                      <span className={c.ok ? 'text-ivory/80' : 'text-mist'}>{c.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
