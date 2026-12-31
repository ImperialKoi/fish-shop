import type { Metadata, Viewport } from 'next';
import { Golos_Text, Martian_Mono, Old_Standard_TT, STIX_Two_Text } from 'next/font/google';
import '../globals.css';
import { BRAND, isLang, LANGS, pick, words, type Lang } from '@/lib/words';
import { ShopProvider } from '@/components/Shop';
import { Top } from '@/components/Top';
import { Foot } from '@/components/Foot';
import { SITE } from '@/lib/site';
import files from '@/gen/files.json';

const serif = Old_Standard_TT({ weight: ['400'], style: ['normal', 'italic'], subsets: ['latin', 'cyrillic'], variable: '--serif', display: 'swap' });
const serifRu = STIX_Two_Text({ weight: '400', style: ['normal', 'italic'], subsets: ['cyrillic', 'latin'], variable: '--serif-ru', display: 'swap', preload: false });      // Russian headlines only
const mono = Martian_Mono({ subsets: ['latin', 'cyrillic'], variable: '--mono', axes: ['wdth'], display: 'swap' });
const text = Golos_Text({ subsets: ['latin', 'cyrillic'], variable: '--text', display: 'swap' });

export const generateStaticParams = () => LANGS.map(lang => ({ lang }));
export const viewport: Viewport = { themeColor: '#EDF1EF', viewportFit: 'cover' };
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params, t = words(isLang(lang) ? lang : 'en');
  return { metadataBase: new URL(SITE), title: { default: `${BRAND}: ${t('h1')} ${t('h2')}`, template: `%s · ${BRAND}` }, description: t('siteDesc'), openGraph: { images: ['/share.png'], siteName: BRAND, type: 'website', locale: { en: 'en_US', fr: 'fr_FR', es: 'es_ES', ru: 'ru_RU' }[isLang(lang) ? lang : 'en'] } };
}
// Runs before the first paint: turns the lights out if they were left out, says whether the drawing may move, and on the home page asks for the reef at once.
const EARLY = `(function(d){try{if(localStorage.getItem('lights')==='out')d.dataset.night=''}catch(e){}if(window.WebGL2RenderingContext&&!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('live');if(/^\\/((fr|es|ru)\\/?)?$/.test(location.pathname)){var f=window.reef=fetch('${files['stage-reef.glb']}').then(function(r){if(!r.ok)throw new Error('reef '+r.status);return r.arrayBuffer()});f.catch(function(){})}}})(document.documentElement)`;

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang: l } = await params, lang: Lang = isLang(l) ? l : 'en', t = words(lang);
  return (
    <html lang={lang} className={`${serif.variable} ${lang === 'ru' ? serifRu.variable : ''} ${mono.variable} ${text.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: EARLY }} />
        <a className="skip" href="#main">{t('skip')}</a>
        <ShopProvider>
          <Top lang={lang} w={pick(lang, 'menu', 'shop', 'manual', 'search', 'cart')} />
          <main id="main" tabIndex={-1}>{children}</main>
          <Foot lang={lang} />
        </ShopProvider>
      </body>
    </html>
  );
}
