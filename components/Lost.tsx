'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { href, isLang, words, type Lang } from '@/lib/words';
export function Lost({ oops, retry }: { oops?: boolean; retry?: () => void }) {
  const p = usePathname().split('/')[1], lang: Lang = isLang(p) ? p : 'en', t = words(lang);
  return <div className="page lost"><h1>{t(oops ? 'oops' : 'lost')}</h1>{!oops && <p>{t('lostText')}</p>}<p className="acts">{oops && retry && <button type="button" className="btn" onClick={retry}>{t('retry')}</button>}<Link className={oops ? 'link' : 'btn'} href={href(lang, '/shop')}>{t('goShop')}</Link><Link className="link" href={href(lang, '/search')}>{t('search')}</Link></p></div>;
}
