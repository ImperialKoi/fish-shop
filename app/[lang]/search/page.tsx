import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SearchPage } from '@/components/SearchPage';
import tongue from '@/gen/tongue.json';
import { MACHINES, searchIndex } from '@/lib/catalogue';
import { priceBook } from '@/lib/live';
import { engine } from '@/lib/search';
import { href, isLang, LANGS, pick, words } from '@/lib/words';
type P = { params: Promise<{ lang: string }>; searchParams: Promise<{ q?: string | string[] }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { lang } = await params; return isLang(lang) ? { title: words(lang)('search'), robots: { index: false } } : {}; }
export default async function Page({ params, searchParams }: P) {
  const { lang } = await params, s = (await searchParams).q, q = (Array.isArray(s) ? s[0] : s ?? '').trim().slice(0, 80); if (!isLang(lang)) notFound();
  const first = q ? engine(searchIndex(lang, await priceBook()))(q, 60).map(({ words: _, ...r }) => r) : [];
  return <div className="page"><h1>{words(lang)('search')}</h1><SearchPage lang={lang} first={first} q0={q} machines={Object.entries(MACHINES).map(([id, m]) => ({ title: tongue[m.title][LANGS.indexOf(lang)], href: href(lang, `/manual/${id}`) }))} w={pick(lang, 'takenApart', 'search', 'searchHint', 'noResults', 'writeUs', 'from', 'addShort', 'added', 'choose')} /></div>;
}
