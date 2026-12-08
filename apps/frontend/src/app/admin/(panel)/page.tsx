'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, BookOpenText, CalendarHeart, Clapperboard, FilePen, Image as ImageIcon, LogIn, Mail, Pencil, Plus, Send, Trash2, Upload } from 'lucide-react';
import { PageHeader, Skeleton } from '@/components/admin/ui';
import { useAdmin } from '@/components/admin/AdminShell';
import { ButtonLink } from '@/components/ui/Button';
import { apiGet } from '@/lib/api-client';
import { timeAgo } from '@/lib/format';

interface Overview {
  stats: { images: number; videos: number; publishedGallery: number; publishedBlogs: number; draftBlogs: number; scheduledBlogs: number; events: number; services: number; messages: number; unread: number };
  activity: { id: string; action: string; entityType: string; summary: string; by: string; createdAt: string }[];
}

const ACTION_ICON: Record<string, typeof Plus> = { CREATE: Plus, UPDATE: Pencil, DELETE: Trash2, PUBLISH: Send, UNPUBLISH: FilePen, LOGIN: LogIn };

export default function OverviewPage() {
  const admin = useAdmin();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet<Overview>('/admin/overview').then(setData).catch((e) => setError(e.message));
  }, []);

  const s = data?.stats;
  const cards = s
    ? [
        { label: 'Gallery images', value: s.images, Icon: ImageIcon, href: '/admin/gallery', note: `${s.publishedGallery} published items` },
        { label: 'Gallery videos', value: s.videos, Icon: Clapperboard, href: '/admin/gallery', note: 'MP4 / WebM' },
        { label: 'Published blogs', value: s.publishedBlogs, Icon: BookOpenText, href: '/admin/blog', note: s.scheduledBlogs ? `${s.scheduledBlogs} scheduled` : 'Live on the site' },
        { label: 'Draft blogs', value: s.draftBlogs, Icon: FilePen, href: '/admin/blog', note: 'Not visible publicly' },
        { label: 'Events', value: s.events, Icon: CalendarHeart, href: '/admin/events', note: `${s.services} services listed` },
        { label: 'Contact messages', value: s.messages, Icon: Mail, href: '/admin/messages', note: `${s.unread} unread` },
      ]
    : [];

  return (
    <div>
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}${admin ? `, ${admin.name.split(' ')[0]}` : ''}`}
        description="Here’s what’s happening across your website."
        actions={
          <>
            <ButtonLink href="/admin/gallery?upload=1" variant="subtle" size="sm"><Upload className="size-3.5" /> Upload media</ButtonLink>
            <ButtonLink href="/admin/blog/new" size="sm"><Plus className="size-3.5" /> New blog post</ButtonLink>
          </>
        }
      />

      {error && <p role="alert" className="mt-6 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{error}</p>}

      <section aria-label="Statistics" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {!data && !error && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36" />)}
        {cards.map(({ label, value, Icon, href, note }, i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link href={href} className="card-lux group relative block overflow-hidden p-6 transition hover:border-gold-400/30">
              <div aria-hidden className="absolute -right-8 -top-8 size-28 rounded-full bg-gold-400/[0.07] blur-xl transition group-hover:bg-gold-400/15" />
              <div className="flex items-start justify-between">
                <span className="grid size-11 place-items-center rounded-xl border border-gold-400/25 bg-gold-400/10"><Icon className="size-5 text-gold-300" /></span>
                <ArrowUpRight className="size-4 text-haze transition group-hover:text-gold-300" />
              </div>
              <p className="mt-5 font-display text-5xl tabular-nums text-ivory">{value}</p>
              <p className="mt-1 text-sm font-semibold text-ivory/85">{label}</p>
              <p className="text-xs text-haze">{note}</p>
            </Link>
          </motion.div>
        ))}
      </section>

      <section aria-labelledby="activity-title" className="card-lux mt-8 p-6">
        <h2 id="activity-title" className="text-2xl">Recent activity</h2>
        {!data ? (
          <div className="mt-6 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : data.activity.length === 0 ? (
          <p className="mt-4 text-sm text-mist">No activity yet.</p>
        ) : (
          <ol className="mt-6 divide-y divide-white/[0.05]">
            {data.activity.map((a) => {
              const Icon = ACTION_ICON[a.action] ?? Pencil;
              return (
                <li key={a.id} className="flex items-center gap-4 py-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/[0.04]"><Icon className="size-4 text-gold-300" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-ivory/90">{a.summary}</p>
                    <p className="text-xs text-haze">{a.by} · {a.entityType}</p>
                  </div>
                  <time dateTime={a.createdAt} className="shrink-0 text-xs text-haze">{timeAgo(a.createdAt)}</time>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
