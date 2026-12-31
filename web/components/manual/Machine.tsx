'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Price } from '@/components/Shop';
import type { Viewer } from './viewer';

export type PartRow = { n: number; ids: string[]; label: string; href: string | null; slug: string | null; price: string | null; from: boolean; check: boolean; name: string | null };
type W = Record<'takeApart' | 'putBack' | 'wrong' | 'parts' | 'notAlone' | 'dragTurn' | 'no3d' | 'from' | 'checkLabel', string>;
export function Machine({ file, still, title, camera, rows, faults, w }: { file: string; still: { src: string; width: number; height: number }; title: string; camera: { turn: number; tilt: number }; rows: PartRow[]; faults: { say: string; because: string; parts: string[] }[]; w: W }) {
  const box = useRef<HTMLDivElement>(null), v = useRef<Viewer | null>(null), [state, setState] = useState<'wait' | 'on' | 'off'>('wait'), [open, setOpen] = useState(false), [pick, setPick] = useState<number | null>(null), [fault, setFault] = useState<number | null>(null), chosen = useRef<number | null>(null); chosen.current = pick;
  const choose = (n: number | null) => { setFault(null); const to = n === chosen.current ? null : n; setPick(to); v.current?.pick(to === null ? null : rows.find(r => r.n === to)!.ids); if (to !== null) setOpen(true); }, ref = useRef(choose); ref.current = choose;
  const ask = (i: number) => { setPick(null); const to = i === fault ? null : i; setFault(to); v.current?.fault(to === null ? null : faults[to].parts); if (to !== null) setOpen(true); };
  useEffect(() => {
    if (!box.current || !window.WebGL2RenderingContext) { setState('off'); return; } let gone = false; const el = box.current;
    import('./viewer').then(m => m.view(el, file, camera, rows.map(r => ({ n: r.n, ids: r.ids })), { part: id => ref.current(id ? (rows.find(r => r.ids.includes(id))?.n ?? null) : null), lost: () => setState('off') })).then(x => { if (gone) return x.stop(); v.current = x; setState('on'); const want = new URLSearchParams(location.search).get('part'), r = want && rows.find(q => q.ids.includes(want)); if (r) ref.current(r.n); }).catch(e => { console.error(e); setState('off'); });
    return () => { gone = true; v.current?.stop(); v.current = null; };
  }, [file, camera, rows]);
  const lit = fault === null ? null : faults[fault].parts;
  return (
    <div className="machine">
      <div className="plate3" data-state={state} data-label={`${title}. ${w.dragTurn}`} ref={box}>
        <img {...still} alt={title} /><svg aria-hidden="true" />
        {state !== 'off' && <button type="button" className="btn" disabled={state !== 'on'} onClick={() => { const to = !open; setOpen(to); if (!to) { setPick(null); setFault(null); } v.current?.apart(to); }}>{open ? w.putBack : w.takeApart}</button>}
      </div>
      <aside className="side">
        <p className="hint">{state === 'off' ? w.no3d : w.dragTurn}</p>
        <section><h2 className="legend">{w.wrong}</h2><ul className="chips">{faults.map((f, i) => <li key={f.say}><button type="button" aria-pressed={fault === i} onClick={() => ask(i)}>{f.say}</button></li>)}</ul><p className="why" role="status">{fault !== null && faults[fault].because}</p></section>
        <section><h2 className="legend">{w.parts}</h2>
          <ol className="partlist">{rows.map(r => <li key={r.n} data-lit={(lit && r.ids.some(id => lit.includes(id))) || undefined} data-on={pick === r.n || undefined}><button type="button" aria-pressed={pick === r.n} onClick={() => choose(r.n)}><i className="mono">{r.n}</i><span>{r.label}{r.ids.length > 1 && ` ×${r.ids.length}`}</span></button>{r.href && r.slug ? <Link href={r.href}><span className="sr">{r.label}: {r.name}, </span><Price slug={r.slug} usd={r.price} from={r.from} w={w} /></Link> : <em>{w.notAlone}</em>}{pick === r.n && r.check && <small>{w.checkLabel}</small>}</li>)}</ol>
        </section>
      </aside>
    </div>
  );
}
