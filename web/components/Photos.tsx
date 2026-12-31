'use client';
import Image from 'next/image';
import { useState } from 'react';
import { photo } from './Rows';
export function Photos({ list, alt, w }: { list: string[]; alt: string; w: string }) {
  const [i, set] = useState(0); if (!list.length) return <div className="shots none" />;
  return <div className="shots"><div className="main"><Image src={photo(list[i])} alt={alt} width={900} height={900} sizes="(max-width: 860px) 92vw, 560px" quality={82} preload={i === 0} /></div>{list.length > 1 && <ul>{list.map((p, k) => <li key={p}><button type="button" aria-label={w.replace('{n}', String(k + 1))} aria-pressed={k === i} onClick={() => set(k)}><Image src={photo(p)} alt="" width={96} height={96} sizes="96px" /></button></li>)}</ul>}</div>;
}
