import { SHOP } from '@/lib/live';
import { CHECKOUT } from '@/lib/site';
import { isLang } from '@/lib/words';
// Hands a message to the old shop's contact form. Closed until the site is live, so a preview never writes to anyone.
// A browser that has not loaded the page's script yet posts the plain form; it is sent back to the page, which then shows the answer.
export async function POST(req: Request) {
  const plain = req.headers.get('accept')?.includes('text/html'), r = await send(req); if (!plain) return r;
  const lang = new URL(req.headers.get('referer') ?? 'http://x/').pathname.split('/')[1]; return new Response(null, { status: 303, headers: { location: `${isLang(lang) && lang !== 'en' ? '/' + lang : ''}/contact#${r.ok ? 'sent' : 'not-sent'}` } });
}
async function send(req: Request) {
  if (!CHECKOUT) return Response.json({ detail: 'preview' }, { status: 503 }); const f = await req.formData().catch(() => null), get = (k: string, n: number) => String(f?.get(k) ?? '').trim().slice(0, n); if (!f) return Response.json({ detail: 'empty' }, { status: 400 });
  const lang = get('lang', 2), b = new URLSearchParams({ name: get('name', 100), email: get('email', 160), order_id: get('order_id', 60), message: get('message', 3000), website: get('website', 100) }); if (!b.get('name') || !b.get('email')?.includes('@') || !b.get('message')) return Response.json({ detail: 'incomplete' }, { status: 422 });
  const r = await fetch(`${SHOP}${isLang(lang) && lang !== 'en' ? '/' + lang : ''}/contact`, { method: 'POST', body: b, redirect: 'manual', headers: { 'user-agent': 'reefshops-web', 'x-forwarded-for': req.headers.get('x-forwarded-for') ?? '' }, signal: AbortSignal.timeout(15000) }).catch(() => null);
  return r && r.status < 400 ? Response.json({ ok: true }) : Response.json({ detail: 'not sent' }, { status: 502 });
}
