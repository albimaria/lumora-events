'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { Button } from '../ui/Button';

type Fields = { name: string; email: string; phone: string; subject: string; message: string; website: string };
type Errors = Partial<Record<keyof Fields, string>>;

export function validateContact(f: Fields): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Enter a valid email address.';
  if (f.phone.trim() && !/^[+()\d\s-]{7,20}$/.test(f.phone.trim())) e.phone = 'Enter a valid phone number.';
  if (f.subject.trim().length < 3) e.subject = 'Please add a subject.';
  if (f.message.trim().length < 10) e.message = 'Message should be at least 10 characters.';
  return e;
}

export function ContactForm({ defaultSubject = '' }: { defaultSubject?: string }) {
  const [fields, setFields] = useState<Fields>({ name: '', email: '', phone: '', subject: defaultSubject, message: '', website: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [serverError, setServerError] = useState('');

  const set = (k: keyof Fields) => (e: { target: { value: string } }) => {
    setFields((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validateContact(fields);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setStatus('sending');
    setServerError('');
    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'lumora' },
        body: JSON.stringify({ ...fields, phone: fields.phone || undefined }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(body.message) ? body.message.join(' ') : body.message;
        throw new Error(res.status === 429 ? 'Too many messages sent. Please try again in a few minutes.' : msg || 'Something went wrong.');
      }
      setStatus('sent');
    } catch (err) {
      setServerError((err as Error).message);
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <div role="status" className="card-lux flex flex-col items-center px-8 py-16 text-center">
        <CheckCircle2 className="size-14 text-success" strokeWidth={1.4} />
        <h2 className="mt-6 text-3xl">Thank you, {fields.name.split(' ')[0]}.</h2>
        <p className="mt-3 max-w-sm text-mist">Your message has reached our planners. We usually reply within one working day.</p>
        <Button variant="outline" className="mt-8" onClick={() => { setFields({ name: '', email: '', phone: '', subject: '', message: '', website: '' }); setStatus('idle'); }}>
          Send another message
        </Button>
      </div>
    );
  }

  const field = (k: keyof Fields, label: string, props: Record<string, unknown> = {}, required = true) => (
    <div>
      <label htmlFor={`c-${k}`} className="field-label">{label}{!required && <span className="ml-1 normal-case tracking-normal text-haze">(optional)</span>}</label>
      <input id={`c-${k}`} name={k} value={fields[k]} onChange={set(k)} className="field" aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? `c-${k}-err` : undefined} {...props} />
      {errors[k] && <p id={`c-${k}-err`} className="field-error">{errors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="card-lux space-y-5 p-6 sm:p-10" aria-label="Contact form">
      <div className="grid gap-5 sm:grid-cols-2">
        {field('name', 'Name', { autoComplete: 'name', maxLength: 100 })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email', maxLength: 160 })}
        {field('phone', 'Phone', { type: 'tel', autoComplete: 'tel', maxLength: 20 }, false)}
        {field('subject', 'Subject', { maxLength: 160, placeholder: 'e.g. Wedding in February' })}
      </div>
      <div>
        <label htmlFor="c-message" className="field-label">Message</label>
        <textarea id="c-message" name="message" rows={6} value={fields.message} onChange={set('message')} maxLength={5000} className="field resize-y"
          placeholder="Tell us about the date, location, guest count and the feeling you want."
          aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? 'c-message-err' : undefined} />
        {errors.message && <p id="c-message-err" className="field-error">{errors.message}</p>}
      </div>
      {/* Honeypot for bots — hidden from people and screen readers */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" tabIndex={-1} autoComplete="off" value={fields.website} onChange={set('website')} />
      </div>
      {status === 'error' && <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{serverError}</p>}
      <div className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-xs text-haze">We only use your details to reply to this enquiry.</p>
        <Button type="submit" size="lg" disabled={status === 'sending'}>
          {status === 'sending' ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          {status === 'sending' ? 'Sending…' : 'Send message'}
        </Button>
      </div>
    </form>
  );
}
