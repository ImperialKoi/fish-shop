import { liveProduct } from '@/lib/live';
import { bySlug } from '@/lib/catalogue';
import { CURRENCIES, type Currency } from '@/lib/words';
export async function GET(_: Request, { params }: { params: Promise<{ c: string; slug: string }> }) {
  const { c, slug } = await params; if (!CURRENCIES.includes(c as Currency) || !bySlug(slug)) return Response.json({ error: 'not found' }, { status: 404 });
  const p = await liveProduct(slug, c as Currency); return p ? Response.json(p, { headers: { 'cache-control': 'public, max-age=60' } }) : Response.json({ error: 'the shop did not answer' }, { status: 503 });
}
