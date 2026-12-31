import type { Metadata } from 'next';
import { Named } from '@/components/Named';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import pics from '@/gen/stills.json';
import tongue from '@/gen/tongue.json';
import { MACHINES } from '@/lib/catalogue';
import { alternates } from '@/lib/seo';
import { href, isLang, LANGS, words } from '@/lib/words';
type P = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { lang } = await params; if (!isLang(lang)) return {}; const t = words(lang); return { title: t('takenApart'), description: t('manualIntro'), alternates: alternates(lang, '/manual') }; }
export default async function Page({ params }: P) {
  const { lang } = await params; if (!isLang(lang)) notFound(); const t = words(lang), i = LANGS.indexOf(lang);
  return <div className="page"><h1>{t('takenApart')}</h1><p className="intro">{t('manualIntro')}</p><ul className="plates">{Object.entries(MACHINES).map(([id, m]) => <li key={id}><Link href={href(lang, `/manual/${id}`)}><img {...pics[id]} alt="" loading="lazy" /><span className="serif"><Named s={tongue[m.title][i]} /></span></Link></li>)}</ul></div>;
}
