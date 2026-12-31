import { priceBook } from '@/lib/live';
import { CURRENCIES, type Currency } from '@/lib/words';
export const revalidate = 600;
export async function GET(_: Request, { params }: { params: Promise<{ c: string }> }) {
  const { c } = await params; if (!CURRENCIES.includes(c as Currency)) return Response.json({ error: 'unknown currency' }, { status: 404 });
  const b = await priceBook(c as Currency); return Response.json(b, { status: Object.keys(b).length ? 200 : 503, headers: { 'cache-control': 'public, max-age=120, stale-while-revalidate=600' } });
}
