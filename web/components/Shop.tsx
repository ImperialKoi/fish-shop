'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Book } from '@/lib/live';
import { CURRENCIES, type Currency } from '@/lib/words';

// Pages arrive with prices in dollars. If the visitor chose another currency, the shop's own prices in it replace them.
type Ctx = { currency: Currency; setCurrency: (c: Currency) => void; book: Book | null };
const C = createContext<Ctx>({ currency: 'USD', setCurrency: () => {}, book: null });
const fromCookie = () => { const v = document.cookie.match(/(?:^|; )currency=([A-Z]{3})/)?.[1]; return CURRENCIES.includes(v as Currency) ? (v as Currency) : 'USD'; };
export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [currency, set] = useState<Currency>('USD'), [book, setBook] = useState<Book | null>(null);
  useEffect(() => { set(fromCookie()); }, []);
  useEffect(() => { setBook(null); if (currency === 'USD') return; let off = false; fetch(`/live/prices/${currency}`).then(r => (r.ok ? r.json() : null)).then(b => { if (!off && b) setBook(b); }).catch(() => {}); return () => { off = true; }; }, [currency]);
  const setCurrency = useCallback((c: Currency) => { document.cookie = `currency=${c}; path=/; max-age=31536000; samesite=lax`; set(c); }, []);
  return <C.Provider value={useMemo(() => ({ currency, setCurrency, book }), [currency, setCurrency, book])}>{children}</C.Provider>;
}
export const useShop = () => useContext(C);

/** A price from the list. `usd` is what the page was built with. */
export function Price({ slug, usd, from, w, className = '' }: { slug: string; usd: string | null; from: boolean; w: { from: string }; className?: string }) {
  const { currency, book } = useShop(), m = currency === 'USD' ? null : book?.[slug], text = currency === 'USD' ? usd : (m?.text ?? null), wait = currency !== 'USD' && !book;
  return <span className={`price ${className}`} data-wait={wait || undefined}>{text ? <>{(m ? m.from : from) && <small>{w.from} </small>}{text}</> : wait ? <span aria-hidden>···</span> : '—'}</span>;
}
