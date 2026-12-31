'use client';
import { useSyncExternalStore } from 'react';
// The same key and shape as the old shop, so a cart filled there is still here after the switch, and the other way round.
export type Line = { product_id: number; variant_id: number | null; qty: number };
const KEY = 'reefshops_cart_v1', MAX = 99, NONE: Line[] = [];
let raw: string | null = null, now: Line[] = NONE;
function read(): Line[] {
  let s: string | null = null; try { s = localStorage.getItem(KEY); } catch { return NONE; } if (s === raw) return now; raw = s;
  try { const d = JSON.parse(s || '[]'); now = Array.isArray(d) ? d.filter(x => x && Number(x.product_id) > 0 && Number(x.qty) > 0).map(x => ({ product_id: Number(x.product_id), variant_id: x.variant_id == null ? null : Number(x.variant_id), qty: Math.max(1, Math.min(MAX, parseInt(x.qty, 10) || 1)) })) : NONE; } catch { now = NONE; } return now;
}
const subs = new Set<() => void>(), tell = () => subs.forEach(f => f());
if (typeof window !== 'undefined') window.addEventListener('storage', e => { if (e.key === KEY || e.key === null) tell(); });
export function write(items: Line[]) { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private window: the cart lasts until the tab closes */ raw = JSON.stringify(items); now = items; } tell(); }
const same = (a: Line, p: number, v: number | null) => a.product_id === p && a.variant_id === v;
export function add(p: number, v: number | null, qty = 1) { const l = read().map(x => ({ ...x })), f = l.find(x => same(x, p, v)); if (f) f.qty = Math.min(MAX, f.qty + qty); else l.push({ product_id: p, variant_id: v, qty: Math.min(MAX, Math.max(1, qty)) }); write(l); }
export const setQty = (p: number, v: number | null, qty: number) => write(read().map(x => (same(x, p, v) ? { ...x, qty: Math.max(0, Math.min(MAX, qty)) } : x)).filter(x => x.qty > 0));
export const remove = (p: number, v: number | null) => write(read().filter(x => !same(x, p, v)));
export const useCart = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, read, () => NONE);
export const count = (l: Line[]) => l.reduce((n, x) => n + x.qty, 0);
