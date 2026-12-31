'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CURRENCIES, isLang, LANG_NAME, LANGS, type Currency, type Lang } from '@/lib/words';
import { useShop } from './Shop';

export function Tongues({ lang, label }: { lang: Lang; label: string }) {
  const p = usePathname().split('/'), rest = '/' + (isLang(p[1] ?? '') ? p.slice(2) : p.slice(1)).join('/');
  return <ul className="tongues" aria-label={label}>{LANGS.map(l => <li key={l}><Link href={l === 'en' ? rest : `/${l}${rest === '/' ? '' : rest}`} hrefLang={l} lang={l} aria-current={l === lang ? 'true' : undefined} prefetch={false}>{LANG_NAME[l]}</Link></li>)}</ul>;
}
export function Money({ label }: { label: string }) {
  const { currency, setCurrency } = useShop();
  return <label className="money"><span>{label}</span><select value={currency} onChange={e => setCurrency(e.target.value as Currency)}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></label>;
}
/** Lights out: the page turns to reef-lamp blue behind a waterline that slides down it. */
export function Lights({ w }: { w: Record<'lightsOut' | 'lightsOn', string> }) {
  const [out, set] = useState(false); useEffect(() => set('night' in document.documentElement.dataset), []);
  const flip = () => { const d = document.documentElement, to = !('night' in d.dataset), go = () => { d.toggleAttribute('data-night', to); set(to); dispatchEvent(new Event('lights')); }; try { localStorage.setItem('lights', to ? 'out' : 'on'); } catch { /* only for this visit then */ } d.dataset.fall = to ? 'down' : 'up'; if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go(); };
  return <button className="lights" type="button" onClick={flip} aria-pressed={out}>{out ? w.lightsOn : w.lightsOut}</button>;
}
