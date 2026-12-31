'use client';
import Link from 'next/link';
import { Named } from '@/components/Named';
import { useEffect, useRef, type CSSProperties } from 'react';
import outline from '@/gen/outline.json';
import { Price } from '@/components/Shop';
import { AddButton } from '@/components/Add';
import type { Files } from './rig';

export type Label = { part: string; side: 'l' | 'r'; name: string; href: string; slug: string; price: string | null; from: boolean; minor?: boolean };
type Still = { src: string; width: number; height: number };
type W = Record<'h1' | 'lede' | 'find' | 'blue' | 'h2' | 'filterIs' | 'h3' | 'shaftIs' | 'from' | 'add' | 'added' | 'parts', string>;
// Start fetching the drawing code as soon as this file runs, not once the page has woken up.
const rig = typeof window !== 'undefined' && document.documentElement.classList.contains('live') ? import('./rig') : null;
/** Headlines are sized to fit one line, whatever the language: --len is how many letters there are. */
const len = (s: string) => ({ '--len': s.length }) as CSSProperties;

/** The empty tank, drawn with a pen the moment the page opens. The live scene then carries on from exactly these lines. */
function Pen() {
  const [w, h] = outline.box, B = [[245, 520, 5], [262, 560, 8], [560, 540, 6], [578, 500, 4], [760, 555, 7]];
  return <svg className="pen" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">{outline.tank.map((d, i) => <path key={i} d={d} style={{ '--i': i } as CSSProperties} />)}{outline.water.map((d, i) => <path key={d} className="wave" d={d} style={{ '--i': outline.tank.length + i } as CSSProperties} />)}{B.map(([x, y, r], i) => <circle key={x} cx={x} cy={y} r={r} style={{ '--i': i } as CSSProperties} />)}</svg>;
}

/** The opening of the site: a reef, the filter under it, and the smallest part inside that. Everything is moved by scrolling. */
export function Show({ w, labels, shaft, files, stills }: { w: W; labels: Label[]; shaft: { slug: string; href: string; id: number; variant: number | null; price: string | null; from: boolean }; files: Files; stills: Record<'reef' | 'night' | 'filter' | 'shaft', Still> }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!document.documentElement.classList.contains('live') || !root.current) return; let gone = false, stop = () => {}; const el = root.current; (rig ?? import('./rig')).then(m => { if (!gone) stop = m.start(el, files); }).catch(() => document.documentElement.classList.remove('live')); return () => { gone = true; stop(); }; }, [files]);
  return (
    <div className="show" ref={root}>
      <div className="stage"><p className="aside">{w.blue}</p></div>
      <div className="story">
        <section className="hero">
          <h1 style={len(w.h1)}>{w.h1}</h1>
          <div className="says"><p>{w.lede}</p><Link className="btn" href="#find">{w.find}</Link></div>
          <div className="frame"><Pen /><img className="full" {...stills.reef} alt="" loading="lazy" /></div>
        </section>
        <section className="fall"><p className="aside still">{w.blue}</p><img className="still" {...stills.night} alt="" loading="lazy" /></section>
        <div className="sink" />
        <section className="two"><div className="pin"><h2 style={len(w.h2)}>{w.h2}</h2><p className="says"><Named s={w.filterIs} /></p></div><img className="still" {...stills.filter} alt="" loading="lazy" /></section>
        <section className="apart" aria-label={w.parts}><ol className="tags">{labels.map(l => <li className="tag" key={l.part} data-part={l.part} data-side={l.side} data-minor={l.minor || undefined}><Link href={l.href}><span>{l.name}</span><Price slug={l.slug} usd={l.price} from={l.from} w={w} /></Link></li>)}</ol></section>
        <section className="last"><div className="pin"><h2 style={len(w.h3)}>{w.h3}</h2><div className="frame"><img className="still" {...stills.shaft} alt="" loading="lazy" /></div><div className="buy"><p><Link href={shaft.href}>{w.shaftIs}</Link></p><AddButton id={shaft.id} variant={shaft.variant} w={w}>{w.add} <Price slug={shaft.slug} usd={shaft.price} from={false} w={w} /></AddButton></div></div></section>
      </div>
    </div>
  );
}
