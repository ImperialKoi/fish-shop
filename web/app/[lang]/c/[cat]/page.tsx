import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Browser } from '@/components/Browser';
import { floor } from '@/lib/floor';
import { alternates } from '@/lib/seo';
import { CATS, catName, href, isLang, LANGS, words } from '@/lib/words';
export const revalidate = 600;
type P = { params: Promise<{ lang: string; cat: string }> };
export const generateStaticParams = () => LANGS.flatMap(lang => Object.keys(CATS).map(cat => ({ lang, cat })));
export async function generateMetadata({ params }: P): Promise<Metadata> { const { lang, cat } = await params; if (!isLang(lang) || !CATS[cat]) return {}; const t = words(lang); return { title: catName(lang, cat), description: `${catName(lang, cat)}. ${t('siteDesc')}`, alternates: alternates(lang, `/c/${cat}`) }; }
export default async function Page({ params }: P) { const { lang, cat } = await params; if (!isLang(lang) || !CATS[cat]) notFound(); const t = words(lang); return <div className="page"><nav className="crumbs" aria-label={t('here')}><Link href={href(lang, '/shop')}>{t('shop')}</Link></nav><h1>{catName(lang, cat)}</h1><Browser key={cat} {...await floor(lang, cat)} /></div>; }
