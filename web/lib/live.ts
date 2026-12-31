import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import { unstable_cache } from 'next/cache';
import type { Currency } from './words';

// The only file that talks to the old shop. Prices and stock always come from here, never from a file in this project.
// When the database can be reached directly, rewrite these four functions and nothing else has to change.
export const SHOP = (process.env.SHOP_ORIGIN || 'https://reefshops.com').replace(/\/$/, '');
export type Money = { text: string; n: number; from: boolean; rank: number };
export type Book = Record<string, Money>;
export type LiveVariant = { id: number; label: string; price: string; n: number; stock: number };
export type LiveProduct = { id: number; price: string; n: number; stock: number; variants: LiveVariant[] };
export type CartLine = { product_id: number; variant_id: number | null; qty: number };
export type Quote = { items: { product_id: number; variant_id: number | null; qty: number; product_slug: string; name: string; image_url: string | null; thumb_url: string | null; variant_label: string | null; unit_price: string; line_total: string; stock: number }[]; subtotal: string; shipping: string; total: string; shipping_note?: string; notices?: unknown[] };

const plain = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export const amount = (s: string) => parseFloat(s.replace(/[^\d.,]/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.')) || 0;
async function get(p: string, currency: string) {
  const r = await fetch(SHOP + p, { headers: { cookie: `currency=${currency}`, 'user-agent': 'reefshops-web' }, cache: 'no-store', signal: AbortSignal.timeout(12000) });
  if (r.status === 404) return null; if (!r.ok) throw new Error(`shop answered ${r.status} for ${p}`); return r.text();
}

async function readBook(currency: Currency): Promise<Book> {
  const book: Book = {}; let rank = 0;
  const read = (html: string) => { for (const m of html.matchAll(/<a class="card" href="[^"]*\/products\/([^"]+)">([\s\S]*?)<\/a>/g)) { const p = m[2].match(/<span class="price">([\s\S]*?)<\/span>/); if (!p) continue; const t = plain(p[1]), text = t.replace(/^from\s+/i, ''); book[m[1]] = { text, n: amount(text), from: text !== t, rank: rank++ }; } };
  const first = (await get('/?page=1', currency)) ?? '', total = +(first.match(/of (\d+) products/)?.[1] ?? 24), rest = Array.from({ length: Math.ceil(total / 24) - 1 }, (_, i) => i + 2), pages: string[] = [];
  read(first); for (let i = 0; i < rest.length; i += 5) pages.push(...(await Promise.all(rest.slice(i, i + 5).map(async n => (await get(`/?page=${n}`, currency)) ?? ''))));
  pages.forEach(read); if (Object.keys(book).length < total * .9) throw new Error(`price list is short: ${Object.keys(book).length} of ${total}`); return book;
}
// If the shop is unreachable, the last good list is used, so a hiccup does not empty the shelves.
const DIR = path.join(process.cwd(), '.cache'), last = new Map<string, Book>(), file = (c: string) => path.join(DIR, `${new URL(SHOP).host.replace(/\W/g, '-')}-${c}.json`);
const book = unstable_cache(async (c: Currency) => { const b = await readBook(c); last.set(c, b); await fs.mkdir(DIR, { recursive: true }).then(() => fs.writeFile(file(c), JSON.stringify(b))).catch(() => {}); return b; }, ['book-1'], { revalidate: 600, tags: ['prices'] });
export async function priceBook(c: Currency = 'USD'): Promise<Book> {
  try { return await book(c); } catch (e) { console.error('Price list:', (e as Error).message); if (last.has(c)) return last.get(c)!; try { return JSON.parse(await fs.readFile(file(c), 'utf8')); } catch { return {}; } }
}

const product = unstable_cache(async (slug: string, c: Currency): Promise<LiveProduct | null> => {
  const h = await get(`/products/${encodeURIComponent(slug)}`, c); if (!h) return null; const id = +(h.match(/ReefShopCart\.add\((\d+)/)?.[1] ?? h.match(/product_id:\s*(\d+)/)?.[1] ?? 0); if (!id) return null;
  const variants = [...h.matchAll(/<option value="(\d+)"\s+data-price="([^"]*)"\s+data-stock="(\d+)"[^>]*>([\s\S]*?)<\/option>/g)].map(m => ({ id: +m[1], price: plain(m[2]), n: amount(m[2]), stock: +m[3], label: plain(m[4]).replace(/\s+—\s+[^—]*$/, '') }));
  const price = plain(h.match(/id="product-price">([\s\S]*?)<\/p>/)?.[1] ?? '').replace(/^from\s+/i, ''); return { id, price, n: amount(price), stock: +(h.match(/data-stock="(\d+)"/)?.[1] ?? 0), variants };
}, ['product-1'], { revalidate: 300, tags: ['prices'] });
export async function liveProduct(slug: string, c: Currency = 'USD') { try { return await product(slug, c); } catch (e) { console.error('Product:', (e as Error).message); return null; } }

/** A price quote for a cart. It places no order. */
export async function quote(items: CartLine[], c: Currency): Promise<{ ok: true; quote: Quote } | { ok: false; detail: string }> {
  const r = await fetch(`${SHOP}/api/cart`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: `currency=${c}`, 'user-agent': 'reefshops-web' }, body: JSON.stringify({ items }), cache: 'no-store', signal: AbortSignal.timeout(12000) });
  const d = await r.json().catch(() => ({})); return r.ok ? { ok: true, quote: d } : { ok: false, detail: typeof d.detail === 'string' ? d.detail : `HTTP ${r.status}` };
}

/** What the old shop's order page says, as plain blocks of text. */
export async function trackOrder(id: string, lang: string) {
  const h = await get(`${lang === 'en' ? '' : '/' + lang}/track?order_id=${encodeURIComponent(id)}`, 'USD').catch(() => null); if (!h) return null;
  const main = (h.match(/<main id="main">([\s\S]*?)<\/main>/)?.[1] ?? '').replace(/<(script|style|form|svg)[\s\S]*?<\/\1>/g, ''); return [...main.matchAll(/<(h2|h3|p|li|dt|dd|td|th)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(m => [m[1], plain(m[2])] as [string, string]).filter(b => b[1]);
}
/** The PayPal key the old shop shows to every visitor. Read from there, so it is never stored here. */
export const paypalId = unstable_cache(async () => (await get('/cart', 'USD'))?.match(/paypal\.com\/sdk\/js\?client-id=([\w-]+)/)?.[1] ?? null, ['paypal-1'], { revalidate: 3600 });
