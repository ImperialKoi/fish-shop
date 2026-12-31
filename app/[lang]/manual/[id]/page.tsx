import type { Metadata } from 'next';
import { Named } from '@/components/Named';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Machine, type PartRow } from '@/components/manual/Machine';
import { Rows } from '@/components/Rows';
import files from '@/gen/files.json';
import pics from '@/gen/stills.json';
import tongue from '@/gen/tongue.json';
import { bySlug, MACHINES, nameOf, rowOf } from '@/lib/catalogue';
import { priceBook } from '@/lib/live';
import { alternates } from '@/lib/seo';
import { href, isLang, LANGS, pick, words } from '@/lib/words';
export const revalidate = 600;
type P = { params: Promise<{ lang: string; id: string }> };
export const generateStaticParams = () => LANGS.flatMap(lang => Object.keys(MACHINES).map(id => ({ lang, id })));
export async function generateMetadata({ params }: P): Promise<Metadata> { const { lang, id } = await params, m = MACHINES[id]; if (!isLang(lang) || !m) return {}; return { title: tongue[m.title][LANGS.indexOf(lang)], description: words(lang)('manualIntro'), alternates: alternates(lang, `/manual/${id}`), openGraph: { images: [pics[id].src] } }; }
export default async function Page({ params }: P) {
  const { lang, id } = await params, m = MACHINES[id]; if (!isLang(lang) || !m) notFound();
  const t = words(lang), i = LANGS.indexOf(lang), say = (s: string) => tongue[s]?.[i] ?? s, book = await priceBook(), groups: PartRow[] = [];
  for (const p of m.parts) { const g = groups.find(g => g.label === say(p.label)); if (g) { g.ids.push(p.id); continue; } const q = p.products[0] ? bySlug(p.products[0]) : undefined, r = q && rowOf(q, lang, book); groups.push({ n: groups.length + 1, ids: [p.id], label: say(p.label), href: q ? href(lang, `/products/${q.slug}`) : null, slug: q?.slug ?? null, price: r?.price ?? null, from: r?.from ?? false, check: (p as unknown as { check: boolean }).check, name: q ? nameOf(q, lang) : null }); }
  const whole = m.complete.map(bySlug).filter(p => !!p);
  return (
    <div className="page">
      <nav className="crumbs" aria-label={t('here')}><Link href={href(lang, '/manual')}>{t('manual')}</Link></nav><h1><Named s={say(m.title)} /></h1>
      <Machine file={files[`${id}.glb`]} still={pics[id]} title={say(m.title)} camera={m.camera} rows={groups} faults={m.symptoms.map(s => ({ say: say(s.say), because: say(s.because), parts: s.parts }))} w={pick(lang, 'takeApart', 'putBack', 'wrong', 'parts', 'notAlone', 'dragTurn', 'no3d', 'from', 'checkLabel')} />
      {m.safety && <div className="warn" role="note"><strong>{t('uvTitle')}</strong><p>{t('uvText')}</p></div>}
      {whole.length > 0 && <section className="more"><h2>{t('wholeMachine')}</h2><Rows rows={whole.map(p => rowOf(p, lang, book))} lang={lang} w={pick(lang, 'from', 'addShort', 'added', 'choose')} /></section>}
      <p className="fine">{t('drawingNote')}</p>
    </div>
  );
}
