import type { Entry } from './rows';
// Search that forgives. It knows "skimer", "impellor" and "wave maker", and it treats HW303B, hw-303b and "hw 303 b" as the same model.
const strip = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ё/g, 'е');
export const modelKey = (s: string) => strip(s).replace(/[^a-z0-9а-я]/g, '');
const SAME: string[][] = [['impeller', 'rotor', 'propeller', 'impellor'], ['lamp', 'bulb', 'globe', 'light', 'tube'], ['gasket', 'seal', 'ring', 'oring', 'o-ring', 'washer'], ['buckle', 'clip', 'latch', 'clamp'], ['tray', 'basket', 'media'], ['shaft', 'axle', 'axis', 'spindle'], ['wavemaker', 'powerhead', 'circulation'], ['sponge', 'foam', 'pad', 'floss'], ['skimmer', 'fractionator'], ['sterilizer', 'steriliser', 'clarifier', 'uv'], ['quartz', 'sleeve'], ['hose', 'tube', 'tubing', 'pipe'], ['doser', 'dosing', 'peristaltic'], ['heater', 'heating'], ['feeder', 'autofeeder'], ['top-off', 'ato', 'float'], ['cover', 'lid'], ['valve', 'tap', 'quick-disconnect'], ['metal-halide', 'halide', 'hqi', 'mh'], ['фильтр', 'канистра'], ['ротор', 'импеллер', 'крыльчатка'], ['лампа', 'лампочка']];
const ALIAS = new Map<string, Set<string>>(); for (const g of SAME) for (const w of g) { const s = ALIAS.get(w) ?? new Set(); g.forEach(x => x !== w && s.add(x)); ALIAS.set(w, s); }

function near(a: string, b: string, max: number) {      // edits between two words, counting a swap of neighbours as one
  if (Math.abs(a.length - b.length) > max) return max + 1; let p: number[] = [], c = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; let low = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(c[j] + 1, n[j - 1] + 1, c[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p[j - 2] + 1); n.push(v); low = Math.min(low, v); } if (low > max) return max + 1; p = c; c = n; } return c[b.length];
}
type Doc = { e: Entry; models: string[]; words: Set<string>; name: string };
export function engine(list: Entry[]) {
  const docs: Doc[] = list.map(e => ({ e, models: e.models.map(modelKey), words: new Set(strip(e.words + ' ' + e.name).split(/[\s,;()/]+/).flatMap(w => { const k = w.replace(/^[^a-z0-9а-я]+|[^a-z0-9а-я]+$/g, ''); return k.includes('-') ? [k, ...k.split('-'), k.replace(/-/g, '')] : [k]; }).filter(Boolean)), name: strip(e.name) })), vocab = new Set(docs.flatMap(d => [...d.words]).filter(w => w.length > 3 && !/\d/.test(w)));
  const tokens = (q: string) => {
    let s = strip(q).replace(/[“”"'’]/g, ' '); s = s.replace(/\b([a-z]{1,4})[\s-]+(\d[\da-z]*)\b/g, '$1$2').replace(/(\d)\s+([ab])\b/g, '$1$2'); let t = s.split(/[\s,;()/]+/).map(w => w.replace(/^-+|-+$/g, '')).filter(w => w && !['for', 'the', 'and', 'a', 'of', 'pour', 'de', 'le', 'la', 'para', 'el', 'для', 'и'].includes(w));
    for (let i = 0; i < t.length - 1; i++) if (!/\d/.test(t[i] + t[i + 1]) && vocab.has(t[i] + t[i + 1]) && !(vocab.has(t[i]) && vocab.has(t[i + 1]) && t[i].length > 4)) t = [...t.slice(0, i), t[i] + t[i + 1], ...t.slice(i + 2)]; return t;
  };
  const score = (d: Doc, t: string) => {
    if (/\d/.test(t)) { const k = modelKey(t); let s = 0; for (const m of d.models) s = Math.max(s, m === k ? 100 : k.length > 2 && m.startsWith(k) ? 74 : m.length > 4 && k.startsWith(m) && /^[a-z]$/.test(k.slice(m.length)) ? 62 : /^\d{3,}[a-z]?$/.test(k) && m.replace(/^[a-zа-я]+/, '').startsWith(k) ? 58 : 0); if (s) return s; if (d.words.has(t) || d.words.has(k)) return 34; return k.length > 3 && [...d.words].some(w => /\d/.test(w) && modelKey(w).startsWith(k)) ? 22 : 0; }
    if (d.words.has(t)) return d.name.includes(t) ? 42 : 24; if (t.length > 2) for (const w of d.words) if (w.startsWith(t)) return d.name.includes(t) ? 32 : 16; for (const a of ALIAS.get(t) ?? []) if (d.words.has(a)) return d.name.includes(a) ? 26 : 12; return 0;
  };
  return (q: string, max = 400) => {
    const t = tokens(q); if (!t.length) return []; const fixed = t.map(w => { if (/\d/.test(w) || w.length < 4 || vocab.has(w) || ALIAS.has(w) || [...vocab].some(v => v.startsWith(w))) return w; const lim = w.length > 6 ? 2 : 1; let best = '', bd = lim + 1; for (const v of [...vocab, ...ALIAS.keys()]) { const d = near(w, v, lim); if (d < bd) { bd = d; best = v; } } return best || w; });
    const all = docs.map(d => { const s = fixed.map(w => score(d, w)); return { e: d.e, hit: s.filter(Boolean).length, s: s.reduce((a, b) => a + b, 0) }; }), full = all.filter(x => x.hit === fixed.length), use = full.length ? full : fixed.length > 1 ? all.filter(x => x.hit >= Math.ceil(fixed.length / 2) && x.hit > 0) : [];
    return use.sort((a, b) => b.s - a.s || a.e.rank - b.e.rank).slice(0, max).map(x => x.e);
  };
}
