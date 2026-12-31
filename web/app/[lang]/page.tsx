import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import files from '@/gen/files.json';
import pics from '@/gen/stills.json';
import { bySlug, CAT_ORDER, MACHINES, nameOf, rowOf } from '@/lib/catalogue';
import { priceBook } from '@/lib/live';
import { catName, EBAY, href, isLang, items, pick, words } from '@/lib/words';
import { alternates } from '@/lib/seo';
import { Show, type Label } from '@/components/landing/Show';
import { Finder } from '@/components/Finder';
import { ALL } from '@/lib/catalogue';

export const revalidate = 600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const { lang } = await params; return isLang(lang) ? { alternates: alternates(lang, '/') } : {}; }

// Which parts of the filter are named as it comes apart, and on which side of it.
const NAMED: [string, 'l' | 'r'][] = [['valve-block', 'r'], ['pump-head', 'l'], ['uv-lamp', 'r'], ['quartz-tube', 'r'], ['shaft', 'l'], ['rotor', 'l'], ['cover-gasket', 'l'], ['rotor-cover', 'l'], ['tray-lid', 'r'], ['head-seal', 'l'], ['foam-pad', 'r'], ['tray-1', 'l'], ['latch-left', 'l']];
const MINOR = new Set(['cover-gasket', 'rotor-cover', 'tray-lid', 'latch-left']);      // left out on phones, where there is no room
const SHAFT = 'ceramics-axis-axle-shaft-for-sunsun-hw302-402-hw303-403-hw304-404-hw3000-filter';

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params; if (!isLang(lang)) notFound();
  const t = words(lang), book = await priceBook(), f = files as Record<string, string>, m = MACHINES['canister-hw303b'];
  const labels = NAMED.flatMap(([part, side]): Label[] => { const slug = m.parts.find(p => p.id === part)?.products[0], p = slug && bySlug(slug); if (!p) return []; const r = rowOf(p, lang, book); return [{ part, side, name: nameOf(p, lang), href: href(lang, `/products/${p.slug}`), slug: p.slug, price: r.price, from: r.from, minor: MINOR.has(part) }]; });
  const shaft = bySlug(SHAFT)!, sr = rowOf(shaft, lang, book), fits = shaft.variants.find(v => /hw303/i.test(v.label));
  return (
    <>
      <Show w={pick(lang, 'h1', 'lede', 'find', 'blue', 'h2', 'filterIs', 'h3', 'shaftIs', 'from', 'add', 'added', 'parts')} labels={labels} files={{ reef: f['stage-reef.glb'], filter: f['stage-filter.glb'] }} stills={{ ink: pics['reef-ink'], reef: pics.reef, night: pics.night, filter: pics.filter, shaft: pics.shaft }}
        shaft={{ slug: shaft.slug, href: href(lang, `/products/${shaft.slug}`), id: shaft.id, variant: fits?.id ?? null, price: sr.price, from: sr.from }} />
      <Finder lang={lang} w={pick(lang, 'h4', 'typeModel', 'forExample', 'naming', 'noModel', 'writeUs', 'allOf', 'from', 'add', 'addShort', 'added', 'choose', 'shop')} />
      <section className="contents" aria-labelledby="all">
        <h2 id="all">{t('everything')}</h2>
        <ul>{CAT_ORDER.map(([c, n]) => <li key={c}><Link href={href(lang, `/c/${c}`)}><span>{catName(lang, c)}</span><span>{n}</span></Link></li>)}<li><Link href={href(lang, '/shop')}><span>{t('allOf')}</span><span>{items(lang, ALL.length)}</span></Link></li></ul>
        <p className="proof text"><a href={EBAY} target="_blank" rel="noopener">{t('proof')}</a></p>
      </section>
    </>
  );
}
