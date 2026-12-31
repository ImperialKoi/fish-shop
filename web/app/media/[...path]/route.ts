import { SHOP } from '@/lib/live';
// Product photos, at the addresses they have always had. The old shop sends them without saying they are pictures; this puts that right.
const TYPE: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', avif: 'image/avif' };
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const p = (await params).path, type = TYPE[p.at(-1)!.split('.').pop()!.toLowerCase()]; if (!type || p.some(x => x === '..' || x.includes('/'))) return new Response('Not found', { status: 404 });
  const r = await fetch(`${SHOP}/media/${p.map(encodeURIComponent).join('/')}`, { headers: { 'user-agent': 'reefshops-web' }, signal: AbortSignal.timeout(15000), cache: 'no-store' }).catch(() => null);
  return r?.ok ? new Response(r.body, { headers: { 'content-type': type, 'cache-control': 'public, max-age=2592000' } }) : new Response('Not found', { status: r?.status === 404 ? 404 : 502 });
}
