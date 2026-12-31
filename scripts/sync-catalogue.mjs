// Reads the public pages of the running shop and writes what the new site shows about each product: words, options and pictures.
// Prices and stock are left out on purpose. The site asks the shop for those while it runs (lib/live.ts).
//   node scripts/sync-catalogue.mjs                 fetch everything from SHOP_ORIGIN (default https://reefshops.com)
//   node scripts/sync-catalogue.mjs --from <dir>    use pages saved earlier: <dir>/pages/*.html and <dir>/i18n/<lang>__*.html
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), C = path.join(root, 'content'), from = process.argv.includes('--from') ? process.argv[process.argv.indexOf('--from') + 1] : null, ORIGIN = process.env.SHOP_ORIGIN || 'https://reefshops.com';
const LANGS = ['en', 'fr', 'es', 'ru'], STATIC = ['about', 'shipping', 'returns', 'faq', 'contact', 'privacy', 'terms'];
const ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }, U = s => s.replace(/&(#?\w+);/g, (m, k) => ent[k] ?? (/^#x/i.test(k) ? String.fromCodePoint(parseInt(k.slice(2), 16)) : /^#/.test(k) ? String.fromCodePoint(+k.slice(1)) : m)), flat = s => U(s).replace(/\s+/g, ' ').trim(), one = (t, r) => { const m = t.match(r); return m ? U(m[1]).trim() : null; };

const cache = new Map();
async function page(lang, p) {
  if (from) { const f = p.replace(/^\//, '').replaceAll('/', '__') || 'home', file = lang === 'en' ? `${from}/pages/${f}.html` : `${from}/i18n/${lang}__${f}.html`; return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null; }
  const url = ORIGIN + (lang === 'en' ? '' : '/' + lang) + p; if (!cache.has(url)) cache.set(url, fetch(url).then(r => r.ok ? r.text() : null)); return cache.get(url);
}
async function each(list, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; await f(list[k], k); } })); }

export function parseProduct(t) {
  const media = t.match(/<div class="product-media">([\s\S]*?)<div class="details">/)?.[1] ?? '';
  return {
    id: +(one(t, /product_id:\s*(\d+)/) ?? one(t, /ReefShopCart\.add\((\d+)/) ?? 0), title: flat(t.match(/<h1>([\s\S]*?)<\/h1>/)?.[1] ?? ''), cat: one(t, /<nav class="breadcrumbs"[\s\S]*?href="[^"]*\/c\/([^"]+)"/), desc: one(t, /<p class="desc">([\s\S]*?)<\/p>/) ?? '',
    specs: [...t.matchAll(/<th scope="row">([\s\S]*?)<\/th><td>([\s\S]*?)<\/td>/g)].map(m => [flat(m[1]), flat(m[2])]), images: [...new Set([...media.matchAll(/(\/media\/(?!thumbs)[^"' ]+\.(?:webp|jpg|png))/g)].map(m => m[1]))],
    variants: [...t.matchAll(/<option value="(\d+)"\s+data-price="[^"]*"\s+data-stock="\d+"[^>]*>([\s\S]*?)<\/option>/g)].map(m => ({ id: +m[1], label: flat(m[2]).replace(/\s+—\s+[^—]*$/, '') })),
  };
}

// Sentences that promise a dispatch day differ from the shipping policy, so they are dropped. The page states the policy itself.
const DISPATCH = /next (working|business) day|workshop|jour ouvr\w+ suivant|lendemain ouvr|atelier|siguiente d[ií]a (h[aá]bil|laborable)|d[ií]a (h[aá]bil|laborable) siguiente|taller|следующ\w+ рабоч\w+ д|мастерск/i;
// The rotor pages said both "fits A and B" and "A and B differ". Until the owner settles it, the new site says neither.
const AB = /\bA (and|et|y|и) B\b|\bA and B versions|versions A et B|versiones A y B|верси\w+ A и B|А и В|A и B/i, AB_SLUGS = /hw30[234]a-hw30[234]b/;
const clean = (d, slug) => d.split(/\n\s*\n|\n/).map(p => p.split(/(?<=[.!?])\s+/).filter(s => !DISPATCH.test(s) && !(AB_SLUGS.test(slug) && AB.test(s))).join(' ').trim()).filter(Boolean);
const EBAY = /Meters & Controllers|Filter Media & Accessories|Other Fish & Aquarium|Fish Pond Supplies|Other Sensors|^PCS/i;

// ---- names: content/names.txt starts each line with a number (place in the snapshot's sorted slugs) or, for a newer product, with its slug
const types = Object.fromEntries(fs.readFileSync(C + '/types.tsv', 'utf8').trim().split('\n').map(l => { const [k, en, fr, es, ru, tag] = l.split('\t'); return [k, { en, fr, es, ru, ...(tag ? { uv: true } : {}) }]; }));
const old = JSON.parse(fs.readFileSync(path.join(root, '../data/catalogue-2026-12-30.json'))).products.map(p => p.slug).sort(), named = Object.fromEntries(fs.readFileSync(C + '/names.txt', 'utf8').trim().split('\n').map(l => { const [i, type, detail, brand, models, pack] = l.split('|'); return [/^\d+$/.test(i) ? old[+i] : i, { type, detail, brand: brand ? brand.split(',') : [], models: spread(models), pack: +pack || 1 }]; }));
function spread(s) { return s ? s.split(' ').flatMap(w => { const m = w.match(/^([A-Z]+)-(.+,.+)$/); return m ? m[2].split(',').map(x => `${m[1]}-${x}`) : [w.replaceAll('_', ' ')]; }) : []; }

// Models in the listing's own "Fits:" line, taken only where a brand stands right before the number ("SUNSUN HW-303B"), so sizes and sockets are never mistaken for machines.
const BRANDS = [...new Set([...Object.values(named).flatMap(n => n.brand), 'AQUATOP', 'AquaTop', 'Marineland', 'Fluval', 'Eheim', 'EHEIM', 'JEBO', 'Aqua Medic', 'Coralife', 'TMC', 'Hydor', 'Resun', 'Boyu', 'Tunze', 'GRECH', 'Penn Plax', 'Cascade'])].map(b => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), FITS = new RegExp(`(?:${BRANDS})\\s+((?:[A-Z][A-Za-z]{0,5}-)?[A-Z]{0,5}-?\\d[A-Za-z0-9]*(?:-[A-Z0-9]+)*(?:\\s*/\\s*[A-Z]{1,5}-?\\d[A-Za-z0-9-]*)*)`, 'gi');
const fitted = (desc, models) => { const line = desc.join(' ').match(/\bFits:\s*(.+?)\.(?:\s|$)(?!\d)/)?.[1]; if (!line) return []; const key = m => m.toUpperCase().replace(/[^A-Z0-9]/g, ''), have = new Set(models.map(key)), out = []; for (const [, m] of line.matchAll(FITS)) for (const x of m.split(/\s*\/\s*/)) { if (/^\d+(W|K|V|MM|L)?$/i.test(x) || !/[A-Z]/i.test(x) || have.has(key(x))) continue; have.add(key(x)); out.push(x); } return out; };
let slugs = old;
if (!from) { const xml = await (await fetch(ORIGIN + '/sitemap.xml')).text(); slugs = [...new Set([...xml.matchAll(/<loc>[^<]*\/products\/([^<]+)<\/loc>/g)].map(m => m[1]))].filter(s => !s.includes('/')).sort(); }
const out = [], tr = { fr: {}, es: {}, ru: {} }, doubt = [], TRY = process.argv.includes('--try'); if (TRY) slugs = slugs.slice(0, 2);      // --try reads two products and saves nothing
await each(slugs, 5, async slug => {
  const t = await page('en', '/products/' + slug); if (!t) return doubt.push(`${slug}: page missing`); const p = parseProduct(t), n = named[slug] ?? { type: null, detail: '', brand: [], models: [], pack: 1 };
  // every model named must be found in the listing itself
  const hay = (p.title + ' ' + p.desc + ' ' + p.specs.flat().join(' ') + ' ' + p.variants.map(v => v.label).join(' ')).toUpperCase().replace(/[-\s/]/g, ''); for (const m of n.models) { const num = m.toUpperCase().replace(/[-\s/]/g, ''), tail = num.replace(/^[A-Z]+(?=\d)/, ''); if (!hay.includes(num) && !hay.includes(tail) && !(/[AB]$/.test(tail) && hay.includes(tail.slice(0, -1)))) doubt.push(`${slug}: model ${m} is not in the listing`); }
  out.push({ slug, id: p.id, ...n, title: p.title, cat: p.cat, images: p.images, desc: clean(p.desc, slug), fits: fitted(clean(p.desc, slug), n.models), specs: p.specs.filter(([k, v]) => !/^(shipping|condition|options)$/i.test(k) && !(/^compat/i.test(k))), variants: p.variants });
  for (const l of ['fr', 'es', 'ru']) { const h = await page(l, '/products/' + slug); if (!h) { doubt.push(`${l} ${slug}: page missing`); continue; } const q = parseProduct(h); tr[l][slug] = { title: q.title, desc: clean(q.desc, slug), ...(q.specs.length ? { specs: q.specs.slice(p.specs.findIndex(([k]) => !/^(shipping|condition|options|compat)/i.test(k)) < 0 ? 99 : 0).filter((_, i) => p.specs[i] && !/^(shipping|condition|options|compat)/i.test(p.specs[i][0])) } : {}), ...(q.variants.length ? { variants: q.variants.map(v => v.label) } : {}) }; }
});
out.sort((a, b) => a.slug < b.slug ? -1 : 1);

// ---- the plain pages, with the owner's address taken out: contact goes through the form
const pages = {}; const FIX = { es: [['cuando el pedido salga del estudio', 'cuando se envíe el pedido'], ['Enviamos desde nuestro estudio a', 'Enviamos a'], ['(comienza con el correo electrónico de confirmación)', '(está en el correo de confirmación)']], fr: [['lorsque la commande quittera le studio', 'lorsque la commande sera expédiée'], ['Nous expédions depuis notre studio vers', 'Nous expédions vers'], ['Devis de livraison', 'Délais de livraison'], ["(il commence par l'e-mail de confirmation)", "(il figure dans l'e-mail de confirmation)"], ['sans incertitude', 'sans devinettes']], en: [['Every listing names the models and part numbers it fits in the title and the compatibility table.', 'Listings name the models and part numbers they are for.'], [' when the order leaves the studio', ' when the order ships'], ['We ship from our studio to most countries', 'We ship to most countries'], ['(it starts with the confirmation email)', '(it is in your confirmation email)'], ['Every listing names the models and part numbers we have confirmed', 'Listings name the models and part numbers we have confirmed']] };
for (const l of LANGS) { pages[l] = {}; for (const s of STATIC) {
  const h = await page(l, '/' + s); if (!h) { doubt.push(`${l} /${s}: missing`); continue; } let m = h.match(/<main id="main">([\s\S]*?)<\/main>/)[1].replace(/<(script|style|form|svg|nav)[\s\S]*?<\/\1>/g, '').replace(/<p class="eyebrow">[\s\S]*?<\/p>/, '');
  const contact = (l === 'en' ? '' : '/' + l) + '/contact'; m = m.replace(/<a[^>]*href="mailto:[^"]*"[^>]*>[\s\S]*?<\/a>/g, `<a href="${contact}">@@</a>`).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '@@');
  const blocks = []; for (const [, tag, body] of m.matchAll(/<(h1|h2|h3|p|li|summary|dt|dd)\b[^>]*>([\s\S]*?)<\/\1>/g)) { let x = body.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_, u, y) => `[${flat(y.replace(/<[^>]+>/g, ''))}](${u})`).replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, ''); x = flat(x); for (const [a, b] of FIX[l] ?? []) x = x.replace(a, b); if (x) blocks.push([tag === 'summary' || tag === 'dt' ? 'h2' : tag === 'dd' ? 'p' : tag, x]); }
  pages[l][s] = blocks; } }
if (TRY) { console.log(JSON.stringify({ products: out, fr: tr.fr, pages: Object.fromEntries(Object.entries(pages).map(([l, p]) => [l, Object.keys(p).length])), doubt }, null, 1)); process.exit(0); }
const save = (f, d) => fs.writeFileSync(path.join(C, f), JSON.stringify(d)); save('products.json', out); for (const l of ['fr', 'es', 'ru']) save(`products.${l}.json`, tr[l]); save('pages.json', pages); save('types.json', types);
console.log(`${out.length} products, ${out.filter(p => p.type).length} with short names, ${out.reduce((n, p) => n + p.variants.length, 0)} options`); for (const f of ['products.json', 'products.fr.json', 'products.es.json', 'products.ru.json', 'pages.json']) console.log(f, Math.round(fs.statSync(path.join(C, f)).size / 1024) + ' KB');
console.log(doubt.length ? `CHECK ${doubt.length}:\n` + doubt.slice(0, 40).join('\n') : 'Every model number is backed by its listing.'); if (/[\w.+-]+@[\w-]+\.\w/.test(JSON.stringify([out, tr, pages]))) console.log('WARNING: an email address is still in the content');
