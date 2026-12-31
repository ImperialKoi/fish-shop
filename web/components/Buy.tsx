'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { LiveProduct } from '@/lib/live';
import { fill, href, type Lang } from '@/lib/words';
import { AddButton } from './Add';
import { useShop } from './Shop';

type W = Record<'option' | 'qty' | 'less' | 'more' | 'add' | 'added' | 'viewCart' | 'inStock' | 'lastFew' | 'soldOut' | 'noPrice' | 'freeShip', string>;
/** Options, quantity and the button. Price and stock are what the shop said when the page was built, then what it says now. */
export function Buy({ slug, first, labels, lang, w }: { slug: string; first: LiveProduct | null; labels: Record<number, string>; lang: Lang; w: W }) {
  const { currency } = useShop(), [live, setLive] = useState(first), [at, setAt] = useState<number | null>(first?.variants.find(v => v.stock > 0)?.id ?? first?.variants[0]?.id ?? null), [qty, setQty] = useState(1), [cur, setCur] = useState('USD');
  useEffect(() => { let off = false; fetch(`/live/product/${currency}/${slug}`).then(r => (r.ok ? r.json() : null)).then((p: LiveProduct | null) => { if (off || !p) return; setLive(p); setCur(currency); setAt(a => (a && p.variants.some(v => v.id === a) ? a : (p.variants[0]?.id ?? null))); }).catch(() => {}); return () => { off = true; }; }, [currency, slug]);
  useEffect(() => { const q = Number(new URLSearchParams(location.search).get('v')); if (q && first?.variants.some(v => v.id === q)) setAt(q); }, [first]);
  if (!live) return <p className="gone">{w.noPrice}</p>;
  const v = live.variants.find(x => x.id === at) ?? null, stock = v ? v.stock : live.stock, price = v ? v.price : live.price, max = Math.max(1, Math.min(99, stock)), n = Math.min(qty, max), out = stock < 1, stale = cur !== currency;
  return (
    <div className="buybox">
      <p className="price big" data-wait={stale || undefined}>{price}</p>
      <p className="stock">{out ? w.soldOut : stock <= 5 ? fill(w.lastFew, { n: stock }) : w.inStock}. {w.freeShip}.</p>
      {live.variants.length > 0 && <fieldset className="opts"><legend>{w.option}</legend>{live.variants.length > 14 ? <select value={at ?? ''} onChange={e => setAt(+e.target.value)}>{live.variants.map(o => <option key={o.id} value={o.id} disabled={o.stock < 1}>{labels[o.id] ?? o.label} — {o.price}</option>)}</select>
        : <div>{live.variants.map(o => <label key={o.id} data-out={o.stock < 1 || undefined}><input type="radio" name="option" checked={o.id === at} disabled={o.stock < 1} onChange={() => setAt(o.id)} /><span>{labels[o.id] ?? o.label}</span></label>)}</div>}</fieldset>}
      <div className="do">
        <div className="count" role="group" aria-label={w.qty}><button type="button" aria-label={w.less} disabled={n <= 1} onClick={() => setQty(n - 1)}>−</button><input inputMode="numeric" aria-label={w.qty} value={n} onChange={e => setQty(Math.max(1, Math.min(max, parseInt(e.target.value, 10) || 1)))} /><button type="button" aria-label={w.more} disabled={n >= max} onClick={() => setQty(n + 1)}>+</button></div>
        <AddButton id={live.id} variant={v?.id ?? null} qty={n} w={w} disabled={out}>{out ? w.soldOut : w.add}</AddButton>
        <Link className="link" href={href(lang, '/cart')}>{w.viewCart}</Link>
      </div>
    </div>
  );
}
