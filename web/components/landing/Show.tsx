'use client';
import Link from 'next/link';
import { Named } from '@/components/Named';
import { useEffect, useRef } from 'react';
import { Price } from '@/components/Shop';
import { AddButton } from '@/components/Add';
import type { Files } from './rig';

export type Label = { part: string; side: 'l' | 'r'; name: string; href: string; slug: string; price: string | null; from: boolean; minor?: boolean };
type Still = { src: string; width: number; height: number };
type W = Record<'h1' | 'lede' | 'find' | 'blue' | 'h2' | 'filterIs' | 'h3' | 'shaftIs' | 'from' | 'add' | 'added' | 'parts', string>;
/** The opening of the site: a reef, the filter under it, and the smallest part inside that. Everything is moved by scrolling. */
export function Show({ w, labels, shaft, files, stills }: { w: W; labels: Label[]; shaft: { slug: string; href: string; id: number; variant: number | null; price: string | null; from: boolean }; files: Files; stills: Record<'ink' | 'reef' | 'night' | 'filter' | 'shaft', Still> }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!document.documentElement.classList.contains('live') || !root.current) return; let gone = false, stop = () => {}; const el = root.current; import('./rig').then(m => { if (!gone) stop = m.start(el, files); }).catch(() => document.documentElement.classList.remove('live')); return () => { gone = true; stop(); }; }, [files]);
  return (
    <div className="show" ref={root}>
      <div className="stage"><p className="aside">{w.blue}</p></div>
      <div className="story">
        <section className="hero">
          <div className="say"><h1>{w.h1}</h1><p>{w.lede}</p><Link className="btn" href="#find">{w.find}</Link></div>
          <div className="frame"><img className="ink" {...stills.ink} alt="" fetchPriority="high" /><img className="full" {...stills.reef} alt="" loading="lazy" /></div>
        </section>
        <section className="fall"><p className="aside still">{w.blue}</p><img className="still" {...stills.night} alt="" loading="lazy" /></section>
        <div className="sink" />
        <section className="two"><div className="pin"><h2>{w.h2}</h2><p><Named s={w.filterIs} /></p></div><img className="still" {...stills.filter} alt="" loading="lazy" /></section>
        <section className="apart" aria-label={w.parts}><ol className="tags">{labels.map(l => <li className="tag" key={l.part} data-part={l.part} data-side={l.side} data-minor={l.minor || undefined}><Link href={l.href}><span>{l.name}</span><Price slug={l.slug} usd={l.price} from={l.from} w={w} /></Link></li>)}</ol></section>
        <section className="last"><div className="pin"><h2>{w.h3}</h2><div className="frame"><img className="still" {...stills.shaft} alt="" loading="lazy" /></div><div className="buy"><p><Link href={shaft.href}>{w.shaftIs}</Link></p><AddButton id={shaft.id} variant={shaft.variant} w={w}>{w.add} <Price slug={shaft.slug} usd={shaft.price} from={false} w={w} /></AddButton></div></div></section>
      </div>
    </div>
  );
}
