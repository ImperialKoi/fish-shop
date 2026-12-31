'use client';
import Link from 'next/link';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { Entry } from '@/lib/rows';
import { engine, modelKey } from '@/lib/search';
import { fill, href, type Lang } from '@/lib/words';
import { Rows } from './Rows';

let store: Record<string, Promise<Entry[]>> = {};
export const loadIndex = (lang: Lang) => (store[lang] ??= fetch(`/live/index/${lang}`).then(r => { if (!r.ok) throw new Error('index'); return r.json(); }).catch(e => { store = {}; throw e; }));
export function useIndex(lang: Lang) { const [list, set] = useState<Entry[] | null>(null), wake = useRef(() => { loadIndex(lang).then(set).catch(() => {}); }); return [list, wake.current] as const; }

const EG = ['HW-303B', 'CF-1200', 'JVP-102A', 'MCD-3-M'];
type W = Record<'h4' | 'typeModel' | 'forExample' | 'naming' | 'noModel' | 'writeUs' | 'allOf' | 'from' | 'add' | 'addShort' | 'added' | 'choose' | 'shop', string>;
/** "What does the label say?" It only claims what listings say: that they name the model. */
export function Finder({ lang, w }: { lang: Lang; w: W }) {
  const [q, set] = useState(''), late = useDeferredValue(q.trim()), [list, wake] = useIndex(lang), find = useMemo(() => (list ? engine(list) : null), [list]);
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { wake(); io.disconnect(); } }, { rootMargin: '600px' }); io.observe(document.getElementById('find')!); return () => io.disconnect(); }, [wake]);
  const hits = useMemo(() => { if (!find || late.length < 2) return null; const k = modelKey(late), all = find(late), named = all.filter(e => e.models.some(m => modelKey(m).startsWith(k) || (modelKey(m).length > 4 && k.startsWith(modelKey(m)) && k.length - modelKey(m).length === 1))); return named.length ? named : /\d/.test(late) ? [] : all; }, [find, late]);
  return (
    <section className="finder" id="find" aria-labelledby="find-h">
      <h2 id="find-h">{w.h4}</h2>
      <form role="search" action={href(lang, '/search')} onSubmit={e => { if (hits) e.preventDefault(); }}>
        <label htmlFor="model">{w.typeModel}</label>
        <input className="big" id="model" name="q" value={q} onChange={e => set(e.target.value)} onFocus={wake} placeholder="HW-303B" autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="search" maxLength={40} />
      </form>
      {!late && <p className="eg"><span>{w.forExample}</span>{EG.map(m => <button key={m} type="button" className="plainbtn mono" onClick={() => { wake(); set(m); }}>{m}</button>)}</p>}
      <div className="hits" aria-live="polite">
        {hits && hits.length > 0 && <><p className="lead">{fill(w.naming, { m: late.toUpperCase() })}: {hits.length}</p><Rows rows={hits.slice(0, 6)} lang={lang} w={w} />{hits.length > 6 && <p><Link className="link" href={`${href(lang, '/search')}?q=${encodeURIComponent(late)}`}>{w.allOf} ({hits.length})</Link></p>}</>}
        {hits && !hits.length && <p>{w.noModel} <Link className="link" href={href(lang, '/contact')}>{w.writeUs}</Link></p>}
      </div>
    </section>
  );
}
