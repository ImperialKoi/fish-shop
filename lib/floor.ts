import 'server-only';
import { CAT_ORDER, rows } from './catalogue';
import { priceBook } from './live';
import { catName, pick, type Lang } from './words';
/** What the shop page and every category page need. */
export async function floor(lang: Lang, cat: string | null) {
  return { rows: rows(lang, await priceBook(), p => !cat || p.cat === cat), cats: CAT_ORDER.map(([id, n]) => ({ id, n, name: catName(lang, id) })), cat, lang, w: pick(lang, 'category', 'brand', 'sort', 'sortShop', 'sortLow', 'sortHigh', 'sortName', 'filters', 'clear', 'showAll', 'showFewer', 'modelFilter', 'nothing', 'from', 'addShort', 'added', 'choose') };
}
