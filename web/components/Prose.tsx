import Link from 'next/link';
import { Fragment } from 'react';
export type Block = [string, string];
/** Text from the shop's own pages. Links are written [like this](/address). */
const inline = (s: string, form: string) => s.split(/(\[[^\]]+\]\([^)]+\))/).map((x, i) => { const m = x.match(/^\[([^\]]+)\]\(([^)]+)\)$/); if (!m) return <Fragment key={i}>{x}</Fragment>; const label = m[1] === '@@' ? form : m[1]; return m[2].startsWith('/') ? <Link key={i} href={m[2]}>{label}</Link> : <a key={i} href={m[2]} target="_blank" rel="noopener">{label}</a>; });
export function Prose({ blocks, form }: { blocks: Block[]; form: string }) {
  const out: React.ReactNode[] = []; let list: React.ReactNode[] = []; const flush = () => { if (list.length) { out.push(<ul key={`u${out.length}`}>{list}</ul>); list = []; } };
  blocks.forEach(([tag, s], i) => { if (tag === 'li') { list.push(<li key={i}>{inline(s, form)}</li>); return; } flush(); out.push(tag === 'h1' ? <h1 key={i}>{s}</h1> : tag === 'h2' ? <h2 key={i}>{s}</h2> : tag === 'h3' ? <h3 key={i}>{s}</h3> : <p key={i}>{inline(s, form)}</p>); }); flush(); return <>{out}</>;
}
