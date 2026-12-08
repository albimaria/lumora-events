'use client';

import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import ImageExt from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { useRef, useState } from 'react';
import {
  Bold, Clapperboard, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Loader2, Minus, Quote, Redo2, Strikethrough, Undo2,
} from 'lucide-react';
import { clsx } from 'clsx';
import { uploadWithProgress } from '@/lib/api-client';
import { IMAGE_ACCEPT, VIDEO_ACCEPT, checkFile } from '@/lib/upload-rules';
import type { MediaAsset } from '@/lib/types';

/** Minimal block node so editors can embed uploaded MP4/WebM videos in a post. */
const Video = Node.create({
  name: 'video',
  group: 'block',
  atom: true,
  addAttributes() {
    return { src: { default: null }, poster: { default: null } };
  },
  parseHTML() {
    return [{ tag: 'video[src]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['video', mergeAttributes(HTMLAttributes, { controls: 'true', preload: 'metadata' })];
  },
});

function ToolButton({ onClick, active, label, children, disabled }: { onClick: () => void; active?: boolean; label: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} aria-pressed={active} disabled={disabled}
      className={clsx('grid size-8 place-items-center rounded-lg transition disabled:opacity-40', active ? 'bg-gold-300/20 text-gold-200' : 'text-mist hover:bg-white/5 hover:text-ivory')}>
      {children}
    </button>
  );
}

function Toolbar({ editor, onError }: { editor: Editor; onError: (msg: string) => void }) {
  const imgInput = useRef<HTMLInputElement>(null);
  const vidInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string | null>(null);

  async function upload(file: File | undefined, kind: 'IMAGE' | 'VIDEO') {
    if (!file) return;
    const err = checkFile(file, kind);
    if (err) return onError(err);
    const fd = new FormData();
    fd.append('file', file);
    setUploading(kind === 'IMAGE' ? 'image' : 'video');
    try {
      const asset = await uploadWithProgress<MediaAsset>(`/admin/uploads/${kind === 'IMAGE' ? 'image' : 'video'}`, fd, () => {});
      if (kind === 'IMAGE') {
        const alt = window.prompt('Alt text for this image (describe what it shows):', '') ?? '';
        editor.chain().focus().setImage({ src: asset.url, alt }).run();
      } else {
        editor.chain().focus().insertContent({ type: 'video', attrs: { src: asset.url } }).run();
      }
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setUploading(null);
    }
  }

  function setLink() {
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link URL (leave empty to remove)', prev ?? 'https://');
    if (url === null) return;
    if (!url.trim()) return editor.chain().focus().unsetLink().run();
    if (!/^(https?:\/\/|mailto:|\/)/.test(url)) return onError('Links must start with https://, mailto: or /');
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }

  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-white/[0.07] bg-ink-900/95 p-2 backdrop-blur" role="toolbar" aria-label="Formatting">
      <ToolButton label="Heading 2" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 className="size-4" /></ToolButton>
      <ToolButton label="Heading 3" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 className="size-4" /></ToolButton>
      <span className="mx-1 h-5 w-px bg-white/10" />
      <ToolButton label="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="size-4" /></ToolButton>
      <ToolButton label="Italic" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="size-4" /></ToolButton>
      <ToolButton label="Strikethrough" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough className="size-4" /></ToolButton>
      <ToolButton label="Link" active={editor.isActive('link')} onClick={setLink}><Link2 className="size-4" /></ToolButton>
      <span className="mx-1 h-5 w-px bg-white/10" />
      <ToolButton label="Bullet list" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="size-4" /></ToolButton>
      <ToolButton label="Numbered list" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="size-4" /></ToolButton>
      <ToolButton label="Quote" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="size-4" /></ToolButton>
      <ToolButton label="Divider" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus className="size-4" /></ToolButton>
      <span className="mx-1 h-5 w-px bg-white/10" />
      <ToolButton label="Insert image (max 3 MB)" disabled={Boolean(uploading)} onClick={() => imgInput.current?.click()}>
        {uploading === 'image' ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
      </ToolButton>
      <ToolButton label="Insert video (max 16 MB)" disabled={Boolean(uploading)} onClick={() => vidInput.current?.click()}>
        {uploading === 'video' ? <Loader2 className="size-4 animate-spin" /> : <Clapperboard className="size-4" />}
      </ToolButton>
      <span className="ml-auto flex">
        <ToolButton label="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 className="size-4" /></ToolButton>
        <ToolButton label="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 className="size-4" /></ToolButton>
      </span>
      <input ref={imgInput} type="file" accept={IMAGE_ACCEPT} className="sr-only" aria-label="Upload image into post" onChange={(e) => { void upload(e.target.files?.[0], 'IMAGE'); e.target.value = ''; }} />
      <input ref={vidInput} type="file" accept={VIDEO_ACCEPT} className="sr-only" aria-label="Upload video into post" onChange={(e) => { void upload(e.target.files?.[0], 'VIDEO'); e.target.value = ''; }} />
    </div>
  );
}

export function RichTextEditor({ value, onChange, onError, invalid }: { value: string; onChange: (html: string) => void; onError: (msg: string) => void; invalid?: boolean }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: false }),
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer' } }),
      ImageExt.configure({ HTMLAttributes: { loading: 'lazy' } }),
      Video,
      Placeholder.configure({ placeholder: 'Write your article… Use Heading 2 for main sections (the title is already the page’s H1).' }),
    ],
    content: value,
    editorProps: {
      attributes: { class: 'prose-lux min-h-[22rem] px-5 py-5 outline-none sm:px-8', 'aria-label': 'Blog content', role: 'textbox', 'aria-multiline': 'true' },
    },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  });

  return (
    <div className={clsx('overflow-hidden rounded-xl border bg-ink-950/60 transition focus-within:border-gold-400/60', invalid ? 'border-danger/60' : 'border-white/10')}>
      {editor ? <Toolbar editor={editor} onError={onError} /> : <div className="h-12 border-b border-white/[0.07]" />}
      <EditorContent editor={editor} />
    </div>
  );
}
