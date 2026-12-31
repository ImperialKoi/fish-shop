'use client';
import Image from 'next/image';
import { Named } from '@/components/Named';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { remove, setQty, useCart, write, type Line } from '@/lib/cart';
import type { Quote } from '@/lib/live';
import { href, type Lang } from '@/lib/words';
import { photo } from './Rows';
import { useShop } from './Shop';

type W = Record<'emptyCart' | 'goShop' | 'remove' | 'subtotal' | 'shipping' | 'total' | 'free' | 'loading' | 'cartError' | 'retry' | 'updated' | 'preview' | 'payNote' | 'payError' | 'payLoad' | 'qty' | 'less' | 'more' | 'duties', string>;
type PayPal = { Buttons(o: object): { render(e: HTMLElement): Promise<void>; close?(): void } };
/** The shop prices the cart. This page only shows its answer, so what you see is what you pay. */
export function CartPage({ lang, w, names, paypal }: { lang: Lang; w: W; names: Record<string, string>; paypal: string | null }) {
  const cart = useCart(), { currency } = useShop(), [q, setQ] = useState<Quote | null>(null), [state, setState] = useState<'wait' | 'ok' | 'bad'>('wait'), [ready, setReady] = useState(false), turn = useRef(0), key = JSON.stringify(cart);
  useEffect(() => setReady(true), []);
  const ask = useCallback(async (items: Line[]) => {
    const me = ++turn.current; if (!items.length) { setQ(null); setState('ok'); return; } setState('wait');
    try { const r = await fetch('/live/quote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items }) }), d = await r.json(); if (me !== turn.current) return; if (!r.ok) throw new Error(d.detail); setQ(d); setState('ok'); if (d.notices?.length) write(d.items.map((x: Quote['items'][number]) => ({ product_id: x.product_id, variant_id: x.variant_id, qty: x.qty }))); } catch { if (me === turn.current) setState('bad'); }
  }, []);
  useEffect(() => { if (ready) ask(JSON.parse(key)); }, [ready, key, currency, ask]);
  if (!ready) return <p className="empty">{w.loading}</p>;
  if (!cart.length) return <div className="empty"><p>{w.emptyCart}</p><p><Link className="btn" href={href(lang, '/shop')}>{w.goShop}</Link></p></div>;
  if (!q) return state === 'bad' ? <div className="empty" role="alert"><p>{w.cartError}</p><p><button type="button" className="btn" onClick={() => ask(cart)}>{w.retry}</button></p></div> : <p className="empty" role="status">{w.loading}</p>;
  return (
    <div className="till" aria-busy={state === 'wait'}>
      <ul className="lines">{q.items.map(x => {
        const n = cart.find(l => l.product_id === x.product_id && l.variant_id === x.variant_id)?.qty ?? 0, max = Math.min(99, x.stock || 99), name = names[x.product_slug] ?? x.name, to = href(lang, `/products/${x.product_slug}`); if (!n) return null;
        return <li key={`${x.product_id}-${x.variant_id}`}><Link href={to} className="pic" tabIndex={-1} aria-hidden="true">{(x.thumb_url ?? x.image_url) && <Image src={photo((x.thumb_url ?? x.image_url)!)} alt="" width={96} height={96} sizes="96px" />}</Link>
          <div><Link href={to} className="name"><Named s={name} /></Link>{x.variant_label && <p className="mono sub">{x.variant_label}</p>}<p className="price each">{x.unit_price}</p></div>
          <div className="count" role="group" aria-label={`${w.qty}: ${name}`}><button type="button" aria-label={w.less} disabled={n <= 1} onClick={() => setQty(x.product_id, x.variant_id, n - 1)}>−</button><input inputMode="numeric" aria-label={w.qty} value={n} onChange={e => { const v = parseInt(e.target.value, 10); if (v) setQty(x.product_id, x.variant_id, Math.min(max, v)); }} /><button type="button" aria-label={w.more} disabled={n >= max} onClick={() => setQty(x.product_id, x.variant_id, n + 1)}>+</button></div>
          <span className="price">{x.line_total}</span><button type="button" className="plainbtn" aria-label={`${w.remove}: ${name}`} onClick={() => remove(x.product_id, x.variant_id)}>{w.remove}</button></li>;
      })}</ul>
      <aside className="sum">
        {state === 'bad' && <p role="alert">{w.cartError} <button type="button" className="plainbtn" onClick={() => ask(cart)}>{w.retry}</button></p>}{!!q.notices?.length && <p role="status">{w.updated}</p>}
        <dl><div><dt>{w.subtotal}</dt><dd className="price">{q.subtotal}</dd></div><div><dt>{w.shipping}</dt><dd>{!q.shipping || /^(free|0)/i.test(q.shipping) ? w.free : <span className="price">{q.shipping}</span>}</dd></div><div className="all"><dt>{w.total}</dt><dd className="price">{q.total}</dd></div></dl>
        {paypal ? <Pay key={currency} id={paypal} currency={currency} lang={lang} w={w} cart={cart} /> : <p className="warn">{w.preview}</p>}
        <p className="fine">{paypal && <>{w.payNote} </>}{w.duties}</p>
      </aside>
    </div>
  );
}

// Only mounted when checkout is switched on (CHECKOUT=on). Same calls, in the same order, as the old shop's cart page.
function Pay({ id, currency, lang, w, cart }: { id: string; currency: string; lang: Lang; w: W; cart: Line[] }) {
  const slot = useRef<HTMLDivElement>(null), now = useRef(cart), [bad, setBad] = useState<string | null>(null); now.current = cart;
  useEffect(() => {
    let off = false, order = ''; const s = document.createElement('script'); s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(id)}&currency=${currency}&intent=capture&components=buttons&locale=${{ en: 'en_US', fr: 'fr_FR', es: 'es_ES', ru: 'ru_RU' }[lang]}`; s.onerror = () => { if (!off) setBad(w.payLoad); };
    s.onload = () => { const pp = (window as unknown as { paypal?: PayPal }).paypal; if (off || !pp || !slot.current) return; pp.Buttons({ style: { shape: 'rect', color: 'gold', layout: 'vertical', label: 'paypal', height: 48 },
      createOrder: async () => { setBad(null); const r = await fetch('/api/cart/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: now.current }) }), d = await r.json().catch(() => ({})); if (!r.ok) { setBad(typeof d.detail === 'string' ? d.detail : w.payError); throw new Error('checkout refused'); } order = d.order_id; return d.paypal_order_id; },
      onApprove: async () => { const r = await fetch(`/api/orders/${order}/capture`, { method: 'POST' }), d = await r.json().catch(() => ({})); if (!r.ok) { setBad(typeof d.detail === 'string' ? d.detail : w.payError); return; } write([]); location.href = d.success_url; },
      onError: () => setBad(b => b ?? w.payError) }).render(slot.current).catch(() => { if (!off) setBad(w.payLoad); }); };
    document.head.append(s); return () => { off = true; s.remove(); delete (window as unknown as { paypal?: PayPal }).paypal; };
  }, [id, currency, lang, w]);
  return <><div ref={slot} className="pay" />{bad && <p role="alert">{bad}</p>}</>;
}
