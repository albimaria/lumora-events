'use client';

import { Check, Link2, MessageCircle } from 'lucide-react';
import { Facebook, Linkedin, XLogo as Twitter } from '../ui/SocialIcons';
import { useState } from 'react';

export function ShareLinks({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: 'Share on WhatsApp', href: `https://wa.me/?text=${t}%20${u}`, Icon: MessageCircle },
    { label: 'Share on X', href: `https://twitter.com/intent/tweet?url=${u}&text=${t}`, Icon: Twitter },
    { label: 'Share on LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, Icon: Linkedin },
    { label: 'Share on Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, Icon: Facebook },
  ];
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-2 text-xs font-semibold uppercase tracking-[0.2em] text-haze">Share</span>
      {links.map(({ label, href, Icon }) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
          className="grid size-10 place-items-center rounded-full border border-white/10 text-mist transition hover:border-gold-300/50 hover:text-gold-200">
          <Icon className="size-4" />
        </a>
      ))}
      <button type="button" onClick={copy} aria-label="Copy link" className="grid size-10 place-items-center rounded-full border border-white/10 text-mist transition hover:border-gold-300/50 hover:text-gold-200">
        {copied ? <Check className="size-4 text-success" /> : <Link2 className="size-4" />}
      </button>
      <span aria-live="polite" className="sr-only">{copied ? 'Link copied' : ''}</span>
    </div>
  );
}
