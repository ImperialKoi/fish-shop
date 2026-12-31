import type { Metadata } from 'next';
import { Models, Named } from '@/components/Named';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Buy } from '@/components/Buy';
import { Photos } from '@/components/Photos';
import { Rows } from '@/components/Rows';
import { bySlug, isUv, nameOf, relatives, rowOf, textOf } from '@/lib/catalogue';
import { liveProduct, priceBook } from '@/lib/live';
import { alternates } from '@/lib/seo';
import { SITE } from '@/lib/site';
import { catName, href, isLang, pick, words } from '@/lib/words';
import pics from '@/gen/stills.json';

export const revalidate = 600;
export const generateStaticParams = () => [];
type P = { params: Promise<{ lang: string; slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params, p = bySlug(slug); if (!isLang(lang) || !p) return {}; const x = textOf(p, lang);
  return { title: x.title, description: x.desc[0]?.slice(0, 220), alternates: alternates(lang, `/products/${slug}`), openGraph: { title: x.title, images: p.images[0] ? [SITE + p.images[0]] : [] } };
}
export default async function Page({ params }: P) {
  const { lang, slug } = await params, p = bySlug(slug); if (!isLang(lang) || !p) notFound();
  const t = words(lang), [live, book] = await Promise.all([liveProduct(slug), priceBook()]), x = textOf(p, lang), name = nameOf(p, lang), rel = relatives(p), named = [...p.models, ...p.fits], w = pick(lang, 'from', 'addShort', 'added', 'choose');
  const offers = live && (live.variants.length ? live.variants : [live]).map(o => ({ '@type': 'Offer', price: o.n.toFixed(2), priceCurrency: 'USD', availability: `https://schema.org/${o.stock > 0 ? 'InStock' : 'OutOfStock'}`, url: SITE + href(lang, `/products/${slug}`) }));
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'Product', name: x.title, description: x.desc.join(' '), image: p.images.map(i => SITE + i), sku: String(p.id), ...(p.brand[0] ? { brand: { '@type': 'Brand', name: p.brand[0] } } : {}), ...(offers ? { offers } : {}) }, { '@type': 'BreadcrumbList', itemListElement: [[t('shop'), '/shop'], [catName(lang, p.cat), `/c/${p.cat}`], [name, `/products/${slug}`]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + href(lang, u) })) }] };
  return (
    <div className="page product">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <nav className="crumbs" aria-label={t('here')}><Link href={href(lang, '/shop')}>{t('shop')}</Link><Link href={href(lang, `/c/${p.cat}`)}>{catName(lang, p.cat)}</Link></nav>
      <div className="top2">
        <Photos list={p.images} alt={x.title} w={t('photo')} />
        <div>
          <h1><Named s={name} /></h1>
          {(p.brand.length > 0 || named.length > 0) && <p className="mono fits">{p.brand.length > 0 && <b>{p.brand.join(' / ')}</b>} <Models list={named} /></p>}
          <Buy slug={slug} first={live} labels={Object.fromEntries(x.variants.map(v => [v.id, v.label]))} lang={lang} w={pick(lang, 'option', 'qty', 'less', 'more', 'add', 'added', 'viewCart', 'inStock', 'lastFew', 'soldOut', 'noPrice', 'freeShip')} />
          {named.length > 0 && <p className="note">{t('checkLabel')} <Link className="link" href={href(lang, '/contact')}>{t('writeUs')}</Link></p>}
          {isUv(p) && <div className="warn" role="note"><strong>{t('uvTitle')}</strong><p>{t('uvText')}</p></div>}
        </div>
      </div>
      {rel.machine && <section className="goes"><div><h2>{t('whereGoes')}</h2><p className="mono">{rel.machine.title}</p><p><Link className="btn" href={href(lang, `/manual/${rel.machine.machine}?part=${rel.machine.part}`)}>{t('seeInside')}</Link></p></div>{pics[rel.machine.machine] && <Link href={href(lang, `/manual/${rel.machine.machine}?part=${rel.machine.part}`)} tabIndex={-1} aria-hidden="true"><img {...pics[rel.machine.machine]} alt="" loading="lazy" /></Link>}</section>}
      <div className="facts text">
        <section><h2>{t('details')}</h2>{x.desc.map((d, i) => <p key={i}>{d}</p>)}{x.title !== name && <p className="listed"><span>{t('listed')}</span> {x.title}</p>}</section>
        <div>
          {x.specs.length > 0 && <section><h2>{t('specs')}</h2><dl>{x.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>}
          <section><h2>{t('delivery')}</h2><p>{t('packed')}</p><p>{t('duties')}</p><p>{t('returns30')} <Link href={href(lang, '/returns')}>{t('returnsP')}</Link></p></section>
        </div>
      </div>
      {rel.same.length > 0 && <section className="more"><h2>{t('sameMachine')}</h2><Rows rows={rel.same.slice(0, 8).map(q => rowOf(q, lang, book))} lang={lang} w={w} /></section>}
      {rel.near.length > 0 && <section className="more"><h2>{t('alsoLike')}</h2><Rows rows={rel.near.filter(q => book[q.slug]).slice(0, rel.same.length ? 4 : 6).map(q => rowOf(q, lang, book))} lang={lang} w={w} /></section>}
    </div>
  );
}
