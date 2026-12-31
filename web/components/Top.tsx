'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { count, useCart } from '@/lib/cart';
import { BRAND, href, type Lang } from '@/lib/words';

export function Top({ lang, w }: { lang: Lang; w: Record<'menu' | 'shop' | 'manual' | 'search' | 'cart', string> }) {
  const n = count(useCart()), bar = useRef<HTMLElement>(null), path = usePathname(), at = (p: string) => (path === href(lang, p) || path.startsWith(href(lang, p) + '/') ? ('page' as const) : undefined);
  // Steps aside while you read down, returns as soon as you scroll up.
  useEffect(() => { let last = scrollY, run = 0; const f = () => { const y = scrollY, d = y - last; if (y < 80) { bar.current?.removeAttribute('data-away'); run = 0; } else { run = Math.sign(d) === Math.sign(run) ? run + d : d; if (run > 24) bar.current?.setAttribute('data-away', ''); if (run < -24) bar.current?.removeAttribute('data-away'); } bar.current?.toggleAttribute('data-moved', y > 8); last = y; }; f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, [path]);
  return (
    <header className="top" ref={bar}>
      <Link className="mark" href={href(lang, '/')}>{BRAND}</Link>
      <nav aria-label={w.menu}>
        <Link href={href(lang, '/shop')} aria-current={at('/shop')}>{w.shop}</Link>
        <Link className="wide" href={href(lang, '/manual')} aria-current={at('/manual')}>{w.manual}</Link>
        <Link href={href(lang, '/search')} aria-current={at('/search')} aria-label={w.search}><span className="word">{w.search}</span><svg className="lens" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.7" /><path d="m12.8 12.8 4.7 4.7" /></svg></Link>
        <Link href={href(lang, '/cart')} aria-current={at('/cart')}>{w.cart}{n > 0 && <b className="n">{n}</b>}</Link>
      </nav>
    </header>
  );
}
