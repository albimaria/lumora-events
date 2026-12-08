'use client';

import { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, Lock, Save, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, PageHeader, Skeleton } from '@/components/admin/ui';
import { useAdmin } from '@/components/admin/AdminShell';
import { useToast } from '@/components/admin/Toaster';
import { apiGet, apiPatch, apiPost } from '@/lib/api-client';
import { passwordProblems } from '@/lib/validation';
import type { SiteSettings } from '@/lib/types';

interface SettingsForm {
  siteName: string; tagline: string; contactEmail: string; contactPhone: string; address: string; officeHours: string;
  instagram: string; facebook: string; linkedin: string; youtube: string;
}

const SOCIAL = ['instagram', 'facebook', 'linkedin', 'youtube'] as const;

const toForm = (s: SiteSettings): SettingsForm => ({
  siteName: s.siteName ?? '', tagline: s.tagline ?? '', contactEmail: s.contactEmail ?? '', contactPhone: s.contactPhone ?? '',
  address: s.address ?? '', officeHours: s.officeHours ?? '',
  instagram: s.social?.instagram ?? '', facebook: s.social?.facebook ?? '', linkedin: s.social?.linkedin ?? '', youtube: s.social?.youtube ?? '',
});

function validateSettings(f: SettingsForm) {
  const e: Partial<Record<keyof SettingsForm, string>> = {};
  if (!f.siteName.trim()) e.siteName = 'Site name is required.';
  if (f.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.contactEmail)) e.contactEmail = 'Enter a valid email address.';
  for (const k of SOCIAL) if (f[k] && !/^https?:\/\/\S+\.\S+/.test(f[k])) e[k] = 'Must be a full URL starting with https://';
  return e;
}

function SiteSettingsCard({ canEdit }: { canEdit: boolean }) {
  const toast = useToast();
  const [initial, setInitial] = useState<SettingsForm | null>(null);
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof SettingsForm, string>>>({});
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    apiGet<SiteSettings>('/settings').then((s) => { setInitial(toForm(s)); setForm(toForm(s)); }).catch((e: Error) => setLoadError(e.message));
  }, [attempt]);

  if (loadError) {
    return (
      <div role="alert" className="card-lux flex flex-col items-center gap-4 p-10 text-center">
        <p className="text-sm text-danger">Couldn’t load site settings: {loadError}</p>
        <Button variant="outline" size="sm" onClick={() => { setLoadError(null); setAttempt((a) => a + 1); }}>Try again</Button>
      </div>
    );
  }
  if (!form) return <Skeleton className="h-[34rem]" />;
  const set = (k: keyof SettingsForm) => (v: string) => setForm((f) => f && { ...f, [k]: v });
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  async function save() {
    if (!form) return;
    const e = validateSettings(form);
    setErrors(e);
    if (Object.keys(e).length) return toast('error', 'Please fix the highlighted fields.');
    setSaving(true);
    try {
      const { instagram, facebook, linkedin, youtube, ...rest } = form;
      const saved = await apiPatch<SiteSettings>('/admin/settings', { ...rest, social: { instagram, facebook, linkedin, youtube } });
      setInitial(toForm(saved));
      setForm(toForm(saved));
      toast('success', 'Site settings saved — the footer and contact page now show the new details.');
    } catch (err) {
      toast('error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void save(); }} noValidate className="card-lux p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl">Business details</h2>
          <p className="mt-1 text-sm text-mist">Used in the header, footer, contact page and Organization schema.</p>
        </div>
        {!canEdit && <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1 text-xs text-mist"><Lock className="size-3.5" />Super admin only</span>}
      </div>
      <fieldset disabled={!canEdit || saving} className="mt-6 grid gap-4 sm:grid-cols-2 disabled:opacity-70">
        <Field id="st-name" label="Site name" value={form.siteName} onChange={set('siteName')} max={80} required error={errors.siteName} />
        <Field id="st-tagline" label="Tagline" value={form.tagline} onChange={set('tagline')} max={160} />
        <Field id="st-email" label="Contact email" type="email" value={form.contactEmail} onChange={set('contactEmail')} max={120} error={errors.contactEmail} />
        <Field id="st-phone" label="Contact phone" value={form.contactPhone} onChange={set('contactPhone')} max={30} />
        <div className="sm:col-span-2"><Field id="st-address" label="Address" value={form.address} onChange={set('address')} max={250} textarea rows={2} /></div>
        <div className="sm:col-span-2"><Field id="st-hours" label="Office hours" value={form.officeHours} onChange={set('officeHours')} max={120} placeholder="Mon–Sat, 10:00–19:00" /></div>
        <p className="eyebrow mt-2 text-[0.6rem] sm:col-span-2">Social profiles</p>
        {SOCIAL.map((k) => (
          <Field key={k} id={`st-${k}`} label={k[0].toUpperCase() + k.slice(1)} value={form[k]} onChange={set(k)} placeholder={`https://${k}.com/…`} error={errors[k]} />
        ))}
      </fieldset>
      {canEdit && (
        <div className="mt-6 flex items-center justify-end gap-3 border-t border-white/[0.06] pt-5">
          {dirty && <span className="text-xs text-warning">Unsaved changes</span>}
          <Button type="submit" disabled={saving || !dirty}>{saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}Save settings</Button>
        </div>
      )}
    </form>
  );
}

function PasswordCard() {
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const problems = passwordProblems(next);

  async function submit() {
    setError(null);
    if (!current) return setError('Enter your current password.');
    if (problems.length) return setError(`New password needs ${problems.join(', ')}.`);
    if (next !== confirm) return setError('The new passwords don’t match.');
    setSaving(true);
    try {
      await apiPost('/auth/change-password', { currentPassword: current, newPassword: next });
      setCurrent(''); setNext(''); setConfirm('');
      toast('success', 'Password changed.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const type = show ? 'text' : 'password';
  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(); }} noValidate className="card-lux p-6">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-3xl"><KeyRound className="size-5 text-gold-300" />Change password</h2>
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide passwords' : 'Show passwords'} className="grid size-9 place-items-center rounded-full text-mist hover:bg-white/5">
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      <fieldset disabled={saving} className="mt-5 grid gap-4">
        <Field id="pw-current" label="Current password" type={type} value={current} onChange={setCurrent} max={128} />
        <div>
          <Field id="pw-new" label="New password" type={type} value={next} onChange={setNext} max={128} />
          {next && (
            <div className="mt-2">
              <div className="flex gap-1" aria-hidden>
                {Array.from({ length: 5 }, (_, i) => (
                  <span key={i} className={`h-1 flex-1 rounded-full ${i < 5 - problems.length ? (problems.length === 0 ? 'bg-success' : problems.length <= 2 ? 'bg-warning' : 'bg-danger') : 'bg-white/10'}`} />
                ))}
              </div>
              <p className="mt-1.5 text-xs text-haze">{problems.length ? `Still needs: ${problems.join(', ')}` : 'Strong password ✓'}</p>
            </div>
          )}
        </div>
        <Field id="pw-confirm" label="Confirm new password" type={type} value={confirm} onChange={setConfirm} max={128}
          error={confirm && confirm !== next ? 'Passwords don’t match.' : undefined} />
      </fieldset>
      {error && <p role="alert" className="mt-4 rounded-lg bg-danger/10 p-3 text-sm text-danger">{error}</p>}
      <Button type="submit" className="mt-5 w-full" disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />}Update password</Button>
    </form>
  );
}

export default function SettingsAdminPage() {
  const admin = useAdmin();
  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description="Business details shown across the website, and your account security." />
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        {admin ? <SiteSettingsCard canEdit={admin.role === 'SUPER_ADMIN'} /> : <Skeleton className="h-[34rem]" />}
        <div className="space-y-6">
          <div className="card-lux p-6">
            <h2 className="flex items-center gap-2 text-3xl"><ShieldCheck className="size-5 text-gold-300" />Your account</h2>
            {admin ? (
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-haze">Name</dt><dd className="text-ivory">{admin.name}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-haze">Email</dt><dd className="truncate text-ivory">{admin.email}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-haze">Role</dt><dd className="text-gold-200">{admin.role === 'SUPER_ADMIN' ? 'Super admin' : 'Editor'}</dd></div>
              </dl>
            ) : <Skeleton className="mt-4 h-24" />}
            <p className="mt-4 text-xs text-haze">Sessions use a secure, HTTP-only cookie and expire after 8 hours.</p>
          </div>
          <PasswordCard />
        </div>
      </div>
    </div>
  );
}
