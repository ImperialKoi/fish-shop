'use client';
import Link from 'next/link';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { Row } from '@/lib/rows';
import { engine, modelKey } from '@/lib/search';
import { fill, href, items, type Lang } from '@/lib/words';
import { useIndex } from './Finder';
import { Rows } from './Rows';
type W = Record<'search' | 'searchHint' | 'noResults' | 'writeUs' | 'takenApart' | 'from' | 'addShort' | 'added' | 'choose', string>;
/** The server answers the first question, so search works without JavaScript. After that, every keystroke does. */
export function SearchPage({ lang, w, first, q0, machines }: { lang: Lang; w: W; first: Row[]; q0: string; machines: { title: string; href: string }[] }) {
  const [q, set] = useState(q0), late = useDeferredValue(q.trim()), [list, wake] = useIndex(lang), find = useMemo(() => (list ? engine(list) : null), [list]), hits = !late ? [] : find ? find(late) : late === q0 ? first : null;
  useEffect(() => { wake(); }, [wake]); useEffect(() => { set(q0); }, [q0]);
  useEffect(() => { const t = setTimeout(() => { const u = href(lang, '/search') + (late ? `?q=${encodeURIComponent(late)}` : ''); if (location.pathname + location.search !== u) history.replaceState(null, '', u); }, 400); return () => clearTimeout(t); }, [late, lang]);
  const k = modelKey(late), drawn = k.length > 2 && /\d/.test(k) ? machines.filter(m => modelKey(m.title).includes(k)) : [];
  return (
    <>
      <form className="seek" role="search" action={href(lang, '/search')} onSubmit={e => { if (find) e.preventDefault(); }}><label className="sr" htmlFor="q">{w.search}</label><input id="q" name="q" type="search" value={q} onChange={e => set(e.target.value)} placeholder={w.searchHint} autoComplete="off" spellCheck={false} enterKeyHint="search" autoFocus maxLength={80} /></form>
      <div aria-live="polite">{hits && late && (hits.length ? <p className="count-line">{items(lang, hits.length)}</p> : <p className="empty">{fill(w.noResults, { q: late })} <Link className="link" href={href(lang, '/contact')}>{w.writeUs}</Link></p>)}</div>
      {drawn.length > 0 && <p className="drawn">{w.takenApart}: {drawn.map(m => <Link key={m.href} className="link" href={m.href}>{m.title}</Link>)}</p>}
      {hits && hits.length > 0 && <Rows rows={hits.slice(0, 60)} lang={lang} w={w} eager={6} />}
    </>
  );
}
