import { cookies } from 'next/headers';
import { quote, type CartLine } from '@/lib/live';
import { CURRENCIES, type Currency } from '@/lib/words';
// Asks the shop what a cart costs. It cannot place an order.
export async function POST(req: Request) {
  const d = await req.json().catch(() => null), items: CartLine[] = Array.isArray(d?.items) ? d.items.slice(0, 100).map((x: Record<string, unknown>) => ({ product_id: Number(x.product_id), variant_id: x.variant_id == null ? null : Number(x.variant_id), qty: Math.max(1, Math.min(99, Math.floor(Number(x.qty)) || 1)) })).filter((x: CartLine) => Number.isInteger(x.product_id) && x.product_id > 0 && (x.variant_id === null || Number.isInteger(x.variant_id))) : [];
  if (!items.length) return Response.json({ detail: 'empty cart' }, { status: 400 });
  const c = (await cookies()).get('currency')?.value, r = await quote(items, CURRENCIES.includes(c as Currency) ? (c as Currency) : 'USD').catch(() => null);
  return !r ? Response.json({ detail: 'the shop did not answer' }, { status: 502 }) : r.ok ? Response.json(r.quote) : Response.json({ detail: r.detail }, { status: 422 });
}
