import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { trackOrder } from '@/lib/live';
import { isLang, words } from '@/lib/words';
type P = { params: Promise<{ lang: string }>; searchParams: Promise<{ order_id?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { lang } = await params; return isLang(lang) ? { title: words(lang)('track'), robots: { index: false } } : {}; }
export default async function Page({ params, searchParams }: P) {
  const { lang } = await params, id = String((await searchParams).order_id ?? '').trim().slice(0, 60); if (!isLang(lang)) notFound(); const t = words(lang), said = id ? await trackOrder(id, lang) : null;
  return <div className="page prose"><h1>{t('track')}</h1><form className="seek" method="get"><label htmlFor="order">{t('orderNumber')}</label><input id="order" name="order_id" defaultValue={id} required maxLength={60} autoComplete="off" spellCheck={false} /><button className="btn">{t('track')}</button></form><p className="fine">{t('trackHelp')}</p>{id && <div role="status" className="answer">{said?.length ? said.map(([k, s], i) => <p key={i} className={k}>{s}</p>) : <p>{t('trackNone')}</p>}</div>}</div>;
}
