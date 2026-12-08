'use client';

import { useCallback, useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { ChevronLeft, ChevronRight, Inbox, Mail, MailOpen, Phone, Reply, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, PageHeader, Skeleton } from '@/components/admin/ui';
import { useToast } from '@/components/admin/Toaster';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiDelete, apiGet, apiPatch } from '@/lib/api-client';
import { formatDateTime, timeAgo } from '@/lib/format';
import type { ContactMessage, Paged } from '@/lib/types';

type Filter = 'all' | 'unread' | 'read';

export default function MessagesAdminPage() {
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<Paged<ContactMessage> | null>(null);
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState<ContactMessage | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (q) params.set('q', q);
    if (filter !== 'all') params.set('isRead', String(filter === 'read'));
    try {
      setRes(await apiGet<Paged<ContactMessage>>(`/admin/contact?${params}`));
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }, [page, q, filter, toast]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);
  // Back to page 1 whenever a filter changes (adjusting state during render, not in an effect).
  const filterKey = `${q}|${filter}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  async function setRead(m: ContactMessage, isRead: boolean) {
    try {
      await apiPatch(`/admin/contact/${m.id}`, { isRead });
      setRes((r) => r && {
        ...r,
        data: r.data.map((x) => (x.id === m.id ? { ...x, isRead } : x)),
        meta: { ...r.meta, unread: Math.max(0, (r.meta.unread ?? 0) + (isRead ? -1 : 1)) },
      });
      setSelected((s) => (s?.id === m.id ? { ...s, isRead } : s));
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }

  function openMessage(m: ContactMessage) {
    setSelected(m);
    if (!m.isRead) void setRead(m, true);
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await apiDelete(`/admin/contact/${deleting.id}`);
      toast('success', 'Message deleted.');
      if (selected?.id === deleting.id) setSelected(null);
      setDeleting(null);
      void load();
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const unread = res?.meta.unread ?? 0;

  return (
    <div className="space-y-8">
      <PageHeader title="Contact Messages" description={`Enquiries sent from the website contact form${unread ? ` · ${unread} unread` : ''}.`} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1" role="tablist" aria-label="Filter messages">
          {(['all', 'unread', 'read'] as Filter[]).map((f) => (
            <button key={f} type="button" role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
              className={clsx('rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition', filter === f ? 'bg-gold-300 text-on-gold' : 'text-mist hover:text-ivory')}>
              {f}{f === 'unread' && unread > 0 ? ` (${unread})` : ''}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-haze" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, subject…" aria-label="Search messages" className="field pl-10" />
        </div>
      </div>

      {res === null ? (
        <div className="space-y-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : res.data.length === 0 ? (
        <EmptyState icon={Inbox} title={q || filter !== 'all' ? 'No matching messages' : 'Inbox is empty'}>
          {q || filter !== 'all' ? 'Try a different search or filter.' : 'Messages from the contact form will appear here.'}
        </EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,26rem)_1fr]">
          <div>
            <ul className="card-lux divide-y divide-white/[0.06] overflow-hidden">
              {res.data.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => openMessage(m)} aria-current={selected?.id === m.id}
                    className={clsx('flex w-full gap-3 px-4 py-3.5 text-left transition', selected?.id === m.id ? 'bg-gold-300/10' : 'hover:bg-white/[0.03]')}>
                    <span className={clsx('mt-1.5 size-2 shrink-0 rounded-full', m.isRead ? 'bg-transparent' : 'bg-gold-300')} aria-label={m.isRead ? undefined : 'Unread'} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={clsx('truncate text-sm', m.isRead ? 'text-ivory/80' : 'font-semibold text-ivory')}>{m.name}</span>
                        <span className="shrink-0 text-[0.65rem] text-haze">{timeAgo(m.createdAt)}</span>
                      </span>
                      <span className="block truncate text-xs text-gold-100/80">{m.subject}</span>
                      <span className="block truncate text-xs text-haze">{m.message}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {res.meta.totalPages > 1 && (
              <div className="mt-3 flex items-center justify-between text-xs text-haze">
                <span>Page {res.meta.page} of {res.meta.totalPages} · {res.meta.total} messages</span>
                <div className="flex gap-1">
                  <Button size="sm" variant="subtle" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft className="size-4" /></Button>
                  <Button size="sm" variant="subtle" disabled={page >= res.meta.totalPages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight className="size-4" /></Button>
                </div>
              </div>
            )}
          </div>

          <div className="card-lux min-h-[22rem] p-6 lg:sticky lg:top-6 lg:self-start">
            {selected ? (
              <article aria-label={`Message from ${selected.name}`}>
                <div className="flex flex-col gap-4 border-b border-white/[0.06] pb-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-3xl leading-tight">{selected.subject}</h2>
                    <p className="mt-2 text-sm text-ivory">{selected.name}</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist">
                      <a href={`mailto:${selected.email}`} className="inline-flex items-center gap-1 hover:text-gold-200"><Mail className="size-3.5" />{selected.email}</a>
                      {selected.phone && <a href={`tel:${selected.phone}`} className="inline-flex items-center gap-1 hover:text-gold-200"><Phone className="size-3.5" />{selected.phone}</a>}
                    </div>
                    <p className="mt-1 text-xs text-haze">{formatDateTime(selected.createdAt)}</p>
                  </div>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => setRead(selected, !selected.isRead)} aria-label={selected.isRead ? 'Mark as unread' : 'Mark as read'} title={selected.isRead ? 'Mark as unread' : 'Mark as read'}
                      className="grid size-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-ivory">{selected.isRead ? <Mail className="size-4" /> : <MailOpen className="size-4" />}</button>
                    <button type="button" onClick={() => setDeleting(selected)} aria-label="Delete message" className="grid size-9 place-items-center rounded-full text-mist hover:bg-danger/10 hover:text-danger"><Trash2 className="size-4" /></button>
                  </div>
                </div>
                {/* Rendered as plain text: React escapes it, so submitted HTML can never execute. */}
                <p className="mt-5 whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed text-ivory/85">{selected.message}</p>
                <a href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                  className="mt-8 inline-flex h-11 items-center gap-2 rounded-full border border-gold-300/50 px-6 text-sm font-semibold text-gold-100 hover:bg-gold-300/10">
                  <Reply className="size-4" />Reply by email
                </a>
              </article>
            ) : (
              <div className="flex h-full min-h-[18rem] flex-col items-center justify-center text-center text-sm text-haze">
                <MailOpen className="mb-3 size-8 text-gold-300/60" strokeWidth={1.3} />Select a message to read it.
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog open={deleting !== null} title="Delete message?" busy={busy} onCancel={() => setDeleting(null)} onConfirm={confirmDelete}
        message={<>The message from <strong className="text-ivory">{deleting?.name}</strong> will be permanently deleted.</>} />
    </div>
  );
}
