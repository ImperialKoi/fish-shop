'use client';
import { useState } from 'react';
type W = Record<'name' | 'email' | 'orderNo' | 'message' | 'send' | 'sent' | 'sendFail' | 'sendPreview', string>;
export function ContactForm({ w, on, lang }: { w: W; on: boolean; lang: string }) {
  const [state, set] = useState<'' | 'busy' | 'sent' | 'bad'>('');
  const send = async (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); if (!on) return; const f = e.currentTarget; set('busy'); try { const r = await fetch('/live/contact', { method: 'POST', body: new FormData(f) }); if (!r.ok) throw 0; set('sent'); f.reset(); } catch { set('bad'); } };
  return (
    <form className="form" method="post" action="/live/contact" onSubmit={send}>
      {!on && <p className="warn">{w.sendPreview}</p>}<input type="hidden" name="lang" value={lang} />
      <label className="field"><span>{w.name}</span><input name="name" required maxLength={100} autoComplete="name" /></label><label className="field"><span>{w.email}</span><input name="email" type="email" required maxLength={160} autoComplete="email" /></label><label className="field"><span>{w.orderNo}</span><input name="order_id" maxLength={60} /></label><label className="field"><span>{w.message}</span><textarea name="message" rows={7} required maxLength={3000} /></label>
      <label className="trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <button className="btn" disabled={!on || state === 'busy'}>{w.send}</button><p id="sent" className="after">{w.sent}</p><p id="not-sent" className="after">{w.sendFail}</p><p role="status">{state === 'sent' ? w.sent : state === 'bad' ? w.sendFail : ''}</p>
    </form>
  );
}
