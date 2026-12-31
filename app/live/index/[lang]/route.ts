import { searchIndex } from '@/lib/catalogue';
import { priceBook } from '@/lib/live';
import { isLang, LANGS } from '@/lib/words';
export const revalidate = 600;
export const generateStaticParams = () => LANGS.map(lang => ({ lang }));
export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) { const { lang } = await params; return isLang(lang) ? Response.json(searchIndex(lang, await priceBook()), { headers: { 'cache-control': 'public, max-age=300, stale-while-revalidate=3600' } }) : Response.json([], { status: 404 }); }
