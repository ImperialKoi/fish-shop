'use client';
import Link from 'next/link';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { Row } from '@/lib/rows';
import { modelKey } from '@/lib/search';
import { href, items, type Lang } from '@/lib/words';
import { Rows } from './Rows';
import { useShop } from './Shop';

type Sort = '' | 'low' | 'high' | 'name';
type W = Record<'category' | 'brand' | 'sort' | 'sortShop' | 'sortLow' | 'sortHigh' | 'sortName' | 'filters' | 'clear' | 'showAll' | 'showFewer' | 'modelFilter' | 'nothing' | 'from' | 'addShort' | 'added' | 'choose', string>;
/** The shop floor: filters on the left, parts list on the right. The choice is kept in the address, so it can be shared. */
export function Browser({ rows, lang, w, cats, cat }: { rows: Row[]; lang: Lang; w: W; cats: { id: string; name: string; n: number }[]; cat: string | null }) {
  const [brands, setBrands] = useState<string[]>([]), [sort, setSort] = useState<Sort>(''), [model, setModel] = useState(''), [all, setAll] = useState(false), late = useDeferredValue(model), { currency, book } = useShop();
  useEffect(() => { const q = new URLSearchParams(location.search); setBrands(q.getAll('brand')); setSort((['low', 'high', 'name'].includes(q.get('sort') ?? '') ? q.get('sort') : '') as Sort); setModel(q.get('model') ?? ''); }, []);
  const put = (b: string[], s: Sort, m: string) => { const q = new URLSearchParams(); b.forEach(x => q.append('brand', x)); if (s) q.set('sort', s); if (m.trim()) q.set('model', m.trim()); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '')); };
  const tally = useMemo(() => { const n = new Map<string, number>(); for (const r of rows) if (r.brand) n.set(r.brand, (n.get(r.brand) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); }, [rows]);
  const shown = useMemo(() => { const k = modelKey(late), cost = (r: Row) => (currency !== 'USD' && book?.[r.slug]?.n) || r.n, l = rows.filter(r => (!brands.length || brands.includes(r.brand)) && (!k || r.models.some(m => modelKey(m).includes(k)))); return sort === 'low' ? l.sort((a, b) => cost(a) - cost(b)) : sort === 'high' ? l.sort((a, b) => cost(b) - cost(a)) : sort === 'name' ? l.sort((a, b) => a.name.localeCompare(b.name, lang)) : l; }, [rows, brands, sort, late, lang, currency, book]);
  const flip = (b: string) => { const n = brands.includes(b) ? brands.filter(x => x !== b) : [...brands, b]; setBrands(n); put(n, sort, model); }, active = brands.length + (model.trim() ? 1 : 0);
  const panel = (
    <>
      <label className="field"><span>{w.modelFilter}</span><input className="mono" value={model} placeholder="HW-303" spellCheck={false} autoComplete="off" onChange={e => { setModel(e.target.value); put(brands, sort, e.target.value); }} /></label>
      <fieldset><legend>{w.brand}</legend><ul>{(all ? tally : tally.slice(0, 8)).map(([b, n]) => <li key={b}><label className="tick"><input type="checkbox" checked={brands.includes(b)} onChange={() => flip(b)} /><span>{b}</span><i>{n}</i></label></li>)}</ul>{tally.length > 8 && <button type="button" className="plainbtn" onClick={() => setAll(!all)}>{all ? w.showFewer : w.showAll}</button>}</fieldset>
      <nav aria-label={w.category}><h2 className="legend">{w.category}</h2><ul>{cats.map(c => <li key={c.id}><Link className="tick" href={href(lang, `/c/${c.id}`)} aria-current={c.id === cat ? 'page' : undefined}><span>{c.name}</span><i>{c.n}</i></Link></li>)}</ul></nav>
      {active > 0 && <button type="button" className="plainbtn" onClick={() => { setBrands([]); setModel(''); put([], sort, ''); }}>{w.clear}</button>}
    </>
  );
  return (
    <div className="floor">
      <aside className="side">{panel}</aside>
      <div>
        <div className="bar"><p role="status">{items(lang, shown.length)}</p><details className="drawer"><summary>{w.filters}{active > 0 && ` (${active})`}</summary><div>{panel}</div></details><label className="field"><span>{w.sort}</span><select value={sort} onChange={e => { const s = e.target.value as Sort; setSort(s); put(brands, s, model); }}><option value="">{w.sortShop}</option><option value="low">{w.sortLow}</option><option value="high">{w.sortHigh}</option><option value="name">{w.sortName}</option></select></label></div>
        {shown.length ? <Rows rows={shown} lang={lang} w={w} eager={6} /> : <p className="empty">{w.nothing}</p>}
      </div>
    </div>
  );
}
