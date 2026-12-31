import Link from 'next/link';
import { EBAY, href, pick, words, type Lang } from '@/lib/words';
import { Lights, Money, Tongues } from './Settings';

export function Foot({ lang }: { lang: Lang }) {
  const t = words(lang), L = (p: string, k: Parameters<typeof t>[0]) => <li><Link href={href(lang, p)}>{t(k)}</Link></li>;
  return (
    <footer className="foot">
      <div className="cols">
        <nav aria-label={t('shop')}><ul>{L('/shop', 'shop')}{L('/manual', 'manual')}{L('/search', 'search')}{L('/cart', 'cart')}</ul></nav>
        <nav aria-label={t('help')}><ul>{L('/shipping', 'shippingP')}{L('/returns', 'returnsP')}{L('/faq', 'faq')}{L('/track', 'track')}{L('/contact', 'contact')}</ul></nav>
        <nav aria-label={t('company')}><ul>{L('/about', 'about')}{L('/privacy', 'privacy')}{L('/terms', 'terms')}<li><a href={EBAY} rel="noopener" target="_blank">eBay</a></li></ul></nav>
        <div className="set"><Tongues lang={lang} label={t('language')} /><Money label={t('currency')} /><Lights w={pick(lang, 'lightsOut', 'lightsOn')} /></div>
      </div>
      <p className="by">{t('runBy')}</p>
    </footer>
  );
}
