import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Browser } from '@/components/Browser';
import { floor } from '@/lib/floor';
import { alternates } from '@/lib/seo';
import { isLang, words } from '@/lib/words';
export const revalidate = 600;
type P = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { lang } = await params; if (!isLang(lang)) return {}; const t = words(lang); return { title: t('shop'), description: t('siteDesc'), alternates: alternates(lang, '/shop') }; }
export default async function Page({ params }: P) { const { lang } = await params; if (!isLang(lang)) notFound(); const t = words(lang); return <div className="page"><h1>{t('everything')}</h1><Browser {...await floor(lang, null)} /></div>; }
