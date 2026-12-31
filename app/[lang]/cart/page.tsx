import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CartPage } from '@/components/CartPage';
import { ALL, nameOf } from '@/lib/catalogue';
import { paypalId } from '@/lib/live';
import { CHECKOUT } from '@/lib/site';
import { isLang, pick, words } from '@/lib/words';
export const revalidate = 3600;
type P = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { lang } = await params; return isLang(lang) ? { title: words(lang)('cart'), robots: { index: false } } : {}; }
export default async function Page({ params }: P) {
  const { lang } = await params; if (!isLang(lang)) notFound();
  return <div className="page"><h1>{words(lang)('cart')}</h1><CartPage lang={lang} names={Object.fromEntries(ALL.map(p => [p.slug, nameOf(p, lang)]))} paypal={CHECKOUT ? await paypalId() : null} w={pick(lang, 'emptyCart', 'goShop', 'remove', 'subtotal', 'shipping', 'total', 'free', 'loading', 'cartError', 'retry', 'updated', 'preview', 'payNote', 'payError', 'payLoad', 'qty', 'less', 'more', 'duties')} /></div>;
}
