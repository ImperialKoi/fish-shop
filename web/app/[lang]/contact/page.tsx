import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContactForm } from '@/components/ContactForm';
import { Prose, type Block } from '@/components/Prose';
import pages from '@/content/pages.json';
import { alternates } from '@/lib/seo';
import { CHECKOUT } from '@/lib/site';
import { isLang, pick, words } from '@/lib/words';
type P = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { lang } = await params; return isLang(lang) ? { title: words(lang)('contact'), alternates: alternates(lang, '/contact') } : {}; }
export default async function Page({ params }: P) {
  const { lang } = await params; if (!isLang(lang)) notFound(); const all = (pages as unknown as Record<string, Record<string, Block[]>>)[lang].contact, cut = all.map((b, i) => (b[0] === 'h2' ? i : -1)).filter(i => i > 0), before = all.slice(cut[0], cut[1]), after = all.slice(cut[2]), form = words(lang)('ourEmailForm');
  return <div className="page"><h1>{all[0][1]}</h1><div className="desk"><ContactForm lang={lang} on={CHECKOUT} w={pick(lang, 'name', 'email', 'orderNo', 'message', 'send', 'sent', 'sendFail', 'sendPreview')} /><div className="prose text"><Prose blocks={[...before, ...after]} form={form} /></div></div></div>;
}
