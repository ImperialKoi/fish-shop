import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Prose, type Block } from '@/components/Prose';
import pages from '@/content/pages.json';
import { alternates } from '@/lib/seo';
import { isLang, LANGS, words } from '@/lib/words';
const KNOWN = ['about', 'shipping', 'returns', 'faq', 'privacy', 'terms'];
type P = { params: Promise<{ lang: string; page: string }> };
export const generateStaticParams = () => LANGS.flatMap(lang => KNOWN.map(page => ({ lang, page })));
const blocks = (lang: string, page: string) => (pages as unknown as Record<string, Record<string, Block[]>>)[lang][page];
export async function generateMetadata({ params }: P): Promise<Metadata> { const { lang, page } = await params; if (!isLang(lang) || !KNOWN.includes(page)) return {}; const b = blocks(lang, page); return { title: b[0][1].replace(/\.$/, ''), description: b.find(x => x[0] === 'p')?.[1].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace('@@', words(lang)('ourEmailForm')).slice(0, 200), alternates: alternates(lang, `/${page}`) }; }
export default async function Page({ params }: P) { const { lang, page } = await params; if (!isLang(lang) || !KNOWN.includes(page)) notFound(); return <article className="page prose text"><Prose blocks={blocks(lang, page)} form={words(lang)('ourEmailForm')} /></article>; }
