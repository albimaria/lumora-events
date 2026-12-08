'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Film, ImageIcon, ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/Button';
import { uploadWithProgress } from '@/lib/api-client';
import { IMAGE_ACCEPT, IMAGE_TYPES, VIDEO_ACCEPT, VIDEO_TYPES, checkFile, formatBytes } from '@/lib/upload-rules';
import type { Category, GalleryItem } from '@/lib/types';
import { useToast } from '../Toaster';
import { GalleryMetaFields, emptyMeta, validateMeta, type GalleryMeta } from './GalleryMetaFields';

interface QueueItem {
  key: string;
  file: File;
  type: 'IMAGE' | 'VIDEO';
  preview: string;
  error: string | null; // file-level validation error (size / type)
  meta: GalleryMeta;
  metaErrors: Partial<Record<keyof GalleryMeta, string>>;
  thumbnail: File | null;
  thumbPreview: string | null;
  progress: number | null;
  state: 'ready' | 'uploading' | 'done' | 'failed';
  serverError?: string;
}

const titleFromFile = (name: string) =>
  name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\w/, (c) => c.toUpperCase()).slice(0, 160);

/**
 * Multi-file uploader. Every file is checked instantly against the 3 MB / 16 MB
 * limits for feedback, then uploaded one by one with progress. The server
 * re-validates size, MIME type and file signature regardless.
 */
export function GalleryUploader({ categories, onUploaded, onClose }: { categories: Category[]; onUploaded: (item: GalleryItem) => void; onClose: () => void }) {
  const toast = useToast();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // Release object URLs when the uploader closes.
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const objectUrl = (f: File) => {
    const u = URL.createObjectURL(f);
    urls.current.push(u);
    return u;
  };

  function add(files: FileList | File[]) {
    const items: QueueItem[] = Array.from(files).map((file) => {
      const type: 'IMAGE' | 'VIDEO' = VIDEO_TYPES.includes(file.type) ? 'VIDEO' : 'IMAGE';
      const known = IMAGE_TYPES.includes(file.type) || VIDEO_TYPES.includes(file.type);
      const error = known ? checkFile(file, type) : 'Unsupported file type. Use JPG, PNG, WebP (images) or MP4, WebM (videos).';
      return {
        key: `${file.name}-${file.size}-${Math.random()}`,
        file, type, error,
        preview: known ? objectUrl(file) : '',
        meta: emptyMeta(titleFromFile(file.name)),
        metaErrors: {},
        thumbnail: null, thumbPreview: null,
        progress: null, state: 'ready',
      };
    });
    setQueue((q) => [...q, ...items]);
  }

  const update = (key: string, patch: Partial<QueueItem>) => setQueue((q) => q.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  const remove = (key: string) => setQueue((q) => q.filter((i) => i.key !== key));

  async function uploadAll() {
    // Validate metadata first so the admin sees every problem at once.
    let invalid = false;
    const checked = queue.map((i) => {
      if (i.state === 'done' || i.error) return i;
      const metaErrors = validateMeta(i.meta, i.type);
      if (Object.keys(metaErrors).length) invalid = true;
      return { ...i, metaErrors };
    });
    setQueue(checked);
    if (invalid) return toast('error', 'Please fix the highlighted fields before uploading.');

    setBusy(true);
    let ok = 0;
    for (const item of checked) {
      if (item.state === 'done' || item.error) continue;
      const fd = new FormData();
      fd.append('file', item.file);
      fd.append('type', item.type);
      Object.entries(item.meta).forEach(([k, v]) => v && fd.append(k, v));
      if (item.thumbnail) fd.append('thumbnail', item.thumbnail);
      update(item.key, { state: 'uploading', progress: 0, serverError: undefined });
      try {
        const created = await uploadWithProgress<GalleryItem>('/admin/gallery', fd, (p) => update(item.key, { progress: p }));
        update(item.key, { state: 'done', progress: 100 });
        onUploaded(created);
        ok++;
      } catch (e) {
        update(item.key, { state: 'failed', progress: null, serverError: (e as Error).message });
      }
    }
    setBusy(false);
    if (ok) toast('success', `${ok} item${ok > 1 ? 's' : ''} uploaded.`);
  }

  const pending = queue.filter((i) => i.state !== 'done' && !i.error).length;

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
        className={clsx('rounded-2xl border-2 border-dashed p-8 text-center transition', drag ? 'border-gold-300 bg-gold-300/5' : 'border-white/12 bg-ink-950/40')}
      >
        <UploadCloud className="mx-auto size-10 text-gold-300" strokeWidth={1.3} />
        <p className="mt-3 text-sm text-ivory">Drag &amp; drop images or videos here</p>
        <p className="mt-1 text-xs text-haze">
          Images: JPG, JPEG, PNG, WebP · <strong className="text-gold-200">max 3 MB</strong> &nbsp;|&nbsp; Videos: MP4, WebM · <strong className="text-gold-200">max 16 MB</strong>
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-5" onClick={() => input.current?.click()}>Choose files</Button>
        <input ref={input} type="file" multiple accept={`${IMAGE_ACCEPT},${VIDEO_ACCEPT}`} className="sr-only" aria-label="Choose image or video files"
          onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ''; }} />
      </div>

      {queue.length > 0 && (
        <ul className="space-y-4">
          {queue.map((item) => (
            <li key={item.key} className={clsx('rounded-2xl border p-4', item.error || item.state === 'failed' ? 'border-danger/40 bg-danger/[0.04]' : item.state === 'done' ? 'border-success/30 bg-success/[0.04]' : 'border-white/[0.08] bg-ink-950/40')}>
              <div className="flex flex-col gap-4 md:flex-row">
                <div className="w-full shrink-0 md:w-56">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-ink-800">
                    {item.preview && (item.type === 'IMAGE'
                      // eslint-disable-next-line @next/next/no-img-element -- local blob preview, not optimisable
                      ? <img src={item.preview} alt="Preview of selected file" className="h-full w-full object-cover" />
                      : <video src={item.preview} controls muted className="h-full w-full object-cover" />)}
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink-950/80 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider text-gold-200">
                      {item.type === 'IMAGE' ? <ImageIcon className="size-3" /> : <Film className="size-3" />}{item.type}
                    </span>
                  </div>
                  <p className="mt-2 truncate text-xs text-mist" title={item.file.name}>{item.file.name}</p>
                  <p className={clsx('text-xs', item.error ? 'font-semibold text-danger' : 'text-haze')}>{formatBytes(item.file.size)}</p>

                  {item.type === 'VIDEO' && !item.error && item.state !== 'done' && (
                    <label className="mt-3 flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 p-2 text-xs text-mist hover:border-gold-400/40">
                      {item.thumbPreview
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={item.thumbPreview} alt="" className="size-9 rounded object-cover" />
                        : <ImagePlus className="size-4 text-gold-300" />}
                      {item.thumbnail ? 'Change thumbnail' : 'Add video thumbnail (optional)'}
                      <input type="file" accept={IMAGE_ACCEPT} className="sr-only" onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const err = checkFile(f, 'IMAGE');
                        if (err) return toast('error', `Thumbnail: ${err}`);
                        update(item.key, { thumbnail: f, thumbPreview: objectUrl(f) });
                      }} />
                    </label>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  {item.error ? (
                    <div role="alert" className="flex h-full items-start gap-3 rounded-xl p-2">
                      <AlertCircle className="mt-0.5 size-5 shrink-0 text-danger" />
                      <div>
                        <p className="font-semibold text-danger">This file can’t be uploaded</p>
                        <p className="mt-1 text-sm text-ivory/80">{item.error}</p>
                      </div>
                    </div>
                  ) : item.state === 'done' ? (
                    <div className="flex h-full items-center gap-3 p-2 text-success"><CheckCircle2 className="size-5" /> Uploaded {item.meta.status === 'PUBLISHED' ? 'and published' : 'as draft'}.</div>
                  ) : (
                    <fieldset disabled={item.state === 'uploading'}>
                      <legend className="sr-only">Details for {item.file.name}</legend>
                      <GalleryMetaFields idPrefix={item.key} meta={item.meta} type={item.type} categories={categories} errors={item.metaErrors}
                        onChange={(meta) => update(item.key, { meta, metaErrors: {} })} />
                    </fieldset>
                  )}
                  {item.serverError && <p role="alert" className="mt-3 rounded-lg bg-danger/10 p-3 text-sm text-danger">Server rejected this file: {item.serverError}</p>}
                  {item.progress !== null && item.state === 'uploading' && (
                    <div className="mt-4" role="progressbar" aria-valuenow={item.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gradient-to-r from-gold-400 to-gold-200 transition-all" style={{ width: `${item.progress}%` }} /></div>
                      <p className="mt-1 text-xs text-haze">Uploading… {item.progress}%</p>
                    </div>
                  )}
                </div>

                {item.state !== 'uploading' && item.state !== 'done' && (
                  <button type="button" onClick={() => remove(item.key)} aria-label={`Remove ${item.file.name}`} className="self-start rounded-full p-2 text-haze hover:bg-danger/10 hover:text-danger">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] pt-5">
        <p className="text-xs text-haze">{queue.length ? `${pending} ready to upload` : 'No files selected'}</p>
        <div className="flex gap-2">
          <Button variant="subtle" onClick={onClose} disabled={busy}>{queue.some((q) => q.state === 'done') ? 'Done' : 'Cancel'}</Button>
          <Button onClick={uploadAll} disabled={busy || pending === 0}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />} Upload {pending > 0 ? pending : ''} {pending === 1 ? 'file' : 'files'}
          </Button>
        </div>
      </div>
    </div>
  );
}
