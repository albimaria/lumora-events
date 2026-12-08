'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { ImagePlus, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { uploadWithProgress } from '@/lib/api-client';
import { IMAGE_ACCEPT, checkFile } from '@/lib/upload-rules';
import type { MediaAsset } from '@/lib/types';

/**
 * Upload a single image (validated client-side, then server-side) and hand back
 * the stored media asset. Used for blog featured/OG images, events and services.
 */
export function ImagePicker({ value, onChange, label, seoName, id }: {
  value: { id?: string | null; url: string | null } | null;
  onChange: (asset: MediaAsset | null) => void;
  label: string;
  seoName?: string;
  id: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    const err = checkFile(file, 'IMAGE');
    if (err) return setError(err);
    setError(null);
    const fd = new FormData();
    fd.append('file', file);
    if (seoName) fd.append('name', seoName);
    try {
      setProgress(0);
      const asset = await uploadWithProgress<MediaAsset>('/admin/uploads/image', fd, setProgress);
      onChange(asset);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProgress(null);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div>
      <span className="field-label" id={`${id}-label`}>{label}</span>
      <div
        className="relative overflow-hidden rounded-xl border border-dashed border-white/15 bg-ink-950/50 transition hover:border-gold-400/50"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); void pick(e.dataTransfer.files[0]); }}
      >
        {value?.url ? (
          <div className="group relative aspect-[16/9]">
            <Image src={value.url} alt="" fill sizes="400px" className="object-cover" />
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-ink-950/70 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
              <button type="button" onClick={() => input.current?.click()} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"><RefreshCw className="size-3.5" />Replace</button>
              <button type="button" onClick={() => onChange(null)} className="inline-flex items-center gap-1.5 rounded-full bg-danger/20 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/30"><Trash2 className="size-3.5" />Remove</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => input.current?.click()} aria-labelledby={`${id}-label`}
            className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 text-sm text-mist">
            <ImagePlus className="size-7 text-gold-300" strokeWidth={1.4} />
            <span>Click or drop an image</span>
            <span className="text-xs text-haze">JPG, PNG or WebP · max 3 MB</span>
          </button>
        )}
        {progress !== null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink-950/85">
            <Loader2 className="size-6 animate-spin text-gold-300" />
            <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gold-300 transition-all" style={{ width: `${progress}%` }} /></div>
          </div>
        )}
        <input ref={input} id={id} type="file" accept={IMAGE_ACCEPT} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {error && <p role="alert" className="field-error">{error}</p>}
    </div>
  );
}
