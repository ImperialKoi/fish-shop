import 'server-only';
import products from '@/content/products.json';
import fr from '@/content/products.fr.json';
import es from '@/content/products.es.json';
import ru from '@/content/products.ru.json';
import types from '@/content/types.json';
import machines from '@/gen/machines.json';
import { catName, LANGS, type Lang } from './words';
import type { Book } from './live';
import type { Row } from './rows';

// Words, options and pictures of each product. No prices and no stock: those are asked for while the site runs (live.ts).
export type Product = { slug: string; id: number; type: string | null; detail: string; brand: string[]; models: string[]; fits: string[]; pack: number; title: string; cat: string; images: string[]; desc: string[]; specs: [string, string][]; variants: { id: number; label: string }[] };
type Tr = { title: string; desc: string[]; specs?: [string, string][]; variants?: string[] };
export type MachineId = keyof typeof machines;
export const ALL = products as unknown as Product[];
const BY = new Map(ALL.map(p => [p.slug, p])), TR: Record<string, Record<string, Tr>> = { fr: fr as unknown as Record<string, Tr>, es: es as unknown as Record<string, Tr>, ru: ru as unknown as Record<string, Tr> }, TYPES = types as Record<string, Record<Lang, string> & { uv?: boolean }>;
export const bySlug = (s: string) => BY.get(s);
export const MACHINES = machines as unknown as Record<string, { title: string; camera: { turn: number; tilt: number }; size: number[]; complete: string[]; safety: { say: string } | null; symptoms: { say: string; parts: string[]; because: string }[]; parts: { id: string; label: string; order: number; group: string | null; products: string[]; note: string | null }[] }>;

export const typeName = (p: Product, lang: Lang) => (p.type && TYPES[p.type]?.[lang]) || null;
export const isUv = (p: Product) => !!(p.type && TYPES[p.type]?.uv);
/** A short name a person would use: "UV-C lamp, 9 W, G23". The seller's long title stays on the product page. */
export const nameOf = (p: Product, lang: Lang) => { const t = typeName(p, lang); return t ? [t + (p.pack > 1 ? ` ×${p.pack}` : ''), p.detail].filter(Boolean).join(', ') : textOf(p, lang).title; };
export const textOf = (p: Product, lang: Lang) => { const t = TR[lang]?.[p.slug]; return { title: t?.title || p.title, desc: t?.desc?.length ? t.desc : p.desc, specs: t?.specs?.length ? t.specs : p.specs, variants: p.variants.map((v, i) => ({ id: v.id, label: (t?.variants?.[i] || v.label).replace(/\b[a-z]{2,4}\d+[a-z]*\b/g, m => m.toUpperCase()) })) }; };
export const CAT_ORDER = [...new Set(ALL.map(p => p.cat))].map(c => [c, ALL.filter(p => p.cat === c).length] as const).sort((a, b) => b[1] - a[1]);

export const rowOf = (p: Product, lang: Lang, book: Book): Row => { const m = book[p.slug]; return { slug: p.slug, id: p.id, name: nameOf(p, lang), brand: p.brand[0] ?? '', models: p.models.length ? p.models : p.fits, cat: p.cat, catName: catName(lang, p.cat), img: p.images[0] ?? null, price: m?.text ?? null, from: m?.from ?? false, n: m?.n ?? 0, rank: m?.rank ?? 9999, opts: p.variants.length }; };
export const rows = (lang: Lang, book: Book, keep: (p: Product) => boolean = () => true) => ALL.filter(p => keep(p) && (book[p.slug] || !Object.keys(book).length)).map(p => rowOf(p, lang, book)).sort((a, b) => a.rank - b.rank);

/** Where a product sits in the machines we have drawn. */
export const placesOf = (slug: string) => Object.entries(MACHINES).flatMap(([id, m]) => m.parts.filter(q => q.products.includes(slug)).slice(0, 1).map(q => ({ machine: id, title: m.title, part: q.id, label: q.label })));
/** Other parts drawn in the same machine, then products of the same kind. */
export function relatives(p: Product) {
  const place = placesOf(p.slug)[0], same = place ? [...new Set(MACHINES[place.machine].parts.flatMap(q => q.products.slice(0, 1)))].filter(s => s !== p.slug) : [], models = new Set([...p.models, ...p.fits]);
  const near = ALL.filter(q => q.slug !== p.slug && !same.includes(q.slug)).map(q => ({ q, s: Math.min(6, [...q.models, ...q.fits].filter(m => models.has(m)).length * 2) + (q.type === p.type ? 3 : 0) + (q.cat === p.cat ? 1 : 0) })).filter(x => x.s > 1).sort((a, b) => b.s - a.s).map(x => x.q);
  return { machine: place ?? null, same: same.map(s => BY.get(s)!).filter(Boolean), near };
}

/** Everything the search box needs, small enough to send to a phone. */
export const searchIndex = (lang: Lang, book: Book) => ALL.filter(p => book[p.slug] || !Object.keys(book).length).map(p => { const r = rowOf(p, lang, book), t = textOf(p, lang); return { ...r, models: [...p.models, ...p.fits], words: [...new Set([typeName(p, 'en'), typeName(p, lang), p.title, lang === 'en' ? '' : t.title, p.detail, ...p.brand, catName('en', p.cat), catName(lang, p.cat), ...p.variants.map(v => v.label)].join(' ').toLowerCase().split(/[\s,;()/]+/))].filter(w => w.length > 1).join(' ') }; });
void LANGS;
